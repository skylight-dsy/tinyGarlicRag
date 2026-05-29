高层需求
- Podman（用于替代 docker，workflow 使用 podman run/podman build/podman network）
- Git（checkout 源码）
- Podman 能拉取 docker hub 镜像
- Node.js + pnpm（用于安装前端依赖、newman）
- newman (+ newman-reporter-htmlextra) 全局安装
- jq、curl（脚本/诊断）
- GitHub Actions Runner（self-hosted）并注册到目标仓库/组织，Runner 版本建议 >= 2.327.1（支持 actions 使用 Node.js 24）

端口与资源
- 需保留端口：3306 (MySQL)、6379 (Redis)、8048 (应用容器映射端口)，确保防火墙/SELinux 放通或在容器映射时更改端口。
- 推荐内存：>= 4GB；测试/CI 时启动 MySQL 容器会分配内存（workflow 给了 1g）。

1) 系统准备

```bash
sudo apt update && sudo apt upgrade -y
sudo apt install -y curl git jq build-essential
```

2) 安装 Podman

```bash
source /etc/os-release
echo "deb http://download.opensuse.org/repositories/devel:/kubic:/libcontainers:/stable/$ID_$VERSION_ID/ /" | sudo tee /etc/apt/sources.list.d/devel:kubic:libcontainers:stable.list
curl -L https://download.opensuse.org/repositories/devel:kubic:libcontainers:stable/$ID_$VERSION_ID/Release.key | sudo apt-key add -
sudo apt update
sudo apt install -y podman
sudo systemctl enable --now podman.socket || true
podman --version
```

3) MySQL 与 Redis（使用 podman-compose）

在仓库下创建 `docker/compose.yml`，内容示例：

```yaml
version: '3.8'
services:
  mysql:
    image: docker.io/library/mysql:8.0
    container_name: ci-mysql
    environment:
      MYSQL_ROOT_PASSWORD: root
      MYSQL_DATABASE: app_db
    ports:
      - '3306:3306'
    volumes:
      - ./data/mysql:/var/lib/mysql
  redis:
    image: docker.io/library/redis:8.2.2
    container_name: ci-redis
    ports:
      - '6379:6379'
```

启动/停止：

```bash
mkdir -p ./data/mysql
podman-compose -f docker/compose.yml up -d
podman ps -a

# 停止并移除
podman-compose -f docker/compose.yml down
```

查看日志/健康：

```bash
podman logs ci-mysql --tail 200
podman logs ci-redis --tail 200
podman inspect --format '{{json .State.Health}}' ci-mysql | jq || true
```

如果要改成系统服务可用 APT 安装：

```bash
sudo apt install -y mysql-server redis-server
sudo systemctl enable --now mysql redis
```

4) 安装 Node + pnpm

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v && npm -v

# 启用 corepack 并准备 pnpm
corepack enable
corepack prepare pnpm@latest --activate
pnpm -v
```

5) 全局安装 newman 与 htmlextra（建议在 runner 上预装, newman 和 newman-reporter-htmlextra 需属于同一个环境）

```bash
sudo npm install -g newman newman-reporter-htmlextra
newman -v
```

6) 在仓库目录安装项目依赖

```bash
git clone <repo-url> repo && cd repo
pnpm install --frozen-lockfile
```

7) 运行示例 Newman 用例并输出 HTML（验证）

```bash
# 创建输出目录
mkdir -p newman_results/html-reports

# 替换下面的 collection.json 和 env.json 为实际路径
newman run test/case/<path-to-collection>.json -e test/ci_env.json \
  --reporters cli,json,htmlextra \
  --reporter-json-export newman_results/newman-results-sample.json \
  --reporter-htmlextra-export newman_results/html-reports/sample.html

ls -la newman_results
```

8) 注册并启动 GitHub self-hosted runner

在 GitHub 仓库 -> Settings -> Actions -> Runners -> New runner，按页面给出的命令下载并运行注册脚本。示例（替换 token/URL）：

```bash
mkdir -p /opt/actions-runner && cd /opt/actions-runner
curl -O -L https://github.com/actions/runner/releases/download/v2.327.1/actions-runner-linux-x64-2.327.1.tar.gz
tar xzf actions-runner-linux-x64-2.327.1.tar.gz
# 在 GitHub 控制台复制 ./config.sh --url ... --token ... 命令并运行
./svc.sh install
./svc.sh start
```

9) 常见检查命令（出问题时依次执行）

```bash
podman ps -a
docker ps -a   # 如果用 docker
pnpm -v
newman -v
ls -la newman_results/html-reports
jq '. | if has("run") then .run.stats else keys end' newman_results/newman-results-sample.json
```

10) 运维：日志清理与容器/镜像清理

日志清理

```bash
# 进入备份/日志目录并删除指定模式的旧文件（慎用）
cd /opt/backup || exit
rm -rf 20251027-*   # 示例：删除名为 20251027-* 的备份文件

# 更安全：删除 30 天前的文件
find /opt/backup -type f -mtime +30 -exec rm -f {} +
```

容器清理

```bash
# 列出所有容器（包括已停止）
podman ps -a

# 停止并删除指定容器
podman stop <container-name-or-id>
podman rm <container-name-or-id>

# 一次性停止并删除所有已停止的容器
podman ps -a -q | xargs -r podman rm
```

镜像与临时数据清理

```bash
# 列出镜像
podman images ls

# 删除指定镜像
podman rmi <image-id-or-name>

# 清理未被使用的镜像、容器、构建缓存（交互式确认或加 -f 强制）
podman system prune -a

# 查看 container storage 路径（如果需要手动清理）
podman info --format '{{json .Store}}' | jq
```

运维建议

- 定期清理（如每周/每月）以释放磁盘空间。
- 在删除之前先用 `podman ps -a` / `podman images ls` 确认要删除的对象。
- 将关键备份保存在独立存储，不要仅依赖本机 `/opt/backup`。
