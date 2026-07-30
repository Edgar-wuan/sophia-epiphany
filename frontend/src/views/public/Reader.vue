<template>
  <div class="reader-page">
    <div class="reader-header">
      <el-button :icon="ArrowLeft" text @click="$router.back()">返回</el-button>
      <span class="title font-serif">{{ book?.title || '加载中...' }}</span>
      <div class="header-actions">
        <span class="author" v-if="book?.author">{{ book.author }}</span>
        <el-tooltip content="手动保存批注" placement="bottom">
          <el-button type="primary" :icon="Collection" @click="manualSave" :loading="saving">保存</el-button>
        </el-tooltip>
        <el-button text @click="showSettings = !showSettings">
          <el-icon :size="18"><Setting /></el-icon>
        </el-button>
      </div>
    </div>
    <div class="reader-body">
      <component
        v-if="currentReader"
        ref="readerRef"
        :is="currentReader"
        :book-id="bookId"
        :url="contentUrl"
        :initial-cfi="progress?.progress_cfi"
        :initial-page="progress?.last_page"
        :initial-offset="progress?.last_offset"
        @progress="onProgress"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, defineAsyncComponent } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, Setting, Collection } from '@element-plus/icons-vue'
import { bookApi, type Book } from '@/api/book'
import { readingApi, type Progress } from '@/api/reading'

const EpubReader = defineAsyncComponent(() => import('@/components/readers/EpubReader.vue'))
const PdfReader = defineAsyncComponent(() => import('@/components/readers/PdfReader.vue'))
const TxtReader = defineAsyncComponent(() => import('@/components/readers/TxtReader.vue'))

const route = useRoute()
const router = useRouter()

const bookId = computed(() => Number(route.params.id))
const book = ref<Book | null>(null)
const progress = ref<Progress | null>(null)
const showSettings = ref(false)
const readerRef = ref<any>(null)
const saving = ref(false)
let autoSaveTimer: number | undefined

const contentUrl = computed(() => `/api/v1/books/${bookId.value}/content`)

const currentReader = computed(() => {
  if (!book.value) return null
  switch (book.value.format) {
    case 'epub': return EpubReader
    case 'pdf': return PdfReader
    case 'txt': return TxtReader
    default: return null
  }
})

async function load() {
  const [bookRes, progRes]: any[] = await Promise.all([
    bookApi.detail(bookId.value),
    readingApi.getProgress(bookId.value),
  ])
  if (bookRes.code === 0) book.value = bookRes.data
  if (progRes.code === 0) {
    progress.value = progRes.data
  } else {
    const local = localStorage.getItem(`progress_${bookId.value}`)
    if (local) {
      try {
        const obj = JSON.parse(local)
        progress.value = {
          id: 0, book_id: bookId.value, progress_cfi: obj.cfi,
          last_page: obj.page || 0, last_offset: obj.offset || 0,
          percent: obj.percent || 0, total_read_seconds: 0, is_finished: false,
        } as Progress
      } catch {}
    }
  }
}

function onProgress(...args: any[]) {}

// 触发子阅读器保存批注，并提醒前往个人中心笔记页面查看
async function triggerSave(silent = false) {
  if (!readerRef.value || typeof readerRef.value.saveNotes !== 'function') {
    if (!silent) ElMessage.info('当前阅读器暂无可保存的批注')
    return
  }
  saving.value = true
  try {
    const count = await readerRef.value.saveNotes()
    if (!silent) {
      // 保存后提醒前往「个人中心 - 笔记」页面查看
      ElMessageBox.confirm(
        `批注已保存（共 ${count || 0} 条）。可在「个人中心 - 笔记」页面查看与导出。`,
        '保存成功',
        { confirmButtonText: '去笔记页查看', cancelButtonText: '继续阅读', type: 'success' },
      )
        .then(() => router.push({ name: 'user-notes' }))
        .catch(() => {})
    }
  } catch (e: any) {
    if (!silent) ElMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

function manualSave() {
  triggerSave(false)
}

onMounted(() => {
  load()
  // 每 5 分钟自动保存一次批注
  autoSaveTimer = window.setInterval(() => {
    triggerSave(true)
  }, 5 * 60 * 1000)
})

onBeforeUnmount(() => {
  if (autoSaveTimer) clearInterval(autoSaveTimer)
  // 离开前再保存一次，避免丢批注
  if (readerRef.value?.saveNotes) {
    try { readerRef.value.saveNotes() } catch {}
  }
})
</script>

<style scoped lang="scss">
.reader-page {
  position: fixed;
  inset: 0;
  background: var(--color-card);
  z-index: 1000;
  display: flex;
  flex-direction: column;
}

.reader-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
  border-bottom: 1px solid var(--color-border-light);
  background: var(--color-card-elevated);
  backdrop-filter: blur(12px);
  height: 56px;
  box-shadow: var(--shadow-xs);
  z-index: 10;
}

.title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
  letter-spacing: 1px;
  max-width: 50%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.author {
  font-size: 13px;
  color: var(--color-text-tertiary);
  font-family: var(--font-serif);
}

.reader-body {
  flex: 1;
  overflow: hidden;
  background: var(--color-bg);
  min-height: 0;
  position: relative;
}
</style>
