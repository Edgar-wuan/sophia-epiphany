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
        <p class="auth-subtitle">欢迎回来</p>
      </div>
      <el-form :model="form" label-position="top" @submit.prevent="onSubmit" class="auth-form">
        <el-form-item>
          <el-input v-model="form.username" placeholder="用户名" size="large" :prefix-icon="User" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.password" type="password" show-password placeholder="密码" size="large" :prefix-icon="Lock" />
        </el-form-item>
        <el-button type="primary" native-type="submit" :loading="loading" size="large" round class="submit-btn">
          登录
        </el-button>
      </el-form>
      <div class="auth-footer">
        还没有账号？<router-link to="/register">立即注册</router-link>
      </div>
      <el-alert type="info" :closable="false" class="auth-tip" show-icon>
        游客可直接浏览书架，登录后可记录阅读进度、发表评论、收藏图书。
      </el-alert>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Reading } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)
const form = reactive({ username: '', password: '' })

async function onSubmit() {
  if (!form.username || !form.password) return ElMessage.warning('请填写完整')
  loading.value = true
  try {
    const res: any = await userStore.login(form)
    const data = res.code === 0 ? res.data : res
    if (data && data.access_token) {
      ElMessage.success('登录成功')
      await Promise.resolve()
      let redirect = (route.query.redirect as string) || '/'
      if (redirect === '/login' || !redirect.startsWith('/')) redirect = '/'
      try {
        await router.replace(redirect)
      } catch (navErr) {
        window.location.href = redirect
      }
    } else {
      ElMessage.error(res.message || '登录失败')
    }
  } catch (e: any) {
    const msg = e?.message || e?.detail || '登录失败，请检查网络或后端服务'
    ElMessage.error(msg)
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
  width: 400px;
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
  margin-bottom: 16px;
}

.auth-tip {
  border-radius: var(--radius-md);
}
</style>
