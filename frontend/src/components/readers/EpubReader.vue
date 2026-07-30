<template>
  <div class="reader-container">
    <div ref="viewer" class="epub-viewer" :style="{ width: w + 'px', height: h + 'px' }"></div>
    <div class="controls">
      <el-button :icon="ArrowLeft" circle @click="prev" />
      <span class="progress">{{ Math.round(percent * 100) }}%</span>
      <el-button :icon="ArrowRight" circle @click="next" />
      <el-button size="small" @click="openAnnotation">批注</el-button>
    </div>
    <!-- annotation dialog -->
    <el-dialog v-model="annotationDialogVisible" :title="`批注 · 第 ${currentPage} 页/位置`" width="500px" :close-on-click-modal="false">
      <el-input v-model="noteText" type="textarea" :rows="5" placeholder="写下你的批注..." />
      <template #footer>
        <el-button @click="annotationDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitNote">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import ePub from 'epubjs'
import { ElMessage } from 'element-plus'
import { ArrowLeft, ArrowRight } from '@element-plus/icons-vue'
import { readingApi, type Note } from '@/api/reading'
import { useUserStore } from '@/stores/user'

const props = defineProps<{ bookId: number; url: string; initialCfi?: string }>()
const emit = defineEmits<{
  (e: 'progress', cfi: string, percent: number): void
  (e: 'annotationSaved'): void
}>()

const viewer = ref<HTMLElement>()
const percent = ref(0)
const w = ref(0)
const h = ref(0)
let book: any
let rendition: any
let heartbeatTimer: number | undefined
let resizeObserver: ResizeObserver | undefined

// 批注相关状态
const annotationDialogVisible = ref(false)
const noteText = ref('')
const saving = ref(false)
const currentPage = ref<number | string>(0)
const notes = ref<Note[]>([])

function measure() {
  if (!viewer.value) return { w: 0, h: 0 }
  const parent = viewer.value.parentElement
  if (!parent) return { w: 0, h: 0 }
  const rect = parent.getBoundingClientRect()
  // 给控制栏预留 56px
  const pw = Math.max(320, Math.round(rect.width))
  const ph = Math.max(240, Math.round(rect.height - 56))
  return { w: pw, h: ph }
}

function render() {
  if (!viewer.value || !w.value || !h.value) return

  if (rendition) {
    try { rendition.destroy() } catch {}
    rendition = null
  }
  if (book) {
    try { book.destroy() } catch {}
    book = null
  }

  book = ePub(props.url, {
    flow: 'paginated',
    spread: 'none',
    width: w.value,
    height: h.value,
  })

  rendition = book.renderTo(viewer.value, {
    width: w.value,
    height: h.value,
    flow: 'paginated',
    spread: 'none',
  })

  rendition.themes.default({
    body: {
      background: 'transparent',
      color: 'var(--color-text)',
      fontFamily: 'var(--font-serif)',
      lineHeight: '1.9',
      padding: '16px 20px',
    },
    'a': { color: 'var(--color-primary)' },
  })

  rendition.display(props.initialCfi || undefined).catch((e: any) => {
    console.error('[EPUB] display error:', e)
  })

  rendition.on('relocated', (location: any) => {
    if (location?.start) {
      const cfi = location.start.cfi
      const pct = location.start.percentage || 0
      percent.value = pct
      emit('progress', cfi, pct)
      // 同步当前页码（用于批注标题/保存）
      const displayedPage = location.start.displayed?.page
      currentPage.value = displayedPage ? Number(displayedPage) : (cfi || '')
      if (useUserStore().isLoggedIn) {
        readingApi.updateProgress(props.bookId, {
          progress_cfi: cfi, percent: pct,
          last_chapter: location.start.chapterName,
        }).catch(() => {})
      } else {
        localStorage.setItem(`progress_${props.bookId}`, JSON.stringify({ cfi, percent: pct }))
      }
    }
  })
}

async function loadNotes() {
  try {
    const res: any = await readingApi.listNotes(props.bookId)
    if (res.code === 0) notes.value = res.data || []
  } catch {
    /* 静默 */
  }
}

function openAnnotation() {
  // 打开对话框前，从 rendition 实时获取一次当前位置
  if (rendition) {
    try {
      const loc = rendition.currentLocation()
      const start = loc?.start
      if (start) {
        const displayedPage = start.displayed?.page
        currentPage.value = displayedPage ? Number(displayedPage) : (start.cfi || '')
      }
    } catch {
      /* 使用上一次 relocated 同步的值 */
    }
  }
  noteText.value = ''
  annotationDialogVisible.value = true
}

async function submitNote() {
  if (!noteText.value.trim()) {
    ElMessage.warning('请输入批注内容')
    return
  }
  saving.value = true
  try {
    const res: any = await readingApi.createNote({
      book_id: props.bookId,
      highlighted_text: '',
      note: noteText.value,
      color: 'yellow',
      page: currentPage.value as number,
    })
    if (res.code === 0) {
      ElMessage.success(res.message || '批注已保存')
      annotationDialogVisible.value = false
      noteText.value = ''
      emit('annotationSaved')
      loadNotes()
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

// 供父组件（阅读器顶栏保存按钮 / 自动保存）调用：批注在弹窗中已即时持久化，
// 此处仅返回本书已有批注数量，由父组件统一给出保存提醒。
function saveNotes() {
  return notes.value.length
}

onMounted(async () => {
  // 等待父容器完成布局后再测量
  await nextTick()
  // 再延后一帧让浏览器计算完父容器尺寸
  await new Promise(r => requestAnimationFrame(() => r(null)))
  const m = measure()
  if (!m.w || !m.h) {
    // 兜底：给一个合理默认值
    m.w = Math.max(window.innerWidth - 40, 600)
    m.h = Math.max(window.innerHeight - 120, 500)
  }
  w.value = m.w
  h.value = m.h
  // 等待 style 绑定应用
  await nextTick()
  render()

  if (typeof ResizeObserver !== 'undefined' && viewer.value?.parentElement) {
    resizeObserver = new ResizeObserver(() => {
      const m2 = measure()
      if (m2.w && m2.h && (m2.w !== w.value || m2.h !== h.value)) {
        w.value = m2.w
        h.value = m2.h
        nextTick(render)
      }
    })
    resizeObserver.observe(viewer.value.parentElement)
  }

  if (useUserStore().isLoggedIn) {
    heartbeatTimer = window.setInterval(() => {
      readingApi.heartbeat(props.bookId, 60).catch(() => {})
    }, 60000)
  }

  // 挂载时加载该书已有的批注
  loadNotes()
})

function next() { rendition?.next() }
function prev() { rendition?.prev() }

onBeforeUnmount(() => {
  if (heartbeatTimer) clearInterval(heartbeatTimer)
  if (resizeObserver) resizeObserver.disconnect()
  if (rendition) {
    try { rendition.destroy() } catch {}
  }
  if (book) {
    try { book.destroy() } catch {}
  }
})

defineExpose({ saveNotes })
</script>

<style scoped lang="scss">
.reader-container {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.epub-viewer {
  overflow: hidden;
  position: relative;
  flex: 1;
  min-height: 0;
  width: 100%;
}
.controls {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 10px 20px;
  background: var(--color-card-elevated);
  border-top: 1px solid var(--color-border-light);
  box-shadow: var(--shadow-xs);
  z-index: 5;
}
.progress {
  min-width: 48px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}
</style>
