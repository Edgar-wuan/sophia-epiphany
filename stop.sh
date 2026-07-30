#!/bin/bash
# 停止服务脚本
PID_FILE="/tmp/bookshelf.pid"
if [ -f "$PID_FILE" ]; then
    PID=$(cat "$PID_FILE")
    if kill -0 "$PID" 2>/dev/null; then
        echo "停止后端 PID=$PID"
        kill "$PID"
        rm -f "$PID_FILE"
        echo "已停止"
    else
        echo "进程已不存在"
        rm -f "$PID_FILE"
    fi
else
    echo "无 PID 文件，尝试按端口停止"
    OLD_PID=$(lsof -ti :8000 2>/dev/null || true)
    if [ -n "$OLD_PID" ]; then
        kill "$OLD_PID"
        echo "已停止 $OLD_PID"
    else
        echo "无运行进程"
    fi
fi
