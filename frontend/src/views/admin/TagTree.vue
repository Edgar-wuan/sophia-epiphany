<template>
  <div class="tag-tree-page" v-loading="loading">
    <div class="page-header">
      <div>
        <h2 class="title font-serif">标签层级管理</h2>
        <p class="desc">配置标签的层级关系（JSON 树结构）。读者在首页可按 一级 → 二级 → … 级联筛选书籍，选中父标签时会自动包含其所有子标签。</p>
      </div>
      <div class="header-actions">
        <el-button :icon="Refresh" @click="load">刷新</el-button>
        <el-button type="primary" :icon="Check" :loading="saving" @click="save">保存配置</el-button>
      </div>
    </div>

    <el-row :gutter="20">
      <!-- 图形化编辑区 -->
      <el-col :span="14">
        <el-card shadow="never" class="editor-card">
          <template #header>
            <div class="card-header">
              <span class="card-title">标签树</span>
              <el-button type="primary" size="small" :icon="Plus" @click="addRoot">添加一级标签</el-button>
            </div>
          </template>
          <el-empty v-if="!treeData.length" description="暂无标签，点击右上角添加一级标签" />
          <el-tree
            v-else
            ref="treeRef"
            :data="treeData"
            node-key="_id"
            default-expand-all
            :expand-on-click-node="false"
            class="tag-tree"
          >
            <template #default="{ data }">
              <div class="tree-node">
                <span class="node-label">
                  <el-icon class="node-icon"><PriceTag /></el-icon>
                  {{ data.label }}
                </span>
                <span class="node-actions">
                  <el-button text size="small" :icon="Plus" @click.stop="addChild(data)">子级</el-button>
                  <el-button text size="small" :icon="Edit" @click.stop="editNode(data)">编辑</el-button>
                  <el-button text size="small" type="danger" :icon="Delete" @click.stop="removeNode(data)">删除</el-button>
                </span>
              </div>
            </template>
          </el-tree>
        </el-card>
      </el-col>

      <!-- JSON 预览/编辑区 -->
      <el-col :span="10">
        <el-card shadow="never" class="editor-card">
          <template #header>
            <div class="card-header">
              <span class="card-title">JSON 结构</span>
              <div>
                <el-button size="small" :icon="DocumentCopy" @click="copyJson">复制</el-button>
                <el-button size="small" type="success" :icon="RefreshLeft" @click="applyJson">应用 JSON</el-button>
              </div>
            </div>
          </template>
          <el-input
            v-model="jsonText"
            type="textarea"
            :rows="22"
            placeholder='[{"label":"文学","value":"文学","children":[]}]'
            class="json-input"
          />
          <div class="json-tip">可直接编辑 JSON 后点击「应用 JSON」同步到左侧树；图形化编辑会实时同步到此文本框。</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 添加/编辑标签弹窗 -->
    <el-dialog v-model="dialogVisible" :title="editingNode ? '编辑标签' : '添加标签'" width="420px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="父级标签">
          <el-input :value="parentLabel || '（一级标签）'" disabled />
        </el-form-item>
        <el-form-item label="标签名称" required>
          <el-input v-model="form.label" placeholder="如：文学 / 中国文学" maxlength="32" show-word-limit />
        </el-form-item>
        <el-form-item label="标签值">
          <el-input v-model="form.value" placeholder="留空则与名称相同，用于匹配书籍标签" maxlength="32" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmDialog">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted, nextTick } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Plus, Edit, Delete, Check, Refresh, RefreshLeft, DocumentCopy, PriceTag,
} from '@element-plus/icons-vue'
import { adminApi } from '@/api/admin'

interface TagNode {
  label: string
  value: string
  children?: TagNode[]
  _id: string
}

const loading = ref(false)
const saving = ref(false)
const treeRef = ref<any>(null)
const treeData = ref<TagNode[]>([])
const jsonText = ref('[]')

const dialogVisible = ref(false)
const editingNode = ref<TagNode | null>(null)
const parentLabel = ref('')
const form = reactive({ label: '', value: '' })

let idCounter = 0
function genId(): string {
  idCounter += 1
  return `node_${Date.now()}_${idCounter}`
}

// 给后端数据补 _id（el-tree node-key 需要）
function decorate(nodes: any[]): TagNode[] {
  return (nodes || []).map(n => ({
    label: n.label || n.value || '',
    value: n.value || n.label || '',
    children: n.children && n.children.length ? decorate(n.children) : undefined,
    _id: genId(),
  }))
}

// 去除 _id，生成纯净 JSON
function strip(nodes: TagNode[]): any[] {
  return nodes.map(n => {
    const out: any = { label: n.label, value: n.value || n.label }
    if (n.children && n.children.length) out.children = strip(n.children)
    return out
  })
}

function syncJson() {
  jsonText.value = JSON.stringify(strip(treeData.value), null, 2)
}

watch(treeData, syncJson, { deep: true })

async function load() {
  loading.value = true
  try {
    const res: any = await adminApi.getTagHierarchy()
    if (res.code === 0) {
      treeData.value = decorate(res.data || [])
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '加载失败')
  } finally {
    loading.value = false
  }
}

