<template>
  <div class="auth-page">
    <div class="auth-bg">
      <div class="bg-circle bg-circle-1"></div>
      <div class="bg-circle bg-circle-2"></div>
    </div>
    <div class="auth-card fade-in-up">
      <div class="auth-header">
        <el-icon :size="36" color="var(--color-primary)"><Reading /></el-icon>
        <h2 class="auth-title font-serif">书架</h2>
        <p class="auth-subtitle">加入书海</p>
      </div>
      <el-form :model="form" label-position="top" @submit.prevent="onSubmit" class="auth-form">
        <el-form-item>
          <el-input v-model="form.username" placeholder="用户名（3-64 位）" size="large" :prefix-icon="User" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.email" placeholder="邮箱（可选）" size="large" :prefix-icon="Message" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.password" type="password" show-password placeholder="密码（至少 6 位）" size="large" :prefix-icon="Lock" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="confirm" type="password" show-password placeholder="确认密码" size="large" :prefix-icon="Lock" />
        </el-form-item>
        <el-button type="primary" :loading="loading" @click="onSubmit" size="large" round class="submit-btn">
          注册
        </el-button>
      </el-form>
      <div class="auth-footer">
        已有账号？<router-link to="/login">去登录</router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Message, Reading } from '@element-plus/icons-vue'
import { authApi } from '@/api/auth'

const router = useRouter()
const loading = ref(false)
const form = reactive({ username: '', email: '', password: '' })
const confirm = ref('')

async function onSubmit() {
  if (!form.username || !form.password) return ElMessage.warning('请填写完整')
  if (form.password !== confirm.value) return ElMessage.error('两次密码不一致')
  loading.value = true
  try {
    const payload: { username: string; password: string; email?: string } = {
      username: form.username,
      password: form.password,
    }
    if (form.email && form.email.trim()) {
      payload.email = form.email.trim()
    }
    const res: any = await authApi.register(payload)
    if (res.code === 0) {
      ElMessage.success('注册成功，请登录')
      router.push('/login')
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.auth-page {
  min-height: calc(100vh - 64px - 48px);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  overflow: hidden;
}

.auth-bg {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 0;
}
.bg-circle {
  position: absolute;
  border-radius: 50%;
  filter: blur(60px);
  opacity: 0.5;
}
.bg-circle-1 {
  width: 400px; height: 400px;
  top: -100px; left: -100px;
  background: var(--color-primary-soft);
}
.bg-circle-2 {
  width: 500px; height: 500px;
  bottom: -150px; right: -150px;
  background: var(--color-gold-soft);
}

.auth-card {
  position: relative;
  z-index: 1;
  width: 420px;
  padding: 40px 36px;
  background: var(--color-card-elevated);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-elevated);
  border: 1px solid var(--color-border-light);
}

.auth-header {
  text-align: center;
  margin-bottom: 32px;
}
.auth-title {
  font-size: 28px;
  font-weight: 700;
  margin: 12px 0 4px;
  color: var(--color-primary-dark);
  letter-spacing: 4px;
}
.auth-subtitle {
  margin: 0;
  font-size: 13px;
  color: var(--color-text-tertiary);
  letter-spacing: 1px;
}

.auth-form {
  margin-bottom: 20px;
  :deep(.el-form-item) { margin-bottom: 18px; }
}

.submit-btn {
  width: 100%;
  margin-top: 4px;
  letter-spacing: 2px;
}

.auth-footer {
  text-align: center;
  font-size: 13px;
  color: var(--color-text-secondary);
}
</style>
