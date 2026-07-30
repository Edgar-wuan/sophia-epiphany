import { createRouter, createWebHistory, RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/PublicLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('@/views/public/Bookshelf.vue') },
      { path: 'book/:id', name: 'book-detail', component: () => import('@/views/public/BookDetail.vue') },
      { path: 'login', name: 'login', component: () => import('@/views/public/Login.vue') },
      { path: 'register', name: 'register', component: () => import('@/views/public/Register.vue') },
    ],
  },
  {
    path: '/read/:id',
    name: 'reader',
    component: () => import('@/views/public/Reader.vue'),
    meta: { fullscreen: true },
  },
  {
    path: '/user',
    component: () => import('@/layouts/UserLayout.vue'),
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: '/user/profile' },
      { path: 'profile', name: 'user-profile', component: () => import('@/views/user/Profile.vue') },
      { path: 'stats', name: 'user-stats', component: () => import('@/views/user/Stats.vue') },
      { path: 'notes', name: 'user-notes', component: () => import('@/views/user/Notes.vue') },
      { path: 'recent', name: 'user-recent', component: () => import('@/views/user/Recent.vue') },
    ],
  },
  {
    path: '/admin',
    component: () => import('@/layouts/AdminLayout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      { path: '', redirect: '/admin/dashboard' },
      { path: 'dashboard', name: 'admin-dashboard', component: () => import('@/views/admin/Dashboard.vue') },
      { path: 'books', name: 'admin-books', component: () => import('@/views/admin/BookManage.vue') },
      { path: 'upload', name: 'admin-upload', component: () => import('@/views/admin/BookUpload.vue') },
      { path: 'comments', name: 'admin-comments', component: () => import('@/views/admin/CommentMod.vue') },
      { path: 'users', name: 'admin-users', component: () => import('@/views/admin/UserMgmt.vue') },
      { path: 'tags', name: 'admin-tags', component: () => import('@/views/admin/TagTree.vue') },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() { return { top: 0 } },
})

router.beforeEach((to, _from, next) => {
  const userStore = useUserStore()
  if (to.meta.requiresAuth && !userStore.isLoggedIn) {
    next({ name: 'login', query: { redirect: to.fullPath } })
  } else if (to.meta.requiresAdmin && !userStore.isAdmin) {
    next({ name: 'home' })
  } else {
    next()
  }
})

export default router
