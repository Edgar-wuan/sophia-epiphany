<template>
  <el-card>
    <h2>个人资料</h2>
    <el-form :model="form" label-width="80px" style="max-width: 500px">
      <el-form-item label="用户名">
        <el-input :model-value="userStore.username" disabled />
      </el-form-item>
      <el-form-item label="邮箱">
        <el-input v-model="form.email" />
      </el-form-item>
      <el-form-item label="头像 URL">
        <el-input v-model="form.avatar" placeholder="留空使用默认头像" />
      </el-form-item>
      <el-form-item label="简介">
        <el-input v-model="form.bio" type="textarea" :rows="3" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="save">保存</el-button>
      </el-form-item>
    </el-form>

    <el-divider>修改密码</el-divider>
    <el-form :model="pwdForm" label-width="80px" style="max-width: 500px">
      <el-form-item label="原密码">
        <el-input v-model="pwdForm.old" type="password" show-password />
      </el-form-item>
      <el-form-item label="新密码">
        <el-input v-model="pwdForm.new" type="password" show-password />
      </el-form-item>
      <el-form-item>
        <el-button @click="changePwd">修改密码</el-button>
      </el-form-item>
    </el-form>
  </el-card>
</template>

<script setup lang="ts">
import { reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { authApi } from '@/api/auth'

const userStore = useUserStore()
const form = reactive({ email: '', avatar: '', bio: '' })
const pwdForm = reactive({ old: '', new: '' })

onMounted(() => {
  if (userStore.user) {
    form.email = userStore.user.email || ''
    form.avatar = userStore.user.avatar || ''
    form.bio = userStore.user.bio || ''
  }
})

async function save() {
  // 发送完整字段，确保后端不会把未发送的字段清空
  const payload: any = {
    email: form.email || null,
    avatar: form.avatar || null,
    bio: form.bio,
  }
  const res: any = await authApi.updateMe(payload)
  if (res.code === 0) {
    ElMessage.success('已保存')
    userStore.user = res.data
    localStorage.setItem('bookshelf_user', JSON.stringify(res.data))
  } else {
    ElMessage.error(res.message || '保存失败')
  }
}

async function changePwd() {
  if (!pwdForm.old || !pwdForm.new) return ElMessage.warning('请填写完整')
  const res: any = await authApi.changePassword(pwdForm.old, pwdForm.new)
  if (res.code === 0) {
    ElMessage.success('密码已更新')
    pwdForm.old = pwdForm.new = ''
  }
}
</script>
