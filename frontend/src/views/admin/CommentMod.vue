<template>
  <div class="comment-mod-page">
    <div class="page-header">
      <h2 class="page-title font-serif">评论审核</h2>
      <el-radio-group v-model="status" @change="load">
        <el-radio-button label="pending">待审核</el-radio-button>
        <el-radio-button label="approved">已通过</el-radio-button>
        <el-radio-button label="hidden">已隐藏</el-radio-button>
        <el-radio-button label="spam">垃圾</el-radio-button>
      </el-radio-group>
    </div>

  <el-card shadow="never" class="manage-card">
    <el-table :data="comments" stripe v-loading="loading">
      <el-table-column prop="username" label="用户" width="120" />
      <el-table-column prop="content" label="评论内容" min-width="300" show-overflow-tooltip />
      <el-table-column prop="book_id" label="图书ID" width="80" />
      <el-table-column prop="created_at" label="时间" width="160">
        <template #default="{ row }">{{ row.created_at?.slice(0,16).replace('T',' ') }}</template>
      </el-table-column>
      <el-table-column label="操作" width="280" fixed="right">
        <template #default="{ row }">
          <el-button text size="small" type="success" @click="mod(row, 'approve')">通过</el-button>
          <el-button text size="small" type="warning" @click="mod(row, 'hide')">隐藏</el-button>
          <el-button text size="small" @click="mod(row, 'spam')">标垃圾</el-button>
          <el-button text size="small" @click="mod(row, 'pin')">{{ row.is_pinned ? '取消置顶' : '置顶' }}</el-button>
          <el-button text size="small" type="danger" @click="mod(row, 'delete')">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-model:current-page="page"
      :page-size="20" :total="total"
      layout="prev, pager, next"
      @current-change="load"
      style="margin-top: 16px; justify-content: center; display: flex;"
    />
  </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { adminApi } from '@/api/admin'

const comments = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const status = ref('pending')
const loading = ref(false)

async function load() {
  loading.value = true
  try {
    const res: any = await adminApi.listComments({ status: status.value, page: page.value, page_size: 20 })
    if (res.code === 0) { comments.value = res.data; total.value = res.total }
  } finally { loading.value = false }
}

async function mod(row: any, action: string) {
  const res: any = await adminApi.moderateComment(row.id, action)
  if (res.code === 0) {
    ElMessage.success('操作成功')
    if (action === 'delete') {
      comments.value = comments.value.filter(c => c.id !== row.id)
    } else {
      load()
    }
  }
}

onMounted(load)
</script>

<style scoped lang="scss">
.comment-mod-page {
  max-width: 1200px;
  margin: 0 auto;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  flex-wrap: wrap;
  gap: 12px;
}
.page-title {
  font-size: 22px;
  font-weight: 600;
  margin: 0;
  color: var(--color-text);
}
.manage-card {
  border-radius: var(--radius-lg);
}
</style>
