export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "1";


export const BASE_PATH = process.env.NEXT_PUBLIC_RUNTIME_BASE_PATH || "/";

// 默认数据库docker compose名为db
export const DB_HOST = process.env.DB_HOST || "db";
export const DB_PORT = Number(process.env.DB_PORT || 3306);
export const DB_USER = process.env.DB_USER || "root";
export const DB_PASSWORD = process.env.DB_PASSWORD || "mysqlrootpassword";
export const DB_NAME = process.env.DB_NAME || "garlic";
export const REDIS_HOST = "redis";
export const REDIS_PORT = 6379;
export const REDIS_PASSWORD = "usaveh!";
export const REDIS_DB = 0;
export const JWT_SECRET: string = "3x@mpl3!s3cR3tK3y!F0rJWTt0ken$";
export const REMOTE_URL: string = "http://10.129.227.177:7861";
