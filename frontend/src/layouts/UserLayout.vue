<template>
  <el-container class="user-layout">
    <el-aside width="220px" class="aside">
      <div class="user-card">
        <el-avatar :size="64" :src="userStore.user?.avatar">{{ userStore.username.charAt(0) }}</el-avatar>
        <div class="name">{{ userStore.username }}</div>
        <div class="role">{{ userStore.isAdmin ? '管理员' : '读者' }}</div>
      </div>
      <el-menu :default-active="activeMenu" router>
        <el-menu-item index="/user/profile"><el-icon><User /></el-icon>个人资料</el-menu-item>
        <el-menu-item index="/user/recent"><el-icon><Clock /></el-icon>最近阅读</el-menu-item>
        <el-menu-item index="/user/stats"><el-icon><DataLine /></el-icon>阅读统计</el-menu-item>
        <el-menu-item index="/user/notes"><el-icon><Notebook /></el-icon>我的笔记</el-menu-item>
        <el-menu-item index="/" @click="$router.push('/')"><el-icon><Back /></el-icon>返回书架</el-menu-item>
      </el-menu>
    </el-aside>
    <el-main class="main">
      <router-view />
    </el-main>
  </el-container>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const userStore = useUserStore()
const activeMenu = computed(() => route.path)
</script>

<style scoped lang="scss">
.user-layout { min-height: 100vh; }
.aside {
  background: var(--color-card); padding: 16px 0;
  border-right: 1px solid rgba(0,0,0,0.05);
}
.user-card { text-align: center; padding: 24px 16px; border-bottom: 1px solid rgba(0,0,0,0.05); margin-bottom: 8px;
  .name { font-size: 16px; font-weight: 600; margin-top: 8px; }
  .role { font-size: 12px; color: #999; margin-top: 4px; }
}
.main { background: var(--color-bg); }
</style>
