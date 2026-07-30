#!/bin/bash
# 书架 BookShelf 生产部署脚本 - 低配服务器优化版
# 适用：1核1G 腾讯云轻量 / 入门配置
# 用法： bash start.sh

set -e

APP_NAME="bookshelf"
BACKEND_DIR="$(cd "$(dirname "$0")/backend" && pwd)"
FRONTEND_DIR="$(cd "$(dirname "$0")/frontend" && pwd)"
PYTHON=$(which python3 || which python)
PORT=${PORT:-8000}
WORKERS=${WORKERS:-1}    # 默认单进程，按机器配置调整

echo "===================================="
echo "  书架 BookShelf 启动脚本"
echo "===================================="

# 1. 检查 Python
if ! command -v $PYTHON &>/dev/null; then
    echo "[错误] 未找到 Python，请先安装 Python 3.9+"
    exit 1
fi
echo "[OK] Python: $($PYTHON --version)"

# 2. 安装后端依赖（首次运行或 requirements.txt 有变动时）
if [ ! -f "$BACKEND_DIR/.deps_installed" ]; then
    echo "[安装] 后端依赖（首次运行）..."
    cd "$BACKEND_DIR"
    $PYTHON -m pip install -r requirements.txt -q
    touch "$BACKEND_DIR/.deps_installed"
fi

# 3. 构建前端（dist 不存在时）
if [ ! -d "$FRONTEND_DIR/dist" ]; then
    echo "[构建] 前端资源..."
    cd "$FRONTEND_DIR"
    if ! command -v npm &>/dev/null; then
        echo "[错误] 未找到 npm，请先安装 Node.js 16+"
        exit 1
    fi
    npm install --silent
    npm run build
fi

# 4. 清理旧进程
OLD_PID=$(lsof -ti :$PORT 2>/dev/null || true)
if [ -n "$OLD_PID" ]; then
    echo "[停止] 端口 $PORT 上的旧进程 PID=$OLD_PID"
    kill $OLD_PID 2>/dev/null || true
    sleep 2
fi

# 5. 低内存模式下 uvloop 可节省少量 CPU，但偶尔与第三方库有兼容问题
#    如果你遇到奇怪报错，把 LOOP 改成 asyncio
LOOP="asyncio"
if $PYTHON -c "import uvloop" 2>/dev/null; then
    LOOP="uvloop"
fi

# 6. 启动后端
cd "$BACKEND_DIR"
echo "[启动] FastAPI 后端（端口 $PORT, workers=$WORKERS, loop=$LOOP）..."
PRODUCTION=1 nohup $PYTHON -m uvicorn app.main:app \
    --host 0.0.0.0 \
    --port $PORT \
    --workers $WORKERS \
    --loop $LOOP \
    --no-access-log \
    > /tmp/${APP_NAME}.log 2>&1 &

BACKEND_PID=$!
echo "  后端 PID=$BACKEND_PID"

# 7. 等待启动
for i in $(seq 1 15); do
    if curl -s http://localhost:$PORT/health > /dev/null 2>&1; then
        echo "[OK] 后端启动成功 ✓"
        break
    fi
    sleep 1
    echo "  等待中... ($i)"
done

if ! curl -s http://localhost:$PORT/health > /dev/null 2>&1; then
    echo "[错误] 后端启动失败，查看日志:"
    tail -30 /tmp/${APP_NAME}.log
    exit 1
fi

echo ""
echo "===================================="
echo "  ✓ 服务已启动"
echo "  后端 API：http://服务器IP:$PORT/"
echo "  文档（开发模式）：http://服务器IP:$PORT/api/docs"
echo "  健康检查：http://服务器IP:$PORT/health"
echo "  日志：tail -f /tmp/${APP_NAME}.log"
echo "  停止：bash stop.sh"
echo "===================================="

# 保存 PID
echo $BACKEND_PID > /tmp/${APP_NAME}.pid
