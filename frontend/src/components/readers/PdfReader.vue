<template>
  <div class="reader-container">
    <div class="pdf-toolbar">
      <el-button :icon="ArrowLeft" circle @click="prev" :disabled="page <= 1" />
      <span>{{ page }} / {{ totalPages }}</span>
      <el-button :icon="ArrowRight" circle @click="next" :disabled="page >= totalPages" />
      <el-slider v-model="zoom" :min="50" :max="400" :step="10" style="width: 220px" />
      <span>{{ zoom }}%</span>
      <el-badge
        :value="currentPageNoteCount"
        :hidden="currentPageNoteCount === 0"
        type="primary"
      >
        <el-button :icon="EditPen" @click="openNoteDialog">批注</el-button>
      </el-badge>
    </div>
    <div ref="canvasWrap" class="canvas-wrap" v-loading="loading">
      <canvas ref="canvas" class="pdf-canvas"></canvas>
    </div>

    <!-- 页批注弹窗 -->
    <el-dialog
      v-model="noteDialogVisible"
      :title="`第 ${page} 页 批注`"
      width="500px"
      append-to-body
    >
      <el-input
        v-model="noteText"
        type="textarea"
        :rows="6"
        placeholder="写下本页的批注..."
      />
      <template #footer>
        <el-button
          v-if="currentNoteId"
          type="danger"
          :loading="noteSaving"
          @click="removeNote"
        >
          删除
        </el-button>
        <el-button @click="noteDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="noteSaving" @click="saveNote">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import * as pdfjsLib from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { ArrowLeft, ArrowRight, EditPen } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { readingApi, type Note } from '@/api/reading'
import { useUserStore } from '@/stores/user'

const props = defineProps<{ bookId: number; url: string; initialPage?: number }>()
const emit = defineEmits<{
  (e: 'progress', page: number, total: number, percent: number): void
  (e: 'annotationSaved'): void
}>()

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

const canvas = ref<HTMLCanvasElement>()
const page = ref(props.initialPage || 1)
const totalPages = ref(0)
const zoom = ref(200)
const loading = ref(true)
let pdfDoc: any = null
let renderTask: any = null
let heartbeatTimer: number | undefined
let lastProgressSent = 0

// 批注相关状态：按页码存储批注列表
const notesByPage = reactive(new Map<number, Note[]>())
const noteDialogVisible = ref(false)
const noteText = ref('')
const currentNoteId = ref<number | undefined>(undefined)
const noteSaving = ref(false)
const lastNotifiedPage = ref(0)

const currentPageNoteCount = computed(
  () => notesByPage.get(page.value)?.length || 0,
)

async function renderPage(num: number) {
  if (!pdfDoc) return
  loading.value = true
  try {
    const _page = await pdfDoc.getPage(num)
    const ctx = canvas.value!.getContext('2d')!
    const scale = zoom.value / 100
    const viewport = _page.getViewport({ scale })
    canvas.value!.width = viewport.width
    canvas.value!.height = viewport.height
    if (renderTask) renderTask.cancel()
    renderTask = _page.render({ canvasContext: ctx, viewport })
    await renderTask.promise
    page.value = num
    const pct = totalPages.value ? num / totalPages.value : 0
    emit('progress', num, totalPages.value, pct)

    // 节流：每 3 秒发送一次进度
    const now = Date.now()
    if (now - lastProgressSent < 3000) return
    lastProgressSent = now

    if (useUserStore().isLoggedIn) {
      readingApi.updateProgress(props.bookId, { last_page: num, percent: pct }).catch(() => {})
    } else {
      localStorage.setItem(`progress_${props.bookId}`, JSON.stringify({ page: num, percent: pct }))
    }
  } finally {
    loading.value = false
  }
}

function next() {
  if (page.value < totalPages.value) {
    renderPage(page.value + 1).then(() => notifyPageNotes(page.value))
  }
}
function prev() {
  if (page.value > 1) {
    renderPage(page.value - 1).then(() => notifyPageNotes(page.value))
  }
}

watch(zoom, () => renderPage(page.value))

