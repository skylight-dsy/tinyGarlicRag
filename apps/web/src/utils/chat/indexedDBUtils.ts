import { IDBPDatabase, openDB } from "idb";
import { Message } from "src/models/message";

const DB_NAME = "ChatAppDB";
const STORE_NAME = "messages";
const DB_VERSION = 1;

let db: IDBPDatabase | null = null;

// 初始化数据库
export async function initDB() {
  db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    },
  });
}

// 保存消息到数据库
export async function saveMessagesToDB(key: string, messages: Message[]) {
  if (!db) await initDB();
  try {
    await db!.put(STORE_NAME, messages, key);
  } catch (error) {
    console.error(`Failed to save messages for key ${key}`, error);
  }
}

// 从数据库获取指定 key 的消息
export async function getMessagesFromDB(
  key: string,
): Promise<Message[] | null> {
  if (!db) await initDB();
  try {
    return (await db!.get(STORE_NAME, key)) ?? null;
  } catch (error) {
    console.error(`Failed to get messages for key ${key}`, error);
    return null;
  }
}

// 获取所有消息
export async function getAllMessages(): Promise<Map<string, Message[]>> {
  if (!db) await initDB();
  const data = new Map<string, Message[]>();

  try {
    const keys = await db!.getAllKeys(STORE_NAME);
    for (const key of keys) {
      const messages = await db!.get(STORE_NAME, key);
      if (messages) {
        data.set(key as string, messages);
      }
    }
  } catch (error) {
    console.error("Failed to get all messages", error);
  }

  return data;
}

// 删除指定 key 的消息
export async function deleteMessageByKey(key: string) {
  if (!db) await initDB();
  try {
    await db!.delete(STORE_NAME, key);
    console.log(`Deleted messages for key ${key}`);
  } catch (error) {
    console.error(`Failed to delete messages for key ${key}`, error);
  }
}

// 清空数据库中的所有消息
export async function clearMessagesFromDB() {
  if (!db) await initDB();
  try {
    await db!.clear(STORE_NAME);
    console.log("Cleared all messages from database");
  } catch (error) {
    console.error("Failed to clear messages", error);
  }
}

// 删除特定会话的消息
export async function deleteMessagesFromDB(
  conversationId: string,
): Promise<void> {
  if (!db) await initDB();
  try {
    await db!.delete(STORE_NAME, conversationId);
    console.log(
      `Messages for conversation ${conversationId} deleted successfully`,
    );
  } catch (error) {
    console.error(
      `Failed to delete messages for conversation ${conversationId}`,
      error,
    );
  }
}
