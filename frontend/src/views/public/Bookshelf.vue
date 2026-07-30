<template>
  <div class="bookshelf">
    <!-- 顶部区域 -->
    <div class="hero">
      <div class="hero-content">
        <h1 class="hero-title font-serif">书架</h1>
        <p class="hero-subtitle">翰墨书香 · 静心阅读</p>
      </div>
    </div>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <div class="filter-group">
        <el-select v-model="filter.sort" placeholder="排序" style="width: 140px" @change="loadBooks">
          <el-option label="最新上传" value="created_at" />
          <el-option label="最多阅读" value="view_count" />
          <el-option label="书名" value="title" />
        </el-select>
        <el-select v-model="filter.format" placeholder="格式" clearable style="width: 120px" @change="loadBooks">
          <el-option label="EPUB" value="epub" />
          <el-option label="PDF" value="pdf" />
          <el-option label="TXT" value="txt" />
          <el-option label="MOBI" value="mobi" />
        </el-select>
        <el-cascader
          v-model="tagPath"
          :options="tagTree"
          :props="cascaderProps"
          placeholder="标签筛选"
          clearable
          filterable
          style="width: 220px"
          @change="onTagChange"
        >
          <template #default="{ data }">
            <span class="cascader-tag">
              <el-icon class="cascader-tag-icon"><PriceTag /></el-icon>{{ data.label }}
            </span>
          </template>
        </el-cascader>
      </div>
      <div class="result-count" v-if="total > 0">
        共 <span class="count-num">{{ total }}</span> 本
      </div>
    </div>

    <!-- 书架网格 -->
    <div v-loading="loading" class="grid">
      <div
        v-for="(book, idx) in books"
        :key="book.id"
        class="book-card fade-in-up"
        :style="{ animationDelay: `${Math.min(idx * 0.04, 0.4)}s` }"
        @click="goDetail(book.id)"
      >
        <div class="cover">
          <img
            v-if="book.cover_path"
            :src="`/api/v1/books/${book.id}/cover?t=${encodeURIComponent(book.cover_path)}`"
            :alt="book.title"
            loading="lazy"
            decoding="async"
            @error="(e) => ((e.target as HTMLImageElement).style.display = 'none')"
          />
          <div v-else class="cover-placeholder">
            <el-icon :size="32"><Reading /></el-icon>
            <span class="placeholder-title font-serif">{{ book.title?.slice(0, 6) }}</span>
          </div>
          <!-- 格式标签 -->
          <span class="format-tag">{{ book.format.toUpperCase() }}</span>
          <!-- 悬浮遮罩 -->
          <div class="cover-overlay">
            <el-icon :size="28"><View /></el-icon>
            <span>查看详情</span>
          </div>
        </div>
        <div class="info">
          <div class="title text-ellipsis font-serif">{{ book.title }}</div>
          <div class="author text-ellipsis">{{ book.author || '佚名' }}</div>
          <div class="meta">
            <span class="views">
              <el-icon><View /></el-icon>{{ book.view_count }}
            </span>
          </div>
        </div>
      </div>
      <el-empty v-if="!loading && books.length === 0" description="书架空空如也" />
    </div>

    <el-pagination
      v-if="total > 0"
      v-model:current-page="filter.page"
      :page-size="filter.page_size"
      :total="total"
      layout="prev, pager, next"
      @current-change="loadBooks"
      class="pager"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { PriceTag, View, Reading } from '@element-plus/icons-vue'
import { bookApi, type Book, type BookListParams } from '@/api/book'

const route = useRoute()
const router = useRouter()
const books = ref<Book[]>([])
const total = ref(0)
const loading = ref(false)
const filter = reactive<BookListParams>({
  q: '', sort: 'created_at', order: 'desc', format: undefined, tag: '',
  page: 1, page_size: 24,
})

// 标签层级树：由管理员后台配置，读者按 一级 -> 二级 -> ... 级联筛选
const tagTree = ref<any[]>([])
const tagPath = ref<string[]>([])
const cascaderProps = {
  expandTrigger: 'hover' as const,
  checkStrictly: true,  // 允许选择任意一级标签
  emitPath: true,       // 返回完整路径
  value: 'value',
  label: 'label',
  children: 'children',
}

async function loadTagTree() {
  try {
    const res: any = await bookApi.tagTree()
    if (res.code === 0) tagTree.value = res.data || []
  } catch { /* 静默 */ }
}

