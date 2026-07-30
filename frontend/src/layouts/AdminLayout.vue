<template>
  <el-container class="admin-layout">
    <el-aside width="240px" class="aside">
      <div class="logo" @click="$router.push('/admin/dashboard')">
        <el-icon :size="22"><Setting /></el-icon>
        <span class="logo-text font-serif">管理后台</span>
      </div>
      <el-menu :default-active="activeMenu" router class="aside-menu">
        <el-menu-item index="/admin/dashboard">
          <el-icon><DataLine /></el-icon><span>仪表盘</span>
        </el-menu-item>
        <el-menu-item index="/admin/books">
          <el-icon><Files /></el-icon><span>图书管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/upload">
          <el-icon><Upload /></el-icon><span>上传图书</span>
        </el-menu-item>
        <el-menu-item index="/admin/comments">
          <el-icon><ChatLineRound /></el-icon><span>评论审核</span>
        </el-menu-item>
        <el-menu-item index="/admin/users">
          <el-icon><UserFilled /></el-icon><span>用户管理</span>
        </el-menu-item>
        <el-menu-item index="/admin/tags">
          <el-icon><PriceTag /></el-icon><span>标签层级</span>
        </el-menu-item>
        <el-menu-item index="/" class="back-item">
          <el-icon><Back /></el-icon><span>返回前台</span>
        </el-menu-item>
      </el-menu>
    </el-aside>
    <el-container>
      <el-header class="header">
        <div class="header-left">
          <span class="welcome">欢迎回来，</span>
          <span class="username font-serif">{{ userStore.username }}</span>
        </div>
        <el-button text @click="$router.push('/')">
          <el-icon><Back /></el-icon>
          <span style="margin-left:4px">查看前台</span>
        </el-button>
      </el-header>
      <el-main class="main">
        <router-view v-slot="{ Component }">
          <transition name="page" mode="out-in">
            <component :is="Component" />
          </transition>
        </router-view>
      </el-main>
    </el-container>
  </el-container>

  <!-- 进入后台的二次核验弹窗 -->
  <el-dialog
    v-model="verifyVisible"
    title="管理员身份核验"
    width="400px"
    :close-on-click-modal="false"
    :close-on-press-escape="false"
    :show-close="false"
    align-center
  >
    <p style="margin: 0 0 16px; color: var(--color-text-secondary); font-size: 13px;">
      进入管理后台需要再次验证管理员账号密码。
    </p>
    <el-form :model="verifyForm" label-width="80px" @submit.prevent="doVerify">
      <el-form-item label="账号">
        <el-input v-model="verifyForm.username" placeholder="请输入管理员账号" />
      </el-form-item>
      <el-form-item label="密码">
        <el-input v-model="verifyForm.password" type="password" show-password placeholder="请输入管理员密码" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="goHome">取消</el-button>
      <el-button type="primary" :loading="verifyLoading" @click="doVerify">
        核验
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { authApi } from '@/api/auth'
import { ElMessage } from 'element-plus'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const activeMenu = computed(() => route.path)

const verifyVisible = ref(false)
const verifyLoading = ref(false)
const verifyForm = ref({ username: '', password: '' })

const VERIFY_KEY = 'admin_verified_at'
const VERIFY_TTL_MS = 30 * 60 * 1000 // 30 分钟内免重复核验

function isVerified() {
  const ts = sessionStorage.getItem(VERIFY_KEY)
  if (!ts) return false
  return Date.now() - Number(ts) < VERIFY_TTL_MS
}

function setVerified() {
  sessionStorage.setItem(VERIFY_KEY, String(Date.now()))
}

onMounted(() => {
  if (!isVerified()) {
    verifyVisible.value = true
  }
})

async function doVerify() {
  if (!verifyForm.value.username || !verifyForm.value.password) {
    return ElMessage.warning('请输入账号和密码')
  }
  verifyLoading.value = true
  try {
    const res: any = await authApi.adminVerify(verifyForm.value.username, verifyForm.value.password)
    if (res.code === 0) {
      setVerified()
      verifyVisible.value = false
      verifyForm.value = { username: '', password: '' }
      ElMessage.success('核验通过')
    } else {
      ElMessage.error(res.message || '核验失败')
    }
  } catch (e: any) {
    ElMessage.error('核验失败: ' + (e?.message || ''))
  } finally {
    verifyLoading.value = false
  }
}

function goHome() {
  router.replace('/')
}
</script>

<style scoped lang="scss">
.admin-layout { min-height: 100vh; }

.aside {
  background: linear-gradient(180deg, #1f2422 0%, #161513 100%);
  color: #e8e2d5;
  border-right: 1px solid rgba(255,255,255,0.05);
}
.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 22px 24px;
  color: #e8e2d5;
  cursor: pointer;
  border-bottom: 1px solid rgba(255,255,255,0.06);
  transition: background var(--transition-fast);
  &:hover { background: rgba(255,255,255,0.03); }
}
.logo-text {
  font-size: 17px;
  font-weight: 600;
  letter-spacing: 2px;
}

.aside-menu {
  background: transparent !important;
  border-right: none !important;
  padding: 12px 10px;
}
:deep(.el-menu-item) {
  color: rgba(232, 226, 213, 0.6);
  border-radius: var(--radius-md);
  margin-bottom: 4px;
  height: 46px;
  line-height: 46px;
  transition: all var(--transition-fast);
  &:hover {
    background: rgba(255,255,255,0.04) !important;
    color: #e8e2d5 !important;
  }
  &.is-active {
    background: var(--color-primary) !important;
    color: #fff !important;
    box-shadow: 0 4px 12px rgba(44, 95, 93, 0.3);
  }
}
.back-item {
  margin-top: 16px !important;
  border-top: 1px solid rgba(255,255,255,0.06);
  padding-top: 16px !important;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--color-card-elevated);
  border-bottom: 1px solid var(--color-border-light);
  box-shadow: var(--shadow-xs);
  height: 60px;
  padding: 0 28px;
}
.header-left {
  display: flex;
  align-items: baseline;
  gap: 4px;
}
.welcome {
  font-size: 14px;
  color: var(--color-text-secondary);
}
.username {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-primary);
}

.main {
  background: var(--color-bg);
  padding: 28px;
}
</style>
