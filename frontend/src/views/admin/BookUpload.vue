<template>
  <div class="upload-page">
    <div class="page-header">
      <h2 class="page-title font-serif">上传图书</h2>
      <el-button text @click="$router.push('/admin/books')">
        <el-icon><Back /></el-icon>
        <span style="margin-left:4px">返回列表</span>
      </el-button>
    </div>

    <el-card shadow="never" class="upload-card">
      <el-upload
        drag
        multiple
        :auto-upload="false"
        :on-change="onFileChange"
        :on-remove="onFileRemove"
        :file-list="fileList"
        accept=".epub,.pdf,.txt,.mobi"
        class="uploader"
      >
        <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
        <div class="el-upload__text">拖拽文件到此处，或<em>点击选择</em></div>
        <template #tip>
          <div class="el-upload__tip">支持 EPUB / PDF / TXT / MOBI，单文件最大 100MB</div>
        </template>
      </el-upload>
    </el-card>

    <el-card shadow="never" class="meta-card">
      <div class="card-title font-serif">图书元信息</div>
      <div class="card-subtitle">可选，留空将自动从文件解析</div>
      <el-form :model="meta" label-width="100px" inline class="meta-form">
        <el-form-item label="书名"><el-input v-model="meta.title" /></el-form-item>
        <el-form-item label="作者"><el-input v-model="meta.author" /></el-form-item>
        <el-form-item label="出版社"><el-input v-model="meta.publisher" /></el-form-item>
        <el-form-item label="出版年"><el-input v-model.number="meta.publish_year" /></el-form-item>
        <el-form-item label="标签">
          <el-input v-model="meta.tags" placeholder="多个用逗号分隔" />
        </el-form-item>
        <el-form-item label="简介" class="full-row">
          <el-input v-model="meta.description" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
    </el-card>

    <div class="upload-actions">
      <el-button type="primary" size="large" round :loading="uploading" :disabled="fileList.length === 0" @click="uploadAll">
        <el-icon><Upload /></el-icon>
        <span style="margin-left:6px">开始上传 ({{ fileList.length }} 个文件)</span>
      </el-button>
    </div>

    <el-card v-if="results.length > 0" shadow="never" class="result-card">
      <div class="card-title font-serif">上传结果</div>
      <el-table :data="results" stripe>
        <el-table-column prop="filename" label="文件" />
        <el-table-column prop="status" label="状态" width="120">
          <template #default="{ row }">
            <el-tag :type="row.status === 'created' ? 'success' : row.status === 'duplicate' ? 'warning' : 'danger'" round>
              {{ statusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="识别书名" />
        <el-table-column prop="message" label="说明" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import type { UploadFile } from 'element-plus'
import { UploadFilled, Upload, Back } from '@element-plus/icons-vue'
import { adminApi } from '@/api/admin'

const fileList = ref<UploadFile[]>([])
const uploading = ref(false)
const results = ref<any[]>([])
const meta = reactive({
  title: '', author: '', publisher: '', publish_year: undefined as number | undefined,
  description: '', tags: '',
})

function onFileChange(file: UploadFile) {
  fileList.value.push(file)
}
function onFileRemove(file: UploadFile, files: UploadFile[]) {
  fileList.value = files
}

async function uploadAll() {
  uploading.value = true
  for (const f of fileList.value) {
    const form = new FormData()
    form.append('file', f.raw as File)
    if (meta.title) form.append('title', meta.title)
    if (meta.author) form.append('author', meta.author)
    if (meta.publisher) form.append('publisher', meta.publisher)
    if (meta.publish_year) form.append('publish_year', String(meta.publish_year))
    if (meta.description) form.append('description', meta.description)
    if (meta.tags) form.append('tags', meta.tags)
    try {
      const res: any = await adminApi.uploadBook(form)
      if (res.code === 0) {
        results.value.push({
          filename: f.name,
          status: res.data.status,
          title: res.data.book?.title,
          message: res.data.status === 'duplicate' ? '已存在相同文件，跳过' : '上传成功',
        })
      } else {
        results.value.push({ filename: f.name, status: 'error', title: '', message: res.message })
      }
    } catch (e: any) {
      results.value.push({ filename: f.name, status: 'error', title: '', message: e.message })
    }
  }
  uploading.value = false
  fileList.value = []
  ElMessage.success('上传完成')
}

function statusText(s: string) {
  return { created: '已上传', duplicate: '重复', error: '失败' }[s] || s
}
</script>

<style scoped lang="scss">
.upload-page {
  max-width: 1000px;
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

.upload-card {
  margin-bottom: 20px;
  border-radius: var(--radius-lg);
}
.uploader {
  :deep(.el-upload-dragger) {
    border-radius: var(--radius-lg);
    border: 2px dashed var(--color-border-strong);
    background: var(--color-bg-soft);
    transition: border-color var(--transition-fast);
    &:hover { border-color: var(--color-primary); }
  }
}

.meta-card {
  margin-bottom: 20px;
  border-radius: var(--radius-lg);
}
.card-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 4px;
}
.card-subtitle {
  font-size: 13px;
  color: var(--color-text-tertiary);
  margin-bottom: 16px;
}

.meta-form {
  .full-row { width: 100%; }
}

.upload-actions {
  text-align: center;
  padding: 8px 0 28px;
}

.result-card {
  border-radius: var(--radius-lg);
}
</style>
