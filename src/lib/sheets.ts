import type { PhotoItem, SheetSettings } from "./sheet";

export type Sheet = {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  settings: SheetSettings;
  items: PhotoItem[];
};

const DB_NAME = "gia";
const STORE = "sheets";
const LS_KEY = "gia.sheets.v1";

export const DEFAULT_SETTINGS: SheetSettings = {
  format: "a4",
  columns: 3,
  shape: "polaroid",
  spacing: "comfortable",
  cutLines: true,
};

export function newSheet(name = "Lámina sin título"): Sheet {
  const now = Date.now();
  return {
    id: Math.random().toString(36).slice(2, 10),
    name,
    createdAt: now,
    updatedAt: now,
    settings: DEFAULT_SETTINGS,
    items: [],
  };
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("sin IndexedDB"));
  });
}

async function allFromIdb(): Promise<Sheet[]> {
  const db = await openDb();
  return new Promise<Sheet[]>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result as Sheet[]) ?? []);
    req.onerror = () => reject(req.error ?? new Error("lectura fallida"));
  });
}

async function putIdb(sheet: Sheet): Promise<void> {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(sheet);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("guardado fallido"));
  });
}

async function deleteIdb(id: string): Promise<void> {
  const db = await openDb();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("borrado fallido"));
  });
}

function readLs(): Sheet[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Sheet[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLs(sheets: Sheet[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(sheets));
  } catch {
    // quota: nothing else to do, the UI reports it
  }
}

/** Every sheet saved on this device, newest first. */
export async function listSheets(): Promise<Sheet[]> {
  let sheets: Sheet[] = [];
  try {
    sheets = await allFromIdb();
  } catch {
    sheets = readLs();
  }
  if (sheets.length === 0) sheets = readLs();
  return sheets.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function saveSheetRecord(sheet: Sheet): Promise<void> {
  try {
    await putIdb(sheet);
    return;
  } catch {
    const sheets = readLs().filter((s) => s.id !== sheet.id);
    sheets.push(sheet);
    writeLs(sheets);
  }
}

export async function removeSheetRecord(id: string): Promise<void> {
  try {
    await deleteIdb(id);
  } catch {
    // ignore, also drop from localStorage below
  }
  writeLs(readLs().filter((s) => s.id !== id));
}