// 加载本书全部批注，按页码组织
async function loadNotes() {
  try {
    const res = await readingApi.listNotes(props.bookId)
    const list: Note[] = res?.data || []
    notesByPage.clear()
    for (const n of list) {
      const arr = notesByPage.get(n.page) || []
      arr.push(n)
      notesByPage.set(n.page, arr)
    }
    notifyPageNotes(page.value)
  } catch {
    // 静默处理：未登录或网络异常不打扰阅读
  }
}

function notifyPageNotes(p: number) {
  const count = notesByPage.get(p)?.length || 0
  if (count > 0 && lastNotifiedPage.value !== p) {
    lastNotifiedPage.value = p
    ElMessage.info(`第 ${p} 页有 ${count} 条批注`)
  }
}

function openNoteDialog() {
  const notes = notesByPage.get(page.value) || []
  // 取本页最新一条进入编辑
  const latest = notes[notes.length - 1]
  noteText.value = latest?.note || ''
  currentNoteId.value = latest?.id
  noteDialogVisible.value = true
}

async function saveNote() {
  const text = noteText.value.trim()
  if (!text) {
    ElMessage.warning('批注内容不能为空')
    return
  }
  noteSaving.value = true
  try {
    // 编辑语义：已存在批注时先删除旧的，避免同页批注堆积
    if (currentNoteId.value) {
      await readingApi.deleteNote(currentNoteId.value)
    }
    const res = await readingApi.createNote({
      book_id: props.bookId,
      highlighted_text: '',
      note: text,
      color: 'yellow',
      page: page.value,
    })
    const created: Note | undefined = res?.data

    const list = notesByPage.get(page.value)
      ? [...(notesByPage.get(page.value) as Note[])]
      : []
    if (currentNoteId.value) {
      const idx = list.findIndex(n => n.id === currentNoteId.value)
      if (idx >= 0) list.splice(idx, 1)
    }
    if (created) list.push(created)
    notesByPage.set(page.value, list)
    currentNoteId.value = created?.id

    ElMessage.success('批注已保存')
    emit('annotationSaved')
    noteDialogVisible.value = false
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    noteSaving.value = false
  }
}

async function removeNote() {
  if (!currentNoteId.value) return
  noteSaving.value = true
  try {
    await readingApi.deleteNote(currentNoteId.value)
    const list = (notesByPage.get(page.value) || []).filter(
      n => n.id !== currentNoteId.value,
    )
    if (list.length) notesByPage.set(page.value, list)
    else notesByPage.delete(page.value)

    ElMessage.success('批注已删除')
    emit('annotationSaved')
    noteDialogVisible.value = false
  } catch (e: any) {
    ElMessage.error(e?.message || '删除失败')
  } finally {
    noteSaving.value = false
  }
}

// 供父组件（阅读器顶栏保存按钮 / 自动保存）调用：批注在弹窗中已即时持久化，
// 此处仅返回本书已有批注数量，由父组件统一给出保存提醒。
function saveNotes() {
  let count = 0
  notesByPage.forEach(arr => { count += arr.length })
  return count
}
defineExpose({ saveNotes })

onMounted(async () => {
  const task = pdfjsLib.getDocument(props.url)
  pdfDoc = await task.promise
  totalPages.value = pdfDoc.numPages
  await renderPage(page.value)
  if (useUserStore().isLoggedIn) {
    heartbeatTimer = window.setInterval(() => {
      readingApi.heartbeat(props.bookId, 60)
    }, 60000)
  }
  loadNotes()
})

onBeforeUnmount(() => {
  if (heartbeatTimer) clearInterval(heartbeatTimer)
  if (renderTask) renderTask.cancel()
  if (pdfDoc) pdfDoc.destroy()
})
</script>

<style scoped lang="scss">
.reader-container { height: 100%; display: flex; flex-direction: column; }
.pdf-toolbar {
  display: flex; align-items: center; justify-content: center; gap: 12px;
  padding: 10px 20px;
  background: var(--color-card-elevated);
  border-bottom: 1px solid var(--color-border-light);
  box-shadow: var(--shadow-xs);
  z-index: 5;
}
.canvas-wrap {
  flex: 1; overflow: auto;
  display: flex; justify-content: center;
  padding: 24px 16px;
  background: #3a3835;
}
.pdf-canvas {
  box-shadow: var(--shadow-elevated);
  border-radius: 4px;
}
</style>
