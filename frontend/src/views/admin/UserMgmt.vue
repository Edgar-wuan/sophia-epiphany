<template>
  <div class="user-mgmt-page">
    <div class="page-header">
      <h2 class="page-title font-serif">用户管理</h2>
      <div class="header-actions">
        <el-input v-model="q" placeholder="搜索用户名/邮箱" style="width: 220px" @keyup.enter="load" />
        <el-checkbox v-model="bannedOnly" @change="load">只看封禁</el-checkbox>
      </div>
    </div>

  <el-card shadow="never" class="manage-card">
    <el-table :data="users" stripe v-loading="loading">
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column prop="username" label="用户名" width="160" />
      <el-table-column prop="email" label="邮箱" width="200" />
      <el-table-column prop="role" label="角色" width="100">
        <template #default="{ row }">
          <el-tag :type="row.role === 'admin' ? 'danger' : 'info'">{{ row.role === 'admin' ? '管理员' : '读者' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.is_banned ? 'danger' : 'success'">{{ row.is_banned ? '已封禁' : '正常' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="注册时间" width="160">
        <template #default="{ row }">{{ row.created_at?.slice(0,16).replace('T',' ') }}</template>
      </el-table-column>
      <el-table-column label="操作" width="160" fixed="right">
        <template #default="{ row }">
          <el-button v-if="!row.is_banned && row.role !== 'admin'" text size="small" type="danger" @click="ban(row)">封禁</el-button>
          <el-button v-else-if="row.is_banned" text size="small" type="success" @click="unban(row)">解封</el-button>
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

    <!-- 封禁弹窗 -->
    <el-dialog v-model="banDialog" title="封禁用户" width="400px">
      <el-form :model="banForm" label-width="80px">
        <el-form-item label="用户">
          <span>{{ banTarget?.username }}</span>
        </el-form-item>
        <el-form-item label="封禁时长">
          <el-radio-group v-model="banForm.days">
            <el-radio :label="1">1天</el-radio>
            <el-radio :label="7">7天</el-radio>
            <el-radio :label="30">30天</el-radio>
            <el-radio :label="0">永久</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="原因">
          <el-input v-model="banForm.reason" type="textarea" :rows="2" placeholder="将通知用户" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="banDialog = false">取消</el-button>
        <el-button type="danger" @click="confirmBan">确认封禁</el-button>
      </template>
    </el-dialog>
  </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi } from '@/api/admin'

const users = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const q = ref('')
const bannedOnly = ref(false)
const loading = ref(false)
const banDialog = ref(false)
const banTarget = ref<any>(null)
const banForm = reactive({ days: 7, reason: '' })

async function load() {
  loading.value = true
  try {
    const res: any = await adminApi.listUsers({
      q: q.value, banned: bannedOnly.value || undefined,
      page: page.value, page_size: 20,
    })
    if (res.code === 0) { users.value = res.data; total.value = res.total }
  } finally { loading.value = false }
}

function ban(row: any) {
  banTarget.value = row
  banForm.days = 7
  banForm.reason = ''
  banDialog.value = true
}

async function confirmBan() {
  const res: any = await adminApi.banUser(banTarget.value.id, banForm.reason, banForm.days)
  if (res.code === 0) {
    ElMessage.success('已封禁')
    banDialog.value = false
    load()
  }
}

async function unban(row: any) {
  await ElMessageBox.confirm(`确定解封用户 ${row.username}？`, '提示', { type: 'warning' })
  const res: any = await adminApi.unbanUser(row.id)
  if (res.code === 0) {
    ElMessage.success('已解封')
    load()
  }
}

onMounted(load)
</script>

<style scoped lang="scss">
.user-mgmt-page {
  max-width: 1200px;
  margin: 0 auto;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}
.page-title {
  font-size: 22px;
  font-weight: 600;
  margin: 0;
  color: var(--color-text);
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}
.manage-card {
  border-radius: var(--radius-lg);
}
</style>
