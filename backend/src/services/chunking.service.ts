export interface DocumentChunk {
  chunkIndex: number;
  text: string;
  startOffset: number;
  endOffset: number;
}

interface ChunkingOptions {
  chunkSize?: number;
  overlap?: number;
}

export function chunkDocument(
  content: string,
  options: ChunkingOptions = {},
): DocumentChunk[] {
  const chunkSize = options.chunkSize ?? 12000;
  const overlap = options.overlap ?? 1000;

  if (chunkSize <= 0) {
    throw new Error("Chunk size must be positive");
  }

  if (overlap < 0 || overlap >= chunkSize) {
    throw new Error("Overlap must be non-negative and smaller than chunk size");
  }

  if (!content.trim()) {
    return [];
  }

  const chunks: DocumentChunk[] = [];

  let startOffset = 0;
  let chunkIndex = 0;

  while (startOffset < content.length) {
    let endOffset = Math.min(startOffset + chunkSize, content.length);

    // Prefer ending at a paragraph or sentence boundary.
    if (endOffset < content.length) {
      const boundary = content.lastIndexOf("\n", endOffset);

      if (boundary > startOffset + chunkSize * 0.7) {
        endOffset = boundary + 1;
      }
    }

    const text = content.slice(startOffset, endOffset).trim();

    if (text) {
      chunks.push({
        chunkIndex,
        text,
        startOffset,
        endOffset,
      });

      chunkIndex++;
    }

    if (endOffset >= content.length) {
      break;
    }

    startOffset = endOffset - overlap;
  }

  return chunks;
}
