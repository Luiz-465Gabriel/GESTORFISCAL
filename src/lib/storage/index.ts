import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type StoredFile = {
  key: string;
  absolutePath: string;
};

export interface StorageAdapter {
  put(key: string, body: Buffer): Promise<StoredFile>;
  read(key: string): Promise<Buffer>;
  absolutePath(key: string): string;
}

export class LocalStorageAdapter implements StorageAdapter {
  constructor(private readonly root = process.env.STORAGE_ROOT ?? "./data/storage") {}

  absolutePath(key: string): string {
    const normalized = key.replace(/^\/+/, "").replace(/\.\./g, "");
    return path.resolve(this.root, normalized);
  }

  async put(key: string, body: Buffer): Promise<StoredFile> {
    const absolutePath = this.absolutePath(key);
    await mkdir(path.dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, body);
    return { key, absolutePath };
  }

  async read(key: string): Promise<Buffer> {
    return readFile(this.absolutePath(key));
  }
}

export function getStorage(): StorageAdapter {
  const driver = process.env.STORAGE_DRIVER ?? "local";
  if (driver === "local") return new LocalStorageAdapter();
  throw new Error(`Driver de armazenamento não suportado no MVP: ${driver}`);
}

export function buildStorageKey(officeId: string, sha256: string, extension: string): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${officeId}/${year}/${month}/${sha256}.${extension}`;
}
