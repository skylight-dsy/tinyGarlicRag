console.log("环境变量：", process.env);

export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "1";


export const BASE_PATH = process.env.NEXT_PUBLIC_RUNTIME_BASE_PATH || "/";

// 默认数据库docker compose名为db
export const DB_HOST = process.env.DB_HOST || "db";
export const DB_PORT = Number(process.env.DB_PORT || 3306);
export const DB_USER = process.env.DB_USER || "root";
export const DB_PASSWORD = process.env.DB_PASSWORD || "mysqlrootpassword";
export const DB_NAME = process.env.DB_NAME || "garlic";
export const REDIS_HOST = process.env.REDIS_HOST || "redis";
export const REDIS_PORT = Number(process.env.REDIS_PORT) || 6379;
export const REDIS_PASSWORD = process.env.REDIS_PASSWORD || "usaveh!";
export const REDIS_DB = Number(process.env.REDIS_DB) || 0;

export const JWT_SECRET = process.env.JWT_SECRET || "3x@mpl3!s3cR3tK3y!F0rJWTt0ken$";
export const REMOTE_URL = process.env.REMOTE_URL || "http://10.129.227.177:7861";
export const UPLOAD_FILE_URL = process.env.UPLOAD_FILE_URL || "http://115.27.162.65:8085";
