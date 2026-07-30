<template>
  <div v-loading="loading" class="dashboard">
    <!-- 统计卡片 -->
    <div class="stat-grid">
      <div class="stat-card">
        <div class="stat-icon stat-icon-books">
          <el-icon :size="24"><Files /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-label">图书总数</div>
          <div class="stat-value font-serif">{{ data.books_total }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-users">
          <el-icon :size="24"><UserFilled /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-label">用户总数</div>
          <div class="stat-value font-serif">{{ data.users_total }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-comments">
          <el-icon :size="24"><ChatLineRound /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-label">待审评论</div>
          <div class="stat-value font-serif" :class="{ 'stat-warn': data.comments_pending > 0 }">{{ data.comments_pending }}</div>
        </div>
      </div>
      <div class="stat-card">
        <div class="stat-icon stat-icon-storage">
          <el-icon :size="24"><Coin /></el-icon>
        </div>
        <div class="stat-info">
          <div class="stat-label">存储用量</div>
          <div class="stat-value font-serif">{{ storageDisplay }}<span class="stat-unit">{{ storageUnit }}</span></div>
        </div>
      </div>
    </div>

    <!-- 快捷操作 -->
    <div class="section">
      <h3 class="section-title font-serif">快捷操作</h3>
      <div class="quick-actions">
        <el-button type="primary" round @click="$router.push('/admin/upload')">
          <el-icon><Upload /></el-icon><span>上传图书</span>
        </el-button>
        <el-button round @click="$router.push('/admin/comments')">
          <el-icon><ChatLineRound /></el-icon><span>审核评论 ({{ data.comments_pending }})</span>
        </el-button>
        <el-button round @click="$router.push('/admin/users')">
          <el-icon><UserFilled /></el-icon><span>用户管理</span>
        </el-button>
        <el-button round @click="$router.push('/admin/tags')">
          <el-icon><PriceTag /></el-icon><span>标签层级</span>
        </el-button>
      </div>
    </div>

    <!-- 热门图书 -->
    <div class="section">
      <h3 class="section-title font-serif">热门图书 Top 10</h3>
      <el-card shadow="never" class="table-card">
        <el-table :data="data.top_books" stripe>
          <el-table-column type="index" width="60" label="#" />
          <el-table-column prop="title" label="书名" />
          <el-table-column prop="author" label="作者" width="160" />
          <el-table-column prop="view_count" label="阅读量" width="100" sortable />
          <el-table-column prop="download_count" label="下载量" width="100" sortable />
        </el-table>
      </el-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Files, UserFilled, ChatLineRound, Upload, Coin, PriceTag } from '@element-plus/icons-vue'
import { adminApi } from '@/api/admin'

const loading = ref(true)
const data = ref<any>({
  books_total: 0, users_total: 0, comments_pending: 0, comments_total: 0,
  total_read_seconds: 0, storage_used_bytes: 0, top_books: [],
})

const storageDisplay = computed(() => {
  const bytes = Number(data.value.storage_used_bytes) || 0
  if (bytes === 0) return 0
  const mb = bytes / 1024 / 1024
  if (mb < 1) return Number(((bytes / 1024).toFixed(0)))
  if (mb < 1024) return Number(mb.toFixed(1))
  return Number((mb / 1024).toFixed(2))
})

const storageUnit = computed(() => {
  const bytes = Number(data.value.storage_used_bytes) || 0
  if (bytes === 0) return ''
  const mb = bytes / 1024 / 1024
  if (mb < 1) return 'KB'
  if (mb < 1024) return 'MB'
  return 'GB'
})

async function load() {
  loading.value = true
  try {
    const res: any = await adminApi.dashboard()
    if (res.code === 0) data.value = res.data
  } finally { loading.value = false }
}
onMounted(load)
</script>

<style scoped lang="scss">
.dashboard {
  max-width: 1200px;
  margin: 0 auto;
}

/* 统计卡片 */
.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 32px;
}
.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  background: var(--color-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border-light);
  box-shadow: var(--shadow-sm);
  transition: transform var(--transition-fast), box-shadow var(--transition-fast);
  &:hover {
    transform: translateY(-2px);
    box-shadow: var(--shadow-card);
  }
}
.stat-icon {
  width: 48px; height: 48px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
}
.stat-icon-books { background: linear-gradient(135deg, var(--color-primary), var(--color-primary-light)); }
.stat-icon-users { background: linear-gradient(135deg, var(--color-gold), #d4a548); }
.stat-icon-comments { background: linear-gradient(135deg, var(--color-accent), var(--color-accent-light)); }
.stat-icon-storage { background: linear-gradient(135deg, #5a6d6c, #7a8d8c); }

.stat-info { flex: 1; }
.stat-label {
  font-size: 13px;
  color: var(--color-text-tertiary);
  margin-bottom: 4px;
}
.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--color-text);
}
.stat-unit {
  font-size: 14px;
  font-weight: 400;
  color: var(--color-text-secondary);
  margin-left: 4px;
}
.stat-warn { color: var(--color-accent); }

/* 区块 */
.section {
  margin-bottom: 32px;
}
.section-title {
  font-size: 18px;
  font-weight: 600;
  color: var(--color-text);
  margin: 0 0 16px;
  position: relative;
  padding-left: 12px;
  &::before {
    content: '';
    position: absolute;
    left: 0; top: 50%;
    transform: translateY(-50%);
    width: 4px; height: 18px;
    background: var(--color-primary);
    border-radius: 2px;
  }
}

.quick-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.table-card {
  border-radius: var(--radius-lg);
  :deep(.el-card__body) { padding: 0; }
}
</style>
