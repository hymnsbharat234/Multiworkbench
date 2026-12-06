import fs from "node:fs/promises";
import path from "node:path";

import type { Express } from "express";

import { DocumentModel } from "../models/document.model.js";

import { processDocument } from "./documentProcessor.service.js";

import { chunkDocument } from "./chunking.service.js";

import { uploadDirectoryPath } from "../middleware/upload.middleware.js";

function validateFileSignature(header: Buffer, extension: string): void {
  const isPdf =
    extension === ".pdf" && header.subarray(0, 5).toString() === "%PDF-";

  const isPng =
    extension === ".png" &&
    header
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));

  const isJpeg =
    [".jpg", ".jpeg"].includes(extension) &&
    header[0] === 0xff &&
    header[1] === 0xd8 &&
    header[2] === 0xff;

  const isText = [".txt", ".csv"].includes(extension) && !header.includes(0);

  if (!(isPdf || isPng || isJpeg || isText)) {
    throw new Error(`File signature does not match ${extension}`);
  }
}

async function processUploadedFile(file: Express.Multer.File) {
  const extension = path.extname(file.originalname).toLowerCase();

  try {
    const fileBuffer = await fs.readFile(file.path);

    validateFileSignature(fileBuffer.subarray(0, 16), extension);

    const document = await DocumentModel.create({
      originalName: path.basename(file.originalname),
      storedName: file.filename,
      mimeType: file.mimetype,
      fileSize: file.size,
      extractedText: "",
      chunks: [],
      status: "processing",
    });

    const extracted = await processDocument(file.path, file.mimetype);

    if (!extracted.text.trim()) {
      document.status = "unreadable";
      document.errorMessage = "No readable text was extracted.";

      await document.save();

      return document;
    }

    const chunks = chunkDocument(extracted.text);

    document.extractedText = extracted.text;
    document.pageCount = extracted.pageCount;
    document.chunks = chunks;
    document.status = "processed";

    await document.save();

    return document;
  } catch (error) {
    const existing = await DocumentModel.findOne({
      storedName: file.filename,
    });

    if (existing) {
      existing.status = "failed";
      existing.errorMessage =
        error instanceof Error ? error.message : "Document processing failed";

      await existing.save();
    } else {
      await fs.unlink(file.path).catch(() => undefined);
    }

    throw error;
  }
}

export async function uploadDocuments(files: Express.Multer.File[]) {
  const results = [];

  for (const file of files) {
    try {
      const document = await processUploadedFile(file);

      results.push({
        id: document._id.toString(),
        filename: document.originalName,
        status: document.status,
        characters: document.extractedText.length,
        pageCount: document.pageCount,
      });
    } catch (error) {
      results.push({
        filename: path.basename(file.originalname),
        status: "failed",
        characters: 0,
        error:
          error instanceof Error ? error.message : "Document processing failed",
      });
    }
  }

  return results;
}

export async function getDocuments(page = 1, limit = 20, status?: string) {
  const filter = status ? { status } : {};

  const [documents, total] = await Promise.all([
    DocumentModel.find(filter)
      .select("-extractedText -chunks")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    DocumentModel.countDocuments(filter),
  ]);

  return {
    documents,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function deleteDocument(documentId: string) {
  const document = await DocumentModel.findById(documentId);

  if (!document) {
    throw new Error("Document not found");
  }

  const filePath = path.join(
    uploadDirectoryPath,
    path.basename(document.storedName),
  );

  await fs.unlink(filePath).catch(() => undefined);

  await document.deleteOne();

  return {
    message: "Document deleted successfully",
  };
}
