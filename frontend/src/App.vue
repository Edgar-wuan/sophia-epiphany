<template>
  <el-config-provider :locale="zhCn">
    <router-view />
  </el-config-provider>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import zhCn from 'element-plus/es/locale/lang/zh-cn'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
// 启动时检查本地登录态
onMounted(() => {
  userStore.tryAutoLogin()
})
</script>
