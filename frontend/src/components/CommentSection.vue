<template>
  <div class="comment-section">
    <div class="comment-input">
      <el-avatar :size="32">{{ userStore.username.charAt(0) }}</el-avatar>
      <el-input
        v-model="content"
        type="textarea"
        :rows="2"
        placeholder="发表书评..."
        :disabled="!userStore.isLoggedIn"
      />
      <el-button type="primary" :disabled="!content || !userStore.isLoggedIn" @click="submit">
        发表
      </el-button>
    </div>
    <el-alert v-if="!userStore.isLoggedIn" type="info" :closable="false" class="login-tip">
      <router-link to="/login">登录</router-link> 后可发表评论，游客可以浏览所有评论。
    </el-alert>

    <div class="list">
      <div v-for="c in comments" :key="c.id" class="comment">
        <el-avatar :size="36" :src="c.user_avatar">{{ (c.username || '游客').charAt(0) }}</el-avatar>
        <div class="body">
          <div class="meta">
            <span class="name">{{ c.username || '游客' }}</span>
            <span class="time">{{ c.created_at }}</span>
            <el-tag v-if="c.is_pinned" size="small" type="warning">置顶</el-tag>
          </div>
          <div class="content">{{ c.content }}</div>
          <div class="actions">
            <el-button text size="small" @click="like(c)">
              <el-icon><Pointer /></el-icon>{{ c.likes }}
            </el-button>
            <el-button v-if="c.user_id === userStore.user?.id" text size="small" @click="del(c)">
              删除
            </el-button>
          </div>
        </div>
      </div>
      <el-empty v-if="comments.length === 0" description="还没有评论，来抢沙发吧" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { commentApi, type Comment } from '@/api/comment'
import { useUserStore } from '@/stores/user'

const props = defineProps<{ bookId: number }>()
const userStore = useUserStore()

const content = ref('')
const comments = ref<Comment[]>([])

async function load() {
  const res: any = await commentApi.list(props.bookId, { page: 1, page_size: 50 })
  if (res.code === 0) comments.value = res.data
}

async function submit() {
  const res: any = await commentApi.create({ book_id: props.bookId, content: content.value })
  if (res.code === 0) {
    content.value = ''
    ElMessage.success(res.message || '评论已发表')
    load()
  } else {
    ElMessage.error(res.message || '发表失败')
  }
}

async function like(c: Comment) {
  if (!userStore.isLoggedIn) return ElMessage.warning('请先登录')
  if (c.liked) return ElMessage.info('您已点赞过这条评论')
  const res: any = await commentApi.like(c.id)
  if (res.code === 0) {
    c.likes = res.data.likes
    c.liked = true
  }
}

async function del(c: Comment) {
  await ElMessageBox.confirm('确定删除这条评论？', '提示', { type: 'warning' })
  await commentApi.delete(c.id)
  ElMessage.success('已删除')
  load()
}

onMounted(load)
</script>

<style scoped lang="scss">
.comment-section {
  padding: 8px 0;
}
.comment-input {
  display: flex;
  gap: 12px;
  align-items: flex-start;
  margin-bottom: 20px;
  padding: 20px;
  background: var(--color-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border-light);
  .el-input { flex: 1; }
}
.login-tip {
  margin-bottom: 20px;
  border-radius: var(--radius-md);
}
.list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.comment {
  display: flex;
  gap: 12px;
  padding: 18px;
  background: var(--color-card);
  border-radius: var(--radius-lg);
  border: 1px solid var(--color-border-light);
  transition: box-shadow var(--transition-fast);
  &:hover { box-shadow: var(--shadow-sm); }
}
.body { flex: 1; min-width: 0; }
.meta {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  margin-bottom: 6px;
}
.name {
  font-weight: 600;
  color: var(--color-text);
  font-family: var(--font-serif);
}
.time {
  color: var(--color-text-tertiary);
  font-size: 12px;
}
.content {
  margin: 6px 0 10px;
  line-height: 1.8;
  color: var(--color-text-secondary);
}
.actions {
  display: flex;
  gap: 4px;
}
</style>
