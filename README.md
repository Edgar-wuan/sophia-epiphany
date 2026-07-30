# BookShelf · 自托管轻量书库

基于 FastAPI + Vue 3 的自托管图书管理系统，适合腾讯云 2 核 2G 轻量服务器。

## 功能特性

- 在线阅读 EPUB / PDF / TXT / MOBI
- 游客可浏览阅读，登录后同步进度
- 阅读进度、笔记、书签、阅读时长统计
- 评论系统 + 管理员审核
- 图形化后台：上传图书、用户封禁、评论管理
- 全文搜索、分类、标签
- OPDS 订阅源（兼容移动端阅读 App）

## 快速开始

### 方式一：Docker Compose 一键部署（推荐）

```bash
# 1. 复制环境变量配置
cp backend/.env.example backend/.env
# 编辑 .env，务必修改 SECRET_KEY 和 ADMIN_PASSWORD

# 2. 构建并启动
docker compose up -d --build

# 3. 访问
# 前台：http://localhost
# API 文档：http://localhost/api/docs
# 默认管理员：admin / admin123（请登录后立即修改）
```

### 方式二：本地开发

```bash
# 后端
cd backend
cp .env.example .env
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# 前端（另开终端）
cd frontend
npm install
npm run dev
# 访问 http://localhost:5173
```

## 目录结构

```
bookshelf/
├── backend/              # FastAPI 后端
│   ├── app/
│   │   ├── api/v1/       # 路由：auth/books/reading/comments/admin/opds
│   │   ├── core/         # 配置、安全、权限
│   │   ├── models/       # SQLAlchemy 模型
│   │   ├── schemas/      # Pydantic DTO
│   │   ├── services/     # 业务逻辑
│   │   ├── utils/        # 工具（解析、缩略图、净化）
│   │   ├── db/           # 数据库会话
│   │   └── main.py       # 入口
│   ├── storage/          # 图书文件（卷挂载）
│   └── data/             # SQLite 数据
├── frontend/             # Vue 3 + Vite
│   └── src/
│       ├── api/          # axios 封装
│       ├── components/   # 组件（含阅读器）
│       ├── layouts/      # 布局
│       ├── stores/       # Pinia 状态
│       ├── views/        # 页面
│       │   ├── public/   # 公开页面
│       │   ├── user/     # 用户中心
│       │   └── admin/    # 管理后台
│       └── router/       # 路由
├── nginx/                # Nginx 配置
└── docker-compose.yml
```

## 主要 API

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /api/v1/auth/register | 注册 |
| POST | /api/v1/auth/login | 登录 |
| GET | /api/v1/books | 图书列表（游客可访问） |
| GET | /api/v1/books/{id}/content | 图书文件流 |
| PUT | /api/v1/reading/{id}/progress | 同步进度 |
| POST | /api/v1/comments | 发表评论 |
| POST | /api/v1/admin/books | 上传图书（管理员） |
| POST | /api/v1/admin/users/{id}/ban | 封禁用户 |

完整文档启动后访问 `/api/docs`。

## 数据备份

```bash
# 每日备份
docker compose exec backend cp /app/data/bookshelf.db /app/data/bookshelf.db.bak
docker run --rm -v $(pwd)/backend:/data alpine tar czf - /data/storage /data/data > backup-$(date +%F).tar.gz
```

## 安全建议

1. 上线前修改 `.env` 中的 `SECRET_KEY`、`ADMIN_PASSWORD`
2. 配置 HTTPS（使用 Certbot 自动续期）
3. 修改 SQLite 文件权限
4. 定期备份 `data/` 和 `storage/` 目录

## 技术栈

- 后端：FastAPI + SQLAlchemy 2.0 + SQLite + Pydantic 2
- 前端：Vue 3 + Vite + TypeScript + Element Plus + Pinia
- 阅读器：epub.js + pdf.js + 自写 TXT 渲染
- 部署：Docker Compose + Nginx
