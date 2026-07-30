<template>
  <el-card>
    <h2>最近阅读</h2>
    <div v-loading="loading" class="grid">
      <div v-for="item in items" :key="item.book.id" class="card" @click="$router.push(`/read/${item.book.id}`)">
        <div class="cover">
          <img v-if="item.book.cover_path" :src="`/api/v1/books/${item.book.id}/cover`" />
          <div v-else class="ph"><el-icon><Reading /></el-icon></div>
        </div>
        <div class="info">
          <div class="title text-ellipsis">{{ item.book.title }}</div>
          <el-progress :percentage="Math.round(item.progress.percent * 100)" :stroke-width="6" />
        </div>
      </div>
      <el-empty v-if="!loading && items.length === 0" description="还没有阅读记录" />
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { readingApi } from '@/api/reading'

const items = ref<any[]>([])
const loading = ref(true)

async function load() {
  loading.value = true
  try {
    const res: any = await readingApi.recent()
    if (res.code === 0) items.value = res.data
  } finally { loading.value = false }
}
onMounted(load)
</script>

<style scoped lang="scss">
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; }
.card { background: var(--color-card); border-radius: 8px; overflow: hidden; box-shadow: var(--shadow-card); cursor: pointer; transition: transform 0.2s; &:hover { transform: translateY(-4px); } }
.cover { aspect-ratio: 3/4; img { width: 100%; height: 100%; object-fit: cover; } }
.ph { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #f5f7fa, #c3cfe2); color: #ccc; }
.info { padding: 12px; }
.title { font-weight: 600; margin-bottom: 8px; }
</style>
