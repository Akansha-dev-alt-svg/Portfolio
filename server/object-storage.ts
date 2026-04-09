import { Storage } from "@google-cloud/storage";
import crypto from "node:crypto";
import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";

const bucketName = process.env.GCS_BUCKET_NAME;
const projectId = process.env.GCS_PROJECT_ID;
const uploadsDir = path.resolve(process.cwd(), process.env.LOCAL_UPLOADS_DIR ?? "uploads");

type ObjectMetadata = {
  contentType?: string;
};

function isLocalStorageMode() {
  return process.env.DEV_MEMORY_MODE === "true" || !bucketName;
}

function getStorageClient() {
  if (!bucketName) {
    throw new Error("GCS_BUCKET_NAME is required for uploads.");
  }

  return new Storage(projectId ? { projectId } : undefined);
}

export async function createPresignedUpload(name: string, contentType: string) {
  const sanitizedName = name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const objectPath = `portfolio/${Date.now()}-${crypto.randomUUID()}${path.extname(sanitizedName) || ""}`;

  if (isLocalStorageMode()) {
    await fsp.mkdir(path.join(uploadsDir, "portfolio"), { recursive: true });
    const uploadURL = `/api/uploads/direct?path=${encodeURIComponent(objectPath)}&contentType=${encodeURIComponent(contentType)}`;
    return { uploadURL, objectPath };
  }

  const storage = getStorageClient();
  const file = storage.bucket(bucketName!).file(objectPath);

  const [uploadURL] = await file.getSignedUrl({
    version: "v4",
    action: "write",
    expires: Date.now() + 15 * 60 * 1000,
    contentType,
  });

  return { uploadURL, objectPath };
}

export async function getObjectMetadata(objectPath: string) {
  if (isLocalStorageMode()) {
    const metadataPath = path.join(uploadsDir, `${objectPath}.meta.json`);
    const raw = await fsp.readFile(metadataPath, "utf-8");
    return JSON.parse(raw) as ObjectMetadata;
  }

  const storage = getStorageClient();
  const file = storage.bucket(bucketName!).file(objectPath);
  const [metadata] = await file.getMetadata();
  return metadata;
}

export function createObjectReadStream(objectPath: string) {
  if (isLocalStorageMode()) {
    return fs.createReadStream(path.join(uploadsDir, objectPath));
  }

  const storage = getStorageClient();
  return storage.bucket(bucketName!).file(objectPath).createReadStream();
}

export async function saveLocalObject(objectPath: string, body: Buffer, contentType: string) {
  const filePath = path.join(uploadsDir, objectPath);
  const metadataPath = path.join(uploadsDir, `${objectPath}.meta.json`);
  await fsp.mkdir(path.dirname(filePath), { recursive: true });
  await fsp.writeFile(filePath, body);
  await fsp.writeFile(metadataPath, JSON.stringify({ contentType }));
}
