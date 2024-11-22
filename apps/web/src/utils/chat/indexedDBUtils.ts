import { IDBPDatabase,openDB } from "idb";
import { Message } from "src/models/message";

const DB_NAME = "ChatAppDB";
const STORE_NAME = "messages";
const DB_VERSION = 1;

let db: IDBPDatabase | null = null;

export async function initDB() {
  db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(database) {
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME);
      }
    },
  });
}

export async function saveMessagesToDB(key: string, messages: Message[]) {
  if (!db) await initDB();
  await db!.put(STORE_NAME, messages, key);
}

export async function getMessagesFromDB(key: string): Promise<Message[] | null> {
  if (!db) await initDB();
  return await db!.get(STORE_NAME, key) ?? null;
}

export async function getAllMessages(): Promise<Map<string, Message[]>> {
  if (!db) await initDB();
  const keys = await db!.getAllKeys(STORE_NAME);
  const data = new Map<string, Message[]>();

  for (const key of keys) {
    const messages = await db!.get(STORE_NAME, key);
    if (messages) {
      data.set(key as string, messages);
    }
  }

  return data;
}

export async function deleteMessageByKey(key: string) {
  if (!db) await initDB();
  await db!.delete(STORE_NAME, key);
}

export async function clearMessagesFromDB() {
  if (!db) await initDB();
  await db!.clear(STORE_NAME);
}