async function save() {
  saving.value = true
  try {
    const payload = strip(treeData.value)
    // 校验：同级 value 不能重复
    const checkDup = (nodes: any[]): boolean => {
      const seen = new Set<string>()
      for (const n of nodes) {
        const v = n.value || n.label
        if (seen.has(v)) return false
        seen.add(v)
        if (n.children && n.children.length && !checkDup(n.children)) return false
      }
      return true
    }
    if (!checkDup(payload)) {
      ElMessage.warning('存在同级重复的标签值，请检查后再保存')
      saving.value = false
      return
    }
    const res: any = await adminApi.updateTagHierarchy(payload)
    if (res.code === 0) {
      ElMessage.success('标签层级已保存')
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (e: any) {
    ElMessage.error(e?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

function addRoot() {
  editingNode.value = null
  parentLabel.value = ''
  form.label = ''
  form.value = ''
  dialogVisible.value = true
}

function addChild(parent: TagNode) {
  editingNode.value = null
  parentLabel.value = parent.label
  ;(form as any)._parent = parent
  form.label = ''
  form.value = ''
  dialogVisible.value = true
}

function editNode(node: TagNode) {
  editingNode.value = node
  parentLabel.value = findParentLabel(treeData.value, node) || ''
  ;(form as any)._parent = null
  form.label = node.label
  form.value = node.value
  dialogVisible.value = true
}

function findParentLabel(nodes: TagNode[], target: TagNode): string | null {
  for (const n of nodes) {
    if ((n.children || []).includes(target)) return n.label
    if (n.children) {
      const r = findParentLabel(n.children, target)
      if (r) return r
    }
  }
  return null
}

async function removeNode(node: TagNode) {
  const childCount = countNodes(node)
  const tip = childCount > 1 ? `该标签包含 ${childCount - 1} 个子标签，将一并删除。` : ''
  await ElMessageBox.confirm(`确定删除标签「${node.label}」？${tip}`, '提示', { type: 'warning' })
  removeFromTree(treeData.value, node)
}

function countNodes(node: TagNode): number {
  let c = 1
  ;(node.children || []).forEach(ch => { c += countNodes(ch) })
  return c
}

function removeFromTree(nodes: TagNode[], target: TagNode): boolean {
  const idx = nodes.indexOf(target)
  if (idx >= 0) {
    nodes.splice(idx, 1)
    return true
  }
  for (const n of nodes) {
    if (n.children && removeFromTree(n.children, target)) return true
  }
  return false
}

function confirmDialog() {
  const label = form.label.trim()
  if (!label) {
    ElMessage.warning('标签名称不能为空')
    return
  }
  const value = form.value.trim() || label
  const parent: TagNode | null = (form as any)._parent || null

  if (editingNode.value) {
    // 编辑：同级（排除自身）不能重复
    const siblings = findSiblings(treeData.value, editingNode.value)
    if (siblings.some(s => s !== editingNode.value && (s.value || s.label) === value)) {
      ElMessage.warning('同级已存在相同标签值')
      return
    }
    editingNode.value.label = label
    editingNode.value.value = value
  } else {
    // 新增：同级不能重复
    const siblings = parent ? (parent.children || []) : treeData.value
    if (siblings.some(s => (s.value || s.label) === value)) {
      ElMessage.warning('同级已存在相同标签值')
      return
    }
    const newNode: TagNode = { label, value, _id: genId() }
    if (parent) {
      if (!parent.children) parent.children = []
      parent.children.push(newNode)
      // 展开父节点
      nextTick(() => treeRef.value?.setCheckedKeys?.(treeRef.value?.getCheckedKeys?.() || []))
    } else {
      treeData.value.push(newNode)
    }
  }
  dialogVisible.value = false
}

function findSiblings(nodes: TagNode[], target: TagNode): TagNode[] {
  if (nodes.includes(target)) return nodes
  for (const n of nodes) {
    if (n.children) {
      const r = findSiblings(n.children, target)
      if (r) return r
    }
  }
  return []
}

function applyJson() {
  try {
    const parsed = JSON.parse(jsonText.value)
    if (!Array.isArray(parsed)) {
      ElMessage.warning('JSON 必须是数组')
      return
    }
    treeData.value = decorate(parsed)
    ElMessage.success('已应用到标签树')
  } catch (e: any) {
    ElMessage.error('JSON 格式错误：' + (e?.message || ''))
  }
}

async function copyJson() {
  try {
    await navigator.clipboard.writeText(jsonText.value)
    ElMessage.success('已复制 JSON')
  } catch {
    ElMessage.warning('复制失败，请手动选择文本复制')
  }
}

onMounted(load)
</script>

<style scoped lang="scss">
.tag-tree-page { max-width: 1200px; margin: 0 auto; }

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 20px;
}
.title { font-size: 22px; font-weight: 600; margin: 0 0 6px; color: var(--color-text); }
.desc { font-size: 13px; color: var(--color-text-secondary); margin: 0; line-height: 1.6; max-width: 640px; }
.header-actions { display: flex; gap: 10px; flex-shrink: 0; }

.editor-card { border-radius: var(--radius-lg); }
.card-header { display: flex; justify-content: space-between; align-items: center; }
.card-title { font-weight: 600; color: var(--color-text); }

.tag-tree {
  :deep(.el-tree-node__content) { height: 38px; }
}
.tree-node {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding-right: 8px;
}
.node-label {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: var(--color-text);
}
.node-icon { color: var(--color-primary); font-size: 13px; }
.node-actions { display: none; }
:deep(.el-tree-node__content:hover) .node-actions { display: inline-flex; }

.json-input {
  :deep(.el-textarea__inner) {
    font-family: 'SF Mono', Consolas, Monaco, monospace;
    font-size: 12px;
    line-height: 1.6;
  }
}
.json-tip {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-top: 8px;
  line-height: 1.5;
}
</style>
