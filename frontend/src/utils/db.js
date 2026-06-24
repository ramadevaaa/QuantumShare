import { openDB } from 'idb';

const DB_NAME = 'QuantumShareDB';
const STORE_NAME = 'keys';

const initDB = async () => {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    },
  });
};

export const savePrivateKey = async (username, privateKey) => {
  const db = await initDB();
  await db.put(STORE_NAME, privateKey, username);
};

export const getPrivateKey = async (username) => {
  const db = await initDB();
  return await db.get(STORE_NAME, username);
};

export const deletePrivateKey = async (username) => {
  const db = await initDB();
  await db.delete(STORE_NAME, username);
};
