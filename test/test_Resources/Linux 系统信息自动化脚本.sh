#!/bin/bash

echo "========================="
echo "      Shell 脚本开始运行"
echo "========================="

# 输出当前系统时间
echo "当前系统时间：$(date)"

# 输出当前用户
echo "当前登录用户：$USER"

# 输出当前所在目录
echo "当前工作目录：$(pwd)"

# 定义变量
name="用户信息脚本"
version="1.0.0"
echo "脚本名称：$name"
echo "脚本版本：$version"

# 循环输出用户列表
echo -e "\n用户清单："
user_arr=("张三" "李四" "王五" "赵六" "钱七")
for user in ${user_arr[@]}
do
    echo "用户：$user"
done

echo -e "\n========================="
echo "        脚本执行完毕"
echo "========================="