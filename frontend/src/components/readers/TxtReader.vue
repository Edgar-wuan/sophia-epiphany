<template>
  <div class="reader-container">
    <div class="txt-toolbar">
      <el-select v-model="fontSize" size="small" style="width: 90px">
        <el-option v-for="s in [14,16,18,20,22,24]" :key="s" :label="`${s}px`" :value="s" />
      </el-select>
      <el-select v-model="theme" size="small" style="width: 100px">
        <el-option label="日间" value="light" />
        <el-option label="夜间" value="dark" />
        <el-option label="护眼" value="sepia" />
      </el-select>
      <el-button size="small" @click="prevChapter" :disabled="chapterIdx <= 0">上一章</el-button>
      <el-select v-model="chapterIdx" size="small" style="width: 200px" @change="goChapter">
        <el-option v-for="(c, i) in chapters" :key="i" :label="c.title" :value="i" />
      </el-select>
      <el-button size="small" @click="nextChapter" :disabled="chapterIdx >= chapters.length - 1">下一章</el-button>
      <el-button size="small" :icon="Setting" @click="openChapterDialog">分章设置</el-button>
    </div>
    <div
      ref="contentRef"
      class="txt-content"
      :style="contentStyle"
      v-html="currentChapterContent"
      @mouseup="onMouseUp"
    ></div>

    <!-- 浮动“添加批注”按钮 -->
    <div
      v-if="floatingBtnPos"
      class="annotate-btn"
      :style="{ left: floatingBtnPos.x + 'px', top: floatingBtnPos.y + 'px' }"
      @mousedown.prevent
      @click.stop="openNoteDialog"
    >添加批注</div>

    <!-- 批注内容浮窗 -->
    <div
      v-if="activeNotePopup"
      class="note-popup"
      :style="{ left: activeNotePopup.x + 'px', top: activeNotePopup.y + 'px' }"
      @click.stop
    >
      <div class="note-popup-text">{{ activeNotePopup.text }}</div>
      <div class="note-popup-note">{{ activeNotePopup.note }}</div>
      <div class="note-popup-actions">
        <el-button size="small" text @click="activeNotePopup = null">关闭</el-button>
      </div>
    </div>

    <!-- 分章设置 -->
    <el-dialog v-model="showChapterDialog" title="分章设置" width="500px">
      <el-input
        v-model="chapterPatternInput"
        type="textarea"
        :rows="3"
        placeholder="例如：/^(\s*第[\d一二三四五六七八九十百千零〇两]+[章节回卷]\s*[^\n]*)$/gm"
      />
      <div class="dialog-tip">默认使用通用章节正则；清空输入框则恢复默认。需带 // 和标志位。</div>
      <template #footer>
        <el-button @click="showChapterDialog = false">取消</el-button>
        <el-button type="primary" @click="saveChapterPattern">保存</el-button>
      </template>
    </el-dialog>

    <!-- 添加批注 -->
    <el-dialog v-model="showNoteDialog" title="添加批注" width="480px">
      <el-form label-position="top">
        <el-form-item label="选中文本">
          <el-input v-model="selectedText" type="textarea" :rows="3" readonly />
        </el-form-item>
        <el-form-item label="批注内容">
          <el-input v-model="noteText" type="textarea" :rows="4" placeholder="写下你的批注..." />
        </el-form-item>
        <el-form-item label="高亮颜色">
          <div class="color-options">
            <div
              v-for="c in colorOptions"
              :key="c.value"
              class="color-swatch"
              :class="{ active: noteColor === c.value }"
              :style="{ background: c.css }"
              @click="noteColor = c.value"
            ></div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showNoteDialog = false">取消</el-button>
        <el-button type="primary" @click="saveNote">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { Setting } from '@element-plus/icons-vue'
import { readingApi, type Note } from '@/api/reading'
import { useUserStore } from '@/stores/user'

const props = defineProps<{ bookId: number; url: string; initialOffset?: number }>()
const emit = defineEmits<{
  (e: 'progress', offset: number, percent: number): void
  (e: 'annotationSaved'): void
}>()

const fontSize = ref(18)
const theme = ref('light')
const fullText = ref('')
const chapters = ref<{ title: string; start: number; end: number }[]>([])
const chapterIdx = ref(0)
const contentRef = ref<HTMLElement>()
let heartbeatTimer: number | undefined
let lastProgressSent = 0
let pendingOffset = 0
let pendingPct = 0
let pendingChapter = ''
let rafId: number | null = null

