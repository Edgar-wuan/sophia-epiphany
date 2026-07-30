<template>
  <el-card>
    <div class="header">
      <h2>我的笔记</h2>
      <div class="header-tools">
        <el-select v-model="bookFilter" placeholder="按图书筛选" clearable @change="load" style="width: 220px">
          <el-option v-for="b in books" :key="b.id" :label="b.title" :value="b.id" />
        </el-select>
        <el-tooltip :content="bookFilter ? '导出该书笔记为 TXT' : '请先选择图书'" placement="top">
          <span>
            <el-button
              type="primary"
              :icon="Download"
              :disabled="!bookFilter"
              :loading="exporting"
              @click="exportNotes"
            >导出笔记</el-button>
          </span>
        </el-tooltip>
      </div>
    </div>
    <el-timeline>
      <el-timeline-item v-for="n in notes" :key="n.id" :timestamp="n.created_at" placement="top">
        <el-card>
          <div v-if="n.highlighted_text" class="highlight" :style="{ background: colorMap[n.color] || '#fff3cd' }">
            {{ n.highlighted_text }}
          </div>
          <div v-else class="page-tag">第 {{ n.page }} 页批注</div>
          <div v-if="n.note" class="note">{{ n.note }}</div>
          <div class="actions">
            <el-button text size="small" type="danger" @click="del(n)">删除</el-button>
          </div>
        </el-card>
      </el-timeline-item>
    </el-timeline>
    <el-empty v-if="notes.length === 0" description="还没有笔记" />
  </el-card>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download } from '@element-plus/icons-vue'
import { readingApi, type Note } from '@/api/reading'
import { bookApi } from '@/api/book'
import { useUserStore } from '@/stores/user'

const notes = ref<Note[]>([])
const books = ref<any[]>([])
const bookFilter = ref<number | undefined>()
const exporting = ref(false)
const colorMap: Record<string, string> = {
  yellow: '#fff3cd', green: '#d4edda', blue: '#cce5ff', pink: '#f8d7da',
}

async function load() {
  const [notesRes, booksRes]: any[] = await Promise.all([
    readingApi.listNotes(bookFilter.value),
    bookApi.list({ page: 1, page_size: 100 }),
  ])
  if (notesRes.code === 0) notes.value = notesRes.data
  if (booksRes.code === 0) books.value = booksRes.data
}

async function del(n: Note) {
  await ElMessageBox.confirm('确定删除这条笔记？', '提示', { type: 'warning' })
  await readingApi.deleteNote(n.id)
  ElMessage.success('已删除')
  load()
}

// 导出某本书的笔记详情为 TXT：书籍简介 + n 个（划线文字/页码 + 笔记内容）
async function exportNotes() {
  if (!bookFilter.value) {
    ElMessage.warning('请先选择要导出的图书')
    return
  }
  exporting.value = true
  try {
    const token = useUserStore().token || ''
    const url = readingApi.exportNotes(bookFilter.value)
    const res = await fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
    if (!res.ok) {
      ElMessage.error(`导出失败 (${res.status})`)
      return
    }
    const blob = await res.blob()
    // 解析文件名
    const cd = res.headers.get('Content-Disposition') || ''
    let name = '笔记.txt'
    const utf8Match = cd.match(/filename\*=UTF-8''([^;]+)/i)
    if (utf8Match?.[1]) name = decodeURIComponent(utf8Match[1])
    const blobUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = name
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000)
    ElMessage.success('笔记已导出')
  } catch (e: any) {
    ElMessage.error(e?.message || '导出失败')
  } finally {
    exporting.value = false
  }
}

onMounted(load)
</script>

<style scoped lang="scss">
.header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
.header-tools { display: flex; gap: 12px; align-items: center; }
.highlight { padding: 8px 12px; border-radius: 4px; margin-bottom: 8px; font-style: italic; }
.page-tag { padding: 4px 10px; border-radius: 4px; margin-bottom: 8px; background: var(--color-bg-soft); color: var(--color-text-secondary); font-size: 13px; display: inline-block; }
.note { color: #666; }
.actions { margin-top: 8px; text-align: right; }
</style>