// 收集某个节点及其所有后代标签的 value（用于多标签筛选）
function collectSubtreeValues(tree: any[], path: string[]): string[] {
  if (!path.length) return []
  let nodes = tree
  let target: any = null
  for (const seg of path) {
    target = nodes.find(n => n.value === seg)
    if (!target) return []
    nodes = target.children || []
  }
  const result: string[] = []
  const walk = (n: any) => {
    result.push(n.value)
    ;(n.children || []).forEach(walk)
  }
  walk(target)
  return result
}

function onTagChange() {
  const values = collectSubtreeValues(tagTree.value, tagPath.value)
  filter.tag = values.join(',') || ''
  filter.page = 1
  loadBooks()
}

async function loadBooks() {
  loading.value = true
  try {
    const res: any = await bookApi.list(filter)
    if (res.code === 0) {
      books.value = res.data
      total.value = res.total
    }
  } finally {
    loading.value = false
  }
}

function goDetail(id: number) {
  router.push({ name: 'book-detail', params: { id } })
}

watch(() => route.query.q, (q) => {
  filter.q = (q as string) || ''
  filter.page = 1
  loadBooks()
})

onMounted(() => {
  filter.q = (route.query.q as string) || ''
  loadTagTree()
  loadBooks()
})
</script>

<style scoped lang="scss">
.bookshelf {
  max-width: 1280px;
  margin: 0 auto;
}

/* 顶部 Hero */
.hero {
  margin-bottom: 32px;
  padding: 48px 32px;
  border-radius: var(--radius-xl);
  background:
    linear-gradient(135deg, var(--color-primary-soft) 0%, var(--color-gold-soft) 100%),
    var(--color-card);
  border: 1px solid var(--color-border-light);
  position: relative;
  overflow: hidden;
  &::before {
    content: '';
    position: absolute;
    top: -50%; right: -10%;
    width: 400px; height: 400px;
    background: radial-gradient(circle, var(--color-primary-soft) 0%, transparent 70%);
    pointer-events: none;
  }
}
.hero-content { position: relative; z-index: 1; }
.hero-title {
  font-size: 42px;
  font-weight: 700;
  margin: 0 0 8px;
  color: var(--color-primary-dark);
  letter-spacing: 4px;
}
.hero-subtitle {
  margin: 0;
  font-size: 15px;
  color: var(--color-text-secondary);
  letter-spacing: 2px;
}

/* 筛选栏 */
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 12px;
}
.filter-group {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.cascader-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.cascader-tag-icon {
  font-size: 12px;
  color: var(--color-text-tertiary);
}
.result-count {
  font-size: 13px;
  color: var(--color-text-tertiary);
  font-family: var(--font-serif);
  .count-num {
    color: var(--color-primary);
    font-weight: 600;
    font-size: 15px;
  }
}

/* 书架网格 */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(170px, 1fr));
  gap: 24px;
  min-height: 400px;
}

/* 书卡片 */
.book-card {
  background: var(--color-card);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  cursor: pointer;
  transition: transform var(--transition-base), box-shadow var(--transition-base);
  border: 1px solid var(--color-border-light);
  &:hover {
    transform: translateY(-6px);
    box-shadow: var(--shadow-hover);
    .cover-overlay { opacity: 1; }
    .cover img { transform: scale(1.05); }
  }
}

.cover {
  position: relative;
  aspect-ratio: 3 / 4;
  background: linear-gradient(135deg, var(--color-bg-soft), var(--color-bg));
  overflow: hidden;
  img {
    width: 100%; height: 100%;
    object-fit: cover;
    transition: transform var(--transition-slow);
  }
}
.cover-placeholder {
  width: 100%; height: 100%;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  gap: 8px;
  color: var(--color-text-tertiary);
  background: linear-gradient(135deg, var(--color-bg-soft), var(--color-bg));
}
.placeholder-title {
  font-size: 13px;
  opacity: 0.6;
}

.format-tag {
  position: absolute;
  top: 10px; right: 10px;
  background: rgba(42, 38, 34, 0.75);
  backdrop-filter: blur(8px);
  color: #fff;
  padding: 3px 8px;
  border-radius: var(--radius-sm);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.5px;
}

.cover-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgba(44, 95, 93, 0.85) 0%, rgba(44, 95, 93, 0.2) 60%, transparent 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  padding-bottom: 20px;
  gap: 6px;
  color: #fff;
  font-size: 12px;
  opacity: 0;
  transition: opacity var(--transition-base);
}

.info { padding: 14px 14px 16px; }
.title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 4px;
  line-height: 1.4;
}
.author {
  font-size: 12px;
  color: var(--color-text-secondary);
  margin-bottom: 10px;
}
.meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 11px;
  color: var(--color-text-tertiary);
}
.views {
  display: flex;
  align-items: center;
  gap: 3px;
}

.pager {
  margin-top: 32px;
  display: flex;
  justify-content: center;
}
</style>