// 批注与分章相关状态
const notes = ref<Note[]>([])
const showChapterDialog = ref(false)
const chapterPatternInput = ref('')
const showNoteDialog = ref(false)
const selectedText = ref('')
const noteText = ref('')
const noteColor = ref('yellow')
const floatingBtnPos = ref<{ x: number; y: number } | null>(null)
const activeNotePopup = ref<{ text: string; note: string; x: number; y: number } | null>(null)

const DEFAULT_CHAPTER_PATTERN = '/^(\\s*第[\\d一二三四五六七八九十百千零〇两]+[章节回卷]\\s*[^\\n]*)$/gm'

const COLOR_MAP: Record<string, string> = {
  yellow: '#fff3cd',
  green: '#d4edda',
  blue: '#cce5ff',
  red: '#f8d7da',
}
const colorOptions = Object.entries(COLOR_MAP).map(([value, css]) => ({ value, css }))

const themeStyles: Record<string, any> = {
  light: { background: 'var(--color-card)', color: 'var(--color-text)' },
  dark: { background: '#1a1815', color: '#d4cdbf' },
  sepia: { background: '#f5ecd6', color: '#5b4636' },
}

const contentStyle = computed(() => ({
  fontSize: `${fontSize.value}px`,
  ...themeStyles[theme.value],
}))

