export interface ContextChunk {
  chunkIndex: number;
  text: string;
  startOffset: number;
  endOffset: number;
}

export interface ContextDocument {
  documentId: string;
  filename: string;
  chunks: ContextChunk[];
}

export interface BatchedChunk extends ContextChunk {
  documentId: string;
  filename: string;
}

export interface ContextBatch {
  batchIndex: number;
  totalBatches: number;
  chunks: BatchedChunk[];
  characterCount: number;
}

const DEFAULT_MAX_BATCH_CHARS = 45_000;

function splitLargeChunk(
  chunk: ContextChunk,
  maxChars: number,
): ContextChunk[] {
  if (chunk.text.length <= maxChars) {
    return [chunk];
  }

  const parts: ContextChunk[] = [];

  for (let start = 0; start < chunk.text.length; start += maxChars) {
    const text = chunk.text.slice(start, start + maxChars);

    parts.push({
      chunkIndex: chunk.chunkIndex,
      text,
      startOffset: chunk.startOffset + start,
      endOffset: chunk.startOffset + start + text.length,
    });
  }

  return parts;
}

export function createContextBatches(
  documents: ContextDocument[],
  maxBatchChars = DEFAULT_MAX_BATCH_CHARS,
): ContextBatch[] {
  if (!Number.isInteger(maxBatchChars) || maxBatchChars < 1_000) {
    throw new Error("maxBatchChars must be at least 1000 characters.");
  }

  const flattenedChunks: BatchedChunk[] = [];

  for (const document of documents) {
    for (const originalChunk of document.chunks) {
      const splitChunks = splitLargeChunk(originalChunk, maxBatchChars);

      for (const chunk of splitChunks) {
        if (!chunk.text.trim()) continue;

        flattenedChunks.push({
          ...chunk,
          documentId: document.documentId,
          filename: document.filename,
        });
      }
    }
  }

  const batches: ContextBatch[] = [];
  let currentChunks: BatchedChunk[] = [];
  let currentCharacterCount = 0;

  for (const chunk of flattenedChunks) {
    const chunkLength = chunk.text.length;

    if (
      currentChunks.length > 0 &&
      currentCharacterCount + chunkLength > maxBatchChars
    ) {
      batches.push({
        batchIndex: batches.length,
        totalBatches: 0,
        chunks: currentChunks,
        characterCount: currentCharacterCount,
      });

      currentChunks = [];
      currentCharacterCount = 0;
    }

    currentChunks.push(chunk);
    currentCharacterCount += chunkLength;
  }

  if (currentChunks.length > 0) {
    batches.push({
      batchIndex: batches.length,
      totalBatches: 0,
      chunks: currentChunks,
      characterCount: currentCharacterCount,
    });
  }

  return batches.map((batch) => ({
    ...batch,
    totalBatches: batches.length,
  }));
}
