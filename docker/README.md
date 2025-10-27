# 容器环境使用说明

## 项目结构

使用容器部署测试环境，需要以下工具：

- Podman 4.2 以上
- [Docker Compose](https://docs.docker.com/compose/install/standalone/) v2.30.3 以上
```bash
# 对于 RHEL/CentOS
sudo dnf install -y podman
sudo yum install -y python3-pip  
pip3 install podman-compose
# 为 runner 用户安装 podman-compose
sudo -u runner bash -c "python3 -m pip install --user podman-compose"
# 确保 PATH 包含用户 bin 目录
sudo -u runner bash -c "echo 'export PATH=\$HOME/.local/bin:\$PATH' >> ~/.bashrc && source ~/.bashrc"
```

容器搭建模块化的测试环境，主要涉及以下镜像：

- `mysql:8.0`：Mysql 镜像
- `redis:8.2.2`: Redis 镜像

## 拉取镜像

从远程仓库拉取镜像：

```bash
# mysql镜像
sudo -u runner podman pull docker.io/library/mysql:8.0
# redis镜像
sudo -u runner podman pull docker.io/library/redis:8.2.2
```
拉取前可能需要设置代理。
## 启动和使用容器
### 创建一个podman测试公共网络，用于mysql，redis和CI启动的garlic接入同一个网络
```bash
sudo -u runner podman network create test-network
```
网络状态可通过 `podman network ls`和`podman network inspect testnetwork`查看

### 启动 Mysql

本目录下提供了 Mysql 的 Docker 配置，需要使用 Docker Compose (Podman Compose) 启动：

```bash
cd docker/mysql
sudo -u runner podman-compose up -d
```

其中：
- `docker-compose.yml` 文件中定义了 Mysql 的**用户名、密码、初始数据库、副本集名称**。
- `health.sh` 用于检查 Mysql 健康状态。

MongoDB 的状态可以通过 `sudo -u runner podman logs ci-mysql` 和 `sudo -u runner podman inspect --format "{{json .State.Health }}" ci-mysql | jq` 查看。
> Mysql 的数据被映射到本地/tmp/mysql中，如需请及时释放资源。

### 启动 Redis

本目录下提供了 Redis 的 Docker 配置，需要使用 Docker Compose (Podman Compose) 启动：

```bash
cd docker/redis
sudo -u runner podman-compose up -d
```

其中：
- `docker-compose.yml` 文件中定义了 Redis 的**用户名、密码、初始数据库、副本集名称**。
- `health.sh` 用于检查 Redis 健康状态。

MongoDB 的状态可以通过 `sudo -u runner podman logs ci-redis` 和 `sudo -u runner podman inspect --format "{{json .State.Health }}" ci-redis | jq` 查看。


如需进入任何容器中查看，可执行：
```bash
sudo -u runner podman exec -it <Container ID> /bin/bash
```

## 本地测试
```bash
## 本地启动环境
cp apps/web/.env.development .env.test
sed -i 's/^DB_HOST=.*/DB_HOST=localhost/g' .env.test
sed -i 's/^REDIS_HOST=.*/REDIS_HOST=localhost/g' .env.test
## 查找本地起服务的镜像
sudo -u runner podman images
# 启动测试容器
sudo -u runner podman run -d --rm \
  -p 8048:3000 \
  --name garlic-test-app \
  --network test-network \
  --env-file .env.test \
  ccimage.pku.edu.cn/tiny-garlic-rag/web:dev-5a96f26e
```