function colorToCss(color: string): string {
  return COLOR_MAP[color] || COLOR_MAP.yellow
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function parsePattern(patternStr: string): RegExp {
  const str = patternStr.trim()
  const m = str.match(/^\/(.+)\/([gimsuy]*)$/s)
  if (m) return new RegExp(m[1], m[2])
  return new RegExp(str, 'gm')
}

function getCurrentPattern(): RegExp {
  const stored = localStorage.getItem(`chapter_pattern_${props.bookId}`)
  return parsePattern(stored || DEFAULT_CHAPTER_PATTERN)
}

// 渲染当前章节内容，并应用已有批注高亮
const currentChapterContent = computed(() => {
  let text: string
  if (!chapters.value.length) {
    text = fullText.value
  } else {
    const c = chapters.value[chapterIdx.value]
    if (!c) return ''
    text = fullText.value.slice(c.start, c.end)
  }
  const chapterNotes = notes.value.filter(
    n => n.page === chapterIdx.value && n.highlighted_text && n.highlighted_text.trim()
  )
  if (chapterNotes.length === 0) {
    return text.replace(/\n/g, '<br>')
  }
  // 按长度降序，避免短文本先匹配导致长文本被拆断
  const sorted = [...chapterNotes].sort(
    (a, b) => b.highlighted_text.length - a.highlighted_text.length
  )
  const combined = new RegExp(
    `(${sorted.map(n => escapeRegExp(n.highlighted_text)).join('|')})`,
    'g'
  )
  let html = text.replace(combined, match => {
    const note = sorted.find(n => n.highlighted_text === match)!
    const indicator = note.note
      ? `<span class="note-indicator" data-note-id="${note.id}">📝</span>`
      : ''
    return `<mark class="txt-highlight" data-note-id="${note.id}" style="background-color: ${colorToCss(note.color)}">${match}${indicator}</mark>`
  })
  return html.replace(/\n/g, '<br>')
})

function splitChapters(text: string) {
  const re = getCurrentPattern()
  const result: { title: string; start: number; end: number }[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    if (result.length === 0 && m.index > 0) {
      result.push({ title: '开头', start: 0, end: m.index })
    } else if (result.length > 0) {
      result[result.length - 1].end = m.index
    }
    const title = (m[1] || m[0]).trim()
    result.push({ title, start: m.index, end: text.length })
    // 避免自定义正则匹配空串导致死循环
    if (re.lastIndex === m.index) re.lastIndex++
  }
  if (result.length === 0) {
    result.push({ title: '全文', start: 0, end: text.length })
  }
  return result
}

function prevChapter() {
  if (chapterIdx.value > 0) {
    chapterIdx.value--
    nextTick(() => contentRef.value?.scrollTo(0, 0))
  }
}
function nextChapter() {
  if (chapterIdx.value < chapters.value.length - 1) {
    chapterIdx.value++
    nextTick(() => contentRef.value?.scrollTo(0, 0))
  }
}
function goChapter(idx: number) {
  chapterIdx.value = idx
  nextTick(() => contentRef.value?.scrollTo(0, 0))
}

function openChapterDialog() {
  chapterPatternInput.value =
    localStorage.getItem(`chapter_pattern_${props.bookId}`) || DEFAULT_CHAPTER_PATTERN
  showChapterDialog.value = true
}

function saveChapterPattern() {
  const pattern = chapterPatternInput.value.trim()
  try {
    const re = parsePattern(pattern || DEFAULT_CHAPTER_PATTERN)
    re.test('')
  } catch {
    ElMessage.error('正则表达式无效，请检查格式')
    return
  }
  if (pattern) {
    localStorage.setItem(`chapter_pattern_${props.bookId}`, pattern)
  } else {
    localStorage.removeItem(`chapter_pattern_${props.bookId}`)
  }
  showChapterDialog.value = false
  chapters.value = splitChapters(fullText.value)
  if (chapterIdx.value >= chapters.value.length) {
    chapterIdx.value = 0
  }
}

function onMouseUp() {
  const sel = window.getSelection()
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return
  const range = sel.getRangeAt(0)
  if (!contentRef.value?.contains(range.commonAncestorContainer)) return
  const text = sel.toString()
  if (!text.trim()) return
  const rect = range.getBoundingClientRect()
  floatingBtnPos.value = {
    x: rect.left + rect.width / 2,
    y: rect.top - 6,
  }
}

function openNoteDialog() {
  const sel = window.getSelection()
  if (!sel) return
  selectedText.value = sel.toString()
  noteText.value = ''
  noteColor.value = 'yellow'
  floatingBtnPos.value = null
  showNoteDialog.value = true
  sel.removeAllRanges()
}

async function saveNote() {
  if (!selectedText.value.trim()) return
  try {
    const res = await readingApi.createNote({
      book_id: props.bookId,
      highlighted_text: selectedText.value,
      note: noteText.value,
      color: noteColor.value,
      page: chapterIdx.value,
    })
    let newNote: Note
    if (res && res.code === 0 && res.data) {
      newNote = res.data
    } else {
      newNote = {
        id: Date.now(),
        book_id: props.bookId,
        highlighted_text: selectedText.value,
        note: noteText.value,
        color: noteColor.value,
        page: chapterIdx.value,
      }
    }
    notes.value.push(newNote)
    showNoteDialog.value = false
    emit('annotationSaved')
  } catch (e) {
    console.error('[TxtReader] 保存批注失败', e)
  }
}

function onDocumentClick(e: MouseEvent) {
  const target = e.target as HTMLElement
  // 点击非浮动按钮处时隐藏浮动按钮
  if (floatingBtnPos.value && !target.closest('.annotate-btn')) {
    floatingBtnPos.value = null
  }
  // 批注浮窗：点击浮窗内部不处理
  if (target.closest('.note-popup')) return
  const mark = target.closest('.txt-highlight') as HTMLElement | null
  if (mark) {
    const noteId = Number(mark.dataset.noteId)
    const note = notes.value.find(n => n.id === noteId)
    if (note && note.note) {
      const rect = mark.getBoundingClientRect()
      activeNotePopup.value = {
        text: note.highlighted_text,
        note: note.note,
        x: rect.left,
        y: rect.bottom + 8,
      }
      return
    }
  }
  activeNotePopup.value = null
}

async function loadNotes() {
  if (!useUserStore().isLoggedIn) return
  try {
    const res = await readingApi.listNotes(props.bookId)
    if (res && res.code === 0) {
      notes.value = res.data || []
    }
  } catch (e) {
    console.error('[TxtReader] 加载批注失败', e)
  }
}

// 批注通过 createNote 即时持久化；此方法供父组件（阅读器顶栏保存按钮 / 自动保存）调用，
// 返回当前章节已有批注数量，由父组件统一给出保存提醒。
function saveNotes() {
  return notes.value.length
}

defineExpose({ saveNotes })

function _sendProgress() {
  if (!useUserStore().isLoggedIn) {
    localStorage.setItem(
      `progress_${props.bookId}`,
      JSON.stringify({ offset: pendingOffset, percent: pendingPct })
    )
    return
  }
  readingApi
    .updateProgress(props.bookId, {
      last_offset: pendingOffset,
      percent: pendingPct,
      last_page: chapterIdx.value,
      last_chapter: pendingChapter || undefined,
    })
    .catch(() => {
      // 静默忽略进度同步失败（如网络抖动、422 等），避免弹窗刷屏
    })
}

function onScroll() {
  if (!contentRef.value) return
  const el = contentRef.value
  const offset = Math.round(el.scrollTop)
  const max = el.scrollHeight - el.clientHeight
  const pct = max > 0 ? offset / max : 0
  emit('progress', offset, pct)

  // 滚动时关闭浮动按钮与批注浮窗
  floatingBtnPos.value = null
  activeNotePopup.value = null

  // rAF 合并高频滚动事件
  pendingOffset = offset
  pendingPct = pct
  pendingChapter = chapters.value[chapterIdx.value]?.title || ''

  if (rafId == null) {
    rafId = requestAnimationFrame(() => {
      rafId = null
      const now = Date.now()
      if (now - lastProgressSent < 3000) return
      lastProgressSent = now
      _sendProgress()
    })
  }
}

onMounted(async () => {
  try {
    const res = await fetch(props.url)
    // 统一换行符，保证批注匹配跨行选区时稳定
    fullText.value = (await res.text()).replace(/\r\n/g, '\n').replace(/\r/g, '\n')
    chapters.value = splitChapters(fullText.value)
  } catch (e) {
    console.error('[TxtReader] 加载失败', e)
  }
  if (contentRef.value) {
    contentRef.value.addEventListener('scroll', onScroll, { passive: true })
  }
  document.addEventListener('click', onDocumentClick)
  loadNotes()
  if (useUserStore().isLoggedIn) {
    heartbeatTimer = window.setInterval(() => {
      readingApi.heartbeat(props.bookId, 60).catch(() => {})
    }, 60000)
  }
})

onBeforeUnmount(() => {
  if (heartbeatTimer) clearInterval(heartbeatTimer)
  if (rafId != null) cancelAnimationFrame(rafId)
  if (contentRef.value) contentRef.value.removeEventListener('scroll', onScroll)
  document.removeEventListener('click', onDocumentClick)
  // 离开前再保存一次进度
  if (lastProgressSent > 0) _sendProgress()
})
</script>

<style scoped lang="scss">
.reader-container {
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
}
.txt-toolbar {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 20px;
  background: var(--color-card-elevated);
  border-bottom: 1px solid var(--color-border-light);
  flex-wrap: wrap;
  box-shadow: var(--shadow-xs);
  z-index: 5;
}
.txt-content {
  flex: 1; overflow-y: auto;
  padding: 40px 48px 80px;
  line-height: 2;
  letter-spacing: 0.5px;
  white-space: pre-wrap;
  font-family: var(--font-serif);
  max-width: 800px;
  margin: 0 auto;
  width: 100%;
  transition: background var(--transition-base), color var(--transition-base);
}
.annotate-btn {
  position: fixed;
  z-index: 1001;
  transform: translate(-50%, -100%);
  background: var(--color-primary);
  color: #fff;
  padding: 6px 12px;
  border-radius: 6px;
  font-size: 13px;
  cursor: pointer;
  box-shadow: var(--shadow-sm);
  user-select: none;
  white-space: nowrap;
  &:hover { opacity: 0.9; }
}
.note-popup {
  position: fixed;
  z-index: 1001;
  background: var(--color-card-elevated);
  border: 1px solid var(--color-border-light);
  border-radius: 8px;
  padding: 12px;
  max-width: 320px;
  box-shadow: var(--shadow-md);
  .note-popup-text {
    font-size: 13px;
    color: var(--color-text-secondary);
    font-style: italic;
    margin-bottom: 8px;
    max-height: 80px;
    overflow-y: auto;
    white-space: pre-wrap;
  }
  .note-popup-note {
    font-size: 14px;
    color: var(--color-text);
    line-height: 1.6;
    white-space: pre-wrap;
  }
  .note-popup-actions { text-align: right; margin-top: 8px; }
}
.color-options { display: flex; gap: 10px; }
.color-swatch {
  width: 28px; height: 28px; border-radius: 50%;
  cursor: pointer; border: 2px solid transparent;
  transition: transform var(--transition-base);
  &:hover { transform: scale(1.1); }
  &.active {
    border-color: var(--color-text);
    box-shadow: 0 0 0 2px var(--color-card-elevated);
  }
}
.dialog-tip {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-top: 8px;
}
:deep(.txt-highlight) {
  border-radius: 2px;
  padding: 0 2px;
  color: inherit;
}
:deep(.note-indicator) {
  font-size: 0.8em;
  margin-left: 2px;
  cursor: pointer;
}
</style>
