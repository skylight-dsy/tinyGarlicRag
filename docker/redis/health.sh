#!/bin/bash

set -e

# 使用 redis-cli ping 检查 Redis 服务状态
if redis-cli -a "usaveh!" ping | grep -q "PONG"; then
    echo "Redis is healthy - successfully pinged"
    exit 0
else
    echo "ERROR: Redis health check failed - unable to connect or ping" >&2
    exit 1
fi
