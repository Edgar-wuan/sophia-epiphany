<template>
  <div v-loading="loading" class="book-detail">
    <template v-if="book">
      <!-- 顶部信息区 -->
      <div class="header fade-in-up">
        <div class="cover-wrap">
          <div class="cover">
            <img
              v-if="book.cover_path"
              :src="`/api/v1/books/${book.id}/cover?t=${encodeURIComponent(book.cover_path)}`"
              :alt="book.title"
              loading="eager"
              decoding="async"
              @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')"
            />
            <div v-else class="cover-placeholder">
              <el-icon :size="48"><Reading /></el-icon>
              <span class="placeholder-title font-serif">{{ book.title?.slice(0, 8) }}</span>
            </div>
          </div>
          <span class="format-badge">{{ book.format.toUpperCase() }}</span>
        </div>

        <div class="info">
          <h1 class="title font-serif">{{ book.title }}</h1>
          <div class="author-line">
            <el-icon><User /></el-icon>
            <span>{{ book.author || '佚名' }}</span>
            <span class="dot">·</span>
            <span>{{ book.publisher || '未知出版社' }}</span>
            <span class="dot" v-if="book.publish_year">·</span>
            <span v-if="book.publish_year">{{ book.publish_year }}</span>
          </div>

          <div class="meta-row">
            <div class="stat-chips">
              <span class="chip">
                <el-icon><View /></el-icon>
                <span>{{ book.view_count }} 阅读</span>
              </span>
              <span class="chip">
                <el-icon><Download /></el-icon>
                <span>{{ book.download_count }} 下载</span>
              </span>
            </div>
          </div>

          <div class="tags" v-if="book.tags?.length">
            <el-tag v-for="t in book.tags" :key="t" type="info" size="small" effect="plain" round>{{ t }}</el-tag>
          </div>

          <div class="desc">{{ book.description || '暂无简介' }}</div>

          <div class="actions">
            <el-button type="primary" size="large" round @click="goRead">
              <el-icon><Reading /></el-icon>
              <span>开始阅读</span>
            </el-button>
            <el-button size="large" round @click="onDownload">
              <el-icon><Download /></el-icon>
              <span>下载</span>
            </el-button>
          </div>
        </div>
      </div>

      <!-- 标签页 -->
      <el-tabs v-model="tab" class="tabs">
        <el-tab-pane label="评论" name="comments">
          <CommentSection :book-id="book.id" />
        </el-tab-pane>
        <el-tab-pane label="详情" name="info">
          <div class="detail-grid">
            <div class="detail-item">
              <span class="detail-label">出版社</span>
              <span class="detail-value">{{ book.publisher || '—' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">出版年份</span>
              <span class="detail-value">{{ book.publish_year || '—' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">语言</span>
              <span class="detail-value">{{ book.language }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">页数</span>
              <span class="detail-value">{{ book.page_count || '—' }}</span>
            </div>
            <div class="detail-item">
              <span class="detail-label">文件大小</span>
              <span class="detail-value">{{ formatSize(book.file_size) }}</span>
            </div>
          </div>
        </el-tab-pane>
      </el-tabs>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, View, Download, Reading } from '@element-plus/icons-vue'
import { bookApi, type Book } from '@/api/book'
import CommentSection from '@/components/CommentSection.vue'

const route = useRoute()
const router = useRouter()
const book = ref<Book | null>(null)
const loading = ref(true)
const tab = ref('comments')

async function load() {
  loading.value = true
  try {
    const res: any = await bookApi.detail(Number(route.params.id))
    if (res.code === 0) book.value = res.data
  } finally {
    loading.value = false
  }
}

function goRead() {
  router.push({ name: 'reader', params: { id: route.params.id } })
}

async function onDownload() {
  if (!book.value) return
  try {
    await bookApi.download(book.value.id, `${book.value.title}.${book.value.format}`)
    ElMessage.success('下载开始')
  } catch (e: any) {
    ElMessage.error('下载失败: ' + (e?.message || '未知错误'))
  }
}

function formatSize(bytes: number) {
  if (!bytes) return '—'
  const mb = bytes / 1024 / 1024
  return mb < 1 ? `${(bytes / 1024).toFixed(0)} KB` : `${mb.toFixed(1)} MB`
}

onMounted(load)
</script>

<style scoped lang="scss">
.book-detail {
  max-width: 1100px;
  margin: 0 auto;
}

/* 顶部信息区 */
.header {
  display: flex;
  gap: 40px;
  margin-bottom: 40px;
  padding: 32px;
  background: var(--color-card);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-card);
  border: 1px solid var(--color-border-light);
}

.cover-wrap {
  position: relative;
  flex-shrink: 0;
}
.cover {
  width: 220px;
  aspect-ratio: 3 / 4;
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-elevated);
  background: linear-gradient(135deg, var(--color-bg-soft), var(--color-bg));
  img {
    width: 100%; height: 100%;
    object-fit: cover;
  }
}
.cover-placeholder {
  width: 100%; height: 100%;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  gap: 12px;
  color: var(--color-text-tertiary);
}
.placeholder-title {
  font-size: 14px;
  opacity: 0.6;
}
.format-badge {
  position: absolute;
  bottom: -8px; left: 50%;
  transform: translateX(-50%);
  background: var(--color-primary);
  color: #fff;
  padding: 4px 16px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 1px;
  box-shadow: var(--shadow-sm);
  white-space: nowrap;
}

.info { flex: 1; min-width: 0; }
.title {
  margin: 0 0 12px;
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text);
  line-height: 1.3;
}
.author-line {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-secondary);
  font-size: 14px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  .dot { color: var(--color-text-tertiary); margin: 0 2px; }
}

.meta-row {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 12px;
}
.stat-chips {
  display: flex;
  gap: 12px;
}
.chip {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 6px 12px;
  background: var(--color-bg-soft);
  border-radius: 20px;
  font-size: 12px;
  color: var(--color-text-secondary);
}

.tags {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.desc {
  color: var(--color-text-secondary);
  line-height: 1.9;
  margin-bottom: 28px;
  font-size: 14px;
  padding: 16px;
  background: var(--color-bg-soft);
  border-radius: var(--radius-md);
  border-left: 3px solid var(--color-primary);
}

.actions {
  display: flex;
  gap: 12px;
}

/* 标签页 */
.tabs {
  margin-top: 8px;
}

/* 详情网格 */
.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  padding: 8px 0;
}
.detail-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  background: var(--color-card);
  border-radius: var(--radius-md);
  border: 1px solid var(--color-border-light);
}
.detail-label {
  color: var(--color-text-tertiary);
  font-size: 13px;
}
.detail-value {
  color: var(--color-text);
  font-weight: 500;
  font-size: 14px;
}

@media (max-width: 768px) {
  .header {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .author-line, .meta-row, .tags, .actions {
    justify-content: center;
  }
}
</style>
