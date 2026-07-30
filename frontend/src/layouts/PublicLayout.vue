<template>
  <el-container class="public-layout">
    <el-header class="header">
      <div class="header-inner">
        <div class="logo" @click="$router.push('/')">
          <el-icon :size="26"><Reading /></el-icon>
          <span class="logo-text font-serif">书架</span>
        </div>
        <el-input
          v-model="keyword"
          class="search"
          placeholder="搜索书名、作者..."
          clearable
          @keyup.enter="doSearch"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <div class="actions">
          <template v-if="userStore.isLoggedIn">
            <el-dropdown @command="handleCommand">
              <span class="user-info">
                <el-avatar :size="34" :src="userStore.user?.avatar">{{ userStore.username.charAt(0) }}</el-avatar>
                <span class="username">{{ userStore.username }}</span>
                <el-icon class="arrow"><ArrowDown /></el-icon>
              </span>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="profile">
                    <el-icon><User /></el-icon>个人中心
                  </el-dropdown-item>
                  <el-dropdown-item command="recent">
                    <el-icon><Clock /></el-icon>最近阅读
                  </el-dropdown-item>
                  <el-dropdown-item v-if="userStore.isAdmin" command="admin" divided>
                    <el-icon><Setting /></el-icon>管理后台
                  </el-dropdown-item>
                  <el-dropdown-item command="logout" divided>
                    <el-icon><SwitchButton /></el-icon>退出登录
                  </el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </template>
          <template v-else>
            <el-button text @click="$router.push('/login')">登录</el-button>
            <el-button type="primary" round @click="$router.push('/register')">注册</el-button>
          </template>
        </div>
      </div>
    </el-header>
    <el-main class="main">
      <router-view v-slot="{ Component }">
        <transition name="page" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </el-main>
    <el-footer class="footer">
      <div class="footer-inner">
        <span class="font-serif">书架 BookShelf</span>
        <span class="footer-dot">·</span>
        <span>自托管轻量书库</span>
      </div>
    </el-footer>
  </el-container>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { ElMessageBox } from 'element-plus'
import {
  Reading, Search, ArrowDown, User, Clock, Setting, SwitchButton,
} from '@element-plus/icons-vue'

const router = useRouter()
const userStore = useUserStore()
const keyword = ref('')

function doSearch() {
  router.push({ name: 'home', query: { q: keyword.value } })
}

function handleCommand(cmd: string) {
  switch (cmd) {
    case 'profile': router.push('/user/profile'); break
    case 'recent': router.push('/user/recent'); break
    case 'admin': router.push('/admin/dashboard'); break
    case 'logout':
      ElMessageBox.confirm('确定要退出登录吗？', '提示', { type: 'warning' })
        .then(() => { userStore.logout(); router.push('/') })
        .catch(() => {})
      break
  }
}
</script>

<style scoped lang="scss">
.public-layout { min-height: 100vh; }

.header {
  padding: 0;
  height: 64px;
  background: var(--color-card-elevated);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-border-light);
  box-shadow: var(--shadow-xs);
  position: sticky;
  top: 0;
  z-index: 100;
}
.header-inner {
  max-width: 1400px;
  height: 100%;
  margin: 0 auto;
  padding: 0 32px;
  display: flex;
  align-items: center;
  gap: 24px;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  color: var(--color-primary);
  transition: color var(--transition-fast);
  &:hover { color: var(--color-primary-light); }
}
.logo-text {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 3px;
}

.search {
  max-width: 420px;
  flex: 1;
  max-width: 480px;
}

.actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: 12px;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 4px 10px 4px 4px;
  border-radius: 24px;
  transition: background var(--transition-fast);
  &:hover { background: var(--color-primary-soft); }
}
.username {
  font-size: 14px;
  color: var(--color-text);
}
.arrow {
  font-size: 12px;
  color: var(--color-text-tertiary);
}

.main {
  padding: 32px;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
}

.footer {
  border-top: 1px solid var(--color-border-light);
  background: var(--color-card);
  height: 56px;
  display: flex;
  align-items: center;
}
.footer-inner {
  margin: 0 auto;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--color-text-tertiary);
  .footer-dot { opacity: 0.5; }
  .font-serif { font-size: 13px; color: var(--color-text-secondary); }
}
</style>
