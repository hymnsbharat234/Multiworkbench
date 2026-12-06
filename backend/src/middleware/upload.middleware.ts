import multer from "multer";
import path from "node:path";
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import { env } from "../config/env.js";

const uploadDirectory = path.resolve(process.cwd(), env.UPLOAD_DIR);

fs.mkdirSync(uploadDirectory, {
  recursive: true,
});

const allowedExtensions = new Set([
  ".pdf",
  ".txt",
  ".csv",
  ".png",
  ".jpg",
  ".jpeg",
]);

const allowedMimeTypes = new Set([
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/vnd.ms-excel",
  "image/png",
  "image/jpeg",
  "application/octet-stream",
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDirectory);
  },

  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const filename = `${randomUUID()}${extension}`;

    callback(null, filename);
  },
});

const fileFilter: multer.Options["fileFilter"] = (_req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();

  const mimeType = file.mimetype.toLowerCase();

  if (!allowedExtensions.has(extension)) {
    return callback(new Error("Unsupported file extension"));
  }

  if (!allowedMimeTypes.has(mimeType)) {
    return callback(new Error("Unsupported file MIME type"));
  }

  callback(null, true);
};

export const uploadMiddleware = multer({
  storage,

  fileFilter,

  limits: {
    fileSize: env.MAX_FILE_MB * 1024 * 1024,
    files: env.MAX_FILES,
    fields: 10,
  },
});

export const uploadDirectoryPath = uploadDirectory;
