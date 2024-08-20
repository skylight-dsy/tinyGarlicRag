export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === "1";


export const BASE_PATH = process.env.NEXT_PUBLIC_RUNTIME_BASE_PATH || "/";

// 默认数据库docker compose名为db
export const DB_HOST = process.env.DB_HOST || "db";
export const DB_PORT = process.env.DB_PORT || 3306;
export const DB_USER = process.env.DB_USER || "root";
export const DB_PASSWORD = process.env.DB_PASSWORD || "must!chang3this";
export const DB_NAME = process.env.DB_NAME || "garlic";
export const DB_DEBUG = process.env.DB_DEBUG || "debugger";
