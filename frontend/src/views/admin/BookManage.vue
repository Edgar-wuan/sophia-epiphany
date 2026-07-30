<template>
  <div class="book-manage-page">
  <div class="page-header">
    <h2 class="page-title font-serif">图书管理</h2>
      <div>
        <el-input v-model="q" placeholder="搜索..." style="width: 200px; margin-right: 8px" @keyup.enter="load" />
        <el-button type="primary" round @click="$router.push('/admin/upload')">上传新书</el-button>
      </div>
    </div>
  <el-card shadow="never" class="manage-card">
    <el-table :data="books" stripe v-loading="loading">
      <el-table-column label="封面" width="80">
        <template #default="{ row }">
          <img
            v-if="row.cover_path"
            :src="`/api/v1/books/${row.id}/cover?t=${Date.now()}`"
            style="width:50px;height:66px;object-fit:cover;border-radius:4px;border:1px solid #eee"
          />
          <div v-else class="no-cover">无封面</div>
        </template>
      </el-table-column>
      <el-table-column prop="title" label="书名" min-width="200" />
      <el-table-column prop="author" label="作者" width="140" />
      <el-table-column prop="format" label="格式" width="80">
        <template #default="{ row }"><el-tag size="small">{{ row.format.toUpperCase() }}</el-tag></template>
      </el-table-column>
      <el-table-column prop="view_count" label="阅读" width="80" sortable />
      <el-table-column prop="created_at" label="上传时间" width="160">
        <template #default="{ row }">{{ row.created_at?.slice(0, 16).replace('T', ' ') }}</template>
      </el-table-column>
      <el-table-column label="操作" width="320" fixed="right">
        <template #default="{ row }">
          <el-button text size="small" @click="$router.push(`/read/${row.id}`)">阅读</el-button>
          <el-button text size="small" @click="uploadCover(row)">换封面</el-button>
          <el-button text size="small" @click="editBook(row)">编辑信息</el-button>
          <el-button text size="small" type="danger" @click="del(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>
    <el-pagination
      v-model:current-page="page"
      :page-size="20" :total="total"
      layout="prev, pager, next"
      @current-change="load"
      style="margin-top: 16px; justify-content: center; display: flex;"
    />

    <input ref="fileInputRef" type="file" accept="image/*" style="display:none" @change="onCoverChange" />
  </el-card>

  <!-- 编辑图书信息对话框 -->
  <el-dialog v-model="editDialogVisible" title="编辑图书信息" width="500px" :close-on-click-modal="false">
    <el-form :model="editForm" label-width="100px">
      <el-form-item label="书名"><el-input v-model="editForm.title" /></el-form-item>
      <el-form-item label="作者"><el-input v-model="editForm.author" /></el-form-item>
      <el-form-item label="出版社"><el-input v-model="editForm.publisher" /></el-form-item>
      <el-form-item label="出版年份"><el-input v-model.number="editForm.publish_year" /></el-form-item>
      <el-form-item label="语言"><el-input v-model="editForm.language" placeholder="zh" /></el-form-item>
      <el-form-item label="分类">
        <el-select v-model="editForm.category_id" placeholder="请选择" clearable>
          <el-option v-for="c in categories" :key="c.id" :label="c.name" :value="c.id" />
        </el-select>
      </el-form-item>
      <el-form-item label="标签">
        <el-select v-model="editForm.tags" multiple filterable allow-create>
          <el-option v-for="t in allTags" :key="t" :label="t" :value="t" />
        </el-select>
      </el-form-item>
      <el-form-item label="简介" class="full-row">
        <el-input v-model="editForm.description" type="textarea" :rows="3" />
      </el-form-item>
      <el-form-item label="状态">
        <el-switch v-model="editForm.is_public" active-text="公开" inactive-text="私有" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="editDialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="editSaving" @click="saveEdit">保存</el-button>
    </template>
  </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { adminApi } from '@/api/admin'
import { bookApi } from '@/api/book'

const books = ref<any[]>([])
const total = ref(0)
const page = ref(1)
const q = ref('')
const loading = ref(false)
const fileInputRef = ref<HTMLInputElement>()
const currentEditBookId = ref<number | null>(null)

