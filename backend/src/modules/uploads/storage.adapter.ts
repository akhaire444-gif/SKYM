import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { getEnv } from "../../config/env.js";
import { AppError } from "../../lib/errors.js";

export interface StorageAdapter {
  save(folder: string, originalFilename: string, buffer: Buffer): Promise<{ storedName: string; relativePath: string }>;
  read(folder: string, filename: string): Promise<Buffer>;
}

const MIME_BY_EXT: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".dxf": "application/dxf",
  ".dwg": "application/acad",
  ".step": "application/step",
  ".stp": "application/step",
};

export function contentTypeForFilename(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return MIME_BY_EXT[ext] || "application/octet-stream";
}

export function sanitizeSegment(seg: string): string {
  const base = path.basename(seg);
  if (!base || base === "." || base === ".." || base.includes("/") || base.includes("\\")) {
    throw new AppError(400, "INVALID_FILENAME", "Invalid file path.");
  }
  return base;
}

class LocalDiskStorageAdapter implements StorageAdapter {
  async save(folder: string, originalFilename: string, buffer: Buffer) {
    const env = getEnv();
    const safeFolder = sanitizeSegment(folder);
    const ext = path.extname(originalFilename).toLowerCase();
    const storedName = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    const dir = path.join(env.uploadDir, safeFolder);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, storedName), buffer);
    return {
      storedName,
      relativePath: `/files/${safeFolder}/${storedName}`,
    };
  }

  async read(folder: string, filename: string): Promise<Buffer> {
    const env = getEnv();
    const safeFolder = sanitizeSegment(folder);
    const safeFile = sanitizeSegment(filename);
    const fullPath = path.resolve(env.uploadDir, safeFolder, safeFile);
    const baseDir = path.resolve(env.uploadDir, safeFolder);
    if (!fullPath.startsWith(baseDir + path.sep)) {
      throw new AppError(400, "INVALID_FILENAME", "Invalid file path.");
    }
    try {
      return await fs.readFile(fullPath);
    } catch {
      throw new AppError(404, "FILE_NOT_FOUND", "File not found.");
    }
  }
}

export const storageAdapter: StorageAdapter = new LocalDiskStorageAdapter();
