import Redis from "ioredis";
import { REDIS_HOST,REDIS_PASSWORD,REDIS_PORT } from "src/utils/processEnv";

// 创建 Redis 客户端实例
const redis = new Redis({
  // Redis 主机地址
  host: REDIS_HOST || "127.0.0.1",

  // Redis 端口号
  port: Number(REDIS_PORT) || 6379,

  // 如果 Redis 需要密码，请设置
  password: REDIS_PASSWORD || undefined,

  // 使用的 Redis 数据库，默认是 0
  db: Number(process.env.REDIS_DB) || 0,
});

export default redis;