// 编辑对话框相关
const editDialogVisible = ref(false)
const editSaving = ref(false)
const editForm = ref({
  id: 0,
  title: '',
  author: '',
  publisher: '',
  publish_year: undefined as number | undefined,
  language: 'zh',
  category_id: undefined as number | undefined,
  tags: [] as string[],
  description: '',
  is_public: true,
})
const categories = ref<any[]>([])
const allTags = ref<string[]>([])

async function load() {
  loading.value = true
  try {
    const res: any = await adminApi.listBooks({ page: page.value, page_size: 20, q: q.value })
    if (res.code === 0) { books.value = res.data; total.value = res.total }
  } finally { loading.value = false }
}

async function loadCategoriesAndTags() {
  try {
    const [catRes, bookRes]: any[] = await Promise.all([
      bookApi.categories(),
      adminApi.listBooks({ page: 1, page_size: 100 }),
    ])
    if (catRes.code === 0) categories.value = catRes.data
    // 收集所有标签
    if (bookRes.code === 0) {
      const tagSet = new Set<string>()
      bookRes.data.forEach((b: any) => {
        if (b.tags) b.tags.forEach((t: string) => tagSet.add(t))
      })
      allTags.value = Array.from(tagSet)
    }
  } catch (e) {
    console.error('加载分类和标签失败', e)
  }
}

function editBook(row: any) {
  editForm.value = {
    id: row.id,
    title: row.title || '',
    author: row.author || '',
    publisher: row.publisher || '',
    publish_year: row.publish_year,
    language: row.language || 'zh',
    category_id: row.category_id,
    tags: row.tags || [],
    description: row.description || '',
    is_public: row.is_public !== false,
  }
  editDialogVisible.value = true
}

async function saveEdit() {
  if (!editForm.value.id) return
  editSaving.value = true
  try {
    const payload: any = {
      title: editForm.value.title,
      author: editForm.value.author || null,
      publisher: editForm.value.publisher || null,
      publish_year: editForm.value.publish_year || null,
      language: editForm.value.language || 'zh',
      category_id: editForm.value.category_id || null,
      tags: editForm.value.tags,
      description: editForm.value.description || null,
      is_public: editForm.value.is_public,
    }
    const res: any = await adminApi.updateBook(editForm.value.id, payload)
    if (res.code === 0) {
      ElMessage.success('保存成功')
      editDialogVisible.value = false
      load()
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (e: any) {
    ElMessage.error('保存失败: ' + (e?.message || ''))
  } finally {
    editSaving.value = false
  }
}

async function del(row: any) {
  await ElMessageBox.confirm(`确定删除《${row.title}》？此操作不可恢复。`, '危险操作', { type: 'warning' })
  const res: any = await adminApi.deleteBook(row.id)
  if (res.code === 0) {
    ElMessage.success('已删除')
    load()
  }
}

function uploadCover(row: any) {
  currentEditBookId.value = row.id
  fileInputRef.value?.click()
}

async function onCoverChange(e: Event) {
  const target = e.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file || !currentEditBookId.value) return
  try {
    const res: any = await adminApi.uploadCover(currentEditBookId.value, file)
    if (res.code === 0) {
      ElMessage.success('封面已更新')
      load()
    } else {
      ElMessage.error(res.message || '上传失败')
    }
  } catch (e: any) {
    ElMessage.error('上传失败: ' + (e?.message || ''))
  } finally {
    target.value = ''
    currentEditBookId.value = null
  }
}

onMounted(async () => {
  load()
  await loadCategoriesAndTags()
})
</script>

<style scoped lang="scss">
.book-manage-page {
  max-width: 1200px;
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
.manage-card {
  border-radius: var(--radius-lg);
}
.no-cover {
  width: 50px; height: 66px;
  display: flex; align-items: center; justify-content: center;
  font-size: 10px;
  color: var(--color-text-tertiary);
  background: var(--color-bg-soft);
  border-radius: var(--radius-sm);
}
</style>
