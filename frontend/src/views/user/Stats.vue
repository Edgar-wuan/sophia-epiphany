<template>
  <el-card>
    <h2>阅读统计</h2>
    <el-row :gutter="20" v-if="stats">
      <el-col :span="6">
        <el-statistic title="在读图书" :value="stats.total_books" />
      </el-col>
      <el-col :span="6">
        <el-statistic title="已读完" :value="stats.finished_books" />
      </el-col>
      <el-col :span="6">
        <el-statistic title="今日阅读" :value="stats.today_read_seconds" :formatter="(v:number)=>formatTime(v)" />
      </el-col>
      <el-col :span="6">
        <el-statistic title="累计阅读" :value="stats.total_read_seconds" :formatter="(v:number)=>formatTime(v)" />
      </el-col>
    </el-row>

    <el-divider>本周阅读时长</el-divider>
    <div class="week-bar">
      <div v-for="(s, i) in weekData" :key="i" class="bar">
        <div class="bar-fill" :style="{ height: barHeight(s) + 'px' }"></div>
        <div class="label">{{ weekLabels[i] }}</div>
      </div>
    </div>

    <el-divider>{{ year }} 年阅读热力图</el-divider>
    <div class="heatmap">
      <div v-for="(day, idx) in heatmapData" :key="idx" class="heatmap-cell"
        :style="{ background: heatColor(day.read_seconds) }"
        :title="`${day.date}: ${formatTime(day.read_seconds)}`">
      </div>
    </div>
  </el-card>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { readingApi } from '@/api/reading'

const stats = ref<any>(null)
const weekData = ref<number[]>([0,0,0,0,0,0,0])
const weekLabels = ['一','二','三','四','五','六','日']
const heatmapData = ref<{date:string; read_seconds:number}[]>([])
const year = new Date().getFullYear()

function formatTime(s: number) {
  if (s < 60) return `${s}s`
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} 分钟`
  return `${Math.floor(m/60)}h${m%60}m`
}

function barHeight(s: number) {
  const max = Math.max(...weekData.value, 1)
  return (s / max) * 120
}

function heatColor(s: number) {
  if (!s) return '#ebedf0'
  if (s < 600) return '#9be9a8'
  if (s < 1800) return '#40c463'
  if (s < 3600) return '#30a14e'
  return '#216e39'
}

async function load() {
  const [statsRes, heatRes]: any[] = await Promise.all([
    readingApi.stats(),
    readingApi.heatmap(year),
  ])
  if (statsRes.code === 0) stats.value = statsRes.data
  if (heatRes.code === 0) heatmapData.value = heatRes.data
}

onMounted(load)
</script>

<style scoped lang="scss">
.week-bar { display: flex; gap: 16px; align-items: flex-end; height: 180px; padding: 16px 0; }
.bar { flex: 1; display: flex; flex-direction: column; align-items: center; height: 100%; justify-content: flex-end; }
.bar-fill { width: 32px; background: var(--color-primary); border-radius: 4px 4px 0 0; transition: height 0.3s; }
.label { margin-top: 8px; font-size: 12px; color: #999; }
.heatmap { display: grid; grid-template-columns: repeat(53, 1fr); gap: 3px; }
.heatmap-cell { aspect-ratio: 1; border-radius: 2px; }
</style>
