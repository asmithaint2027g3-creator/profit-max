export const MAX_DOCUMENT_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface AllowedFormatRule {
  extension: string;
  mimes: string[];
  label: string;
}

export const ALLOWED_DOCUMENT_FORMATS: AllowedFormatRule[] = [
  { extension: 'pdf', mimes: ['application/pdf'], label: 'PDF' },
  {
    extension: 'xlsx',
    mimes: [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/octet-stream',
    ],
    label: 'XLSX',
  },
  {
    extension: 'csv',
    mimes: ['text/csv', 'application/csv', 'application/vnd.ms-excel', 'text/plain'],
    label: 'CSV',
  },
  {
    extension: 'docx',
    mimes: [
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/octet-stream',
    ],
    label: 'DOCX',
  },
  { extension: 'png', mimes: ['image/png'], label: 'PNG' },
  { extension: 'jpg', mimes: ['image/jpeg', 'image/jpg'], label: 'JPG' },
  { extension: 'jpeg', mimes: ['image/jpeg', 'image/jpg'], label: 'JPEG' },
];

export function sanitizeFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop() || 'document';
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'document';
}

export function getFileExtension(filename: string): string {
  const clean = filename.trim().toLowerCase();
  const idx = clean.lastIndexOf('.');
  if (idx < 0 || idx === clean.length - 1) return '';
  return clean.slice(idx + 1);
}

export function validateDocumentMetadata(params: {
  filename: string;
  mimeType: string;
  fileSizeBytes: number;
}): { valid: true; extension: string; sanitizedName: string } | { valid: false; error: string } {
  const { filename, mimeType, fileSizeBytes } = params;
  if (!filename || typeof filename !== 'string') {
    return { valid: false, error: 'Filename is required.' };
  }
  const ext = getFileExtension(filename);
  const rule = ALLOWED_DOCUMENT_FORMATS.find((r) => r.extension === ext);
  if (!rule) {
    return {
      valid: false,
      error: `Unsupported file format (.${ext || 'unknown'}). Allowed: PDF, XLSX, CSV, DOCX, PNG, JPG.`,
    };
  }
  const cleanMime = String(mimeType || '').toLowerCase().split(';')[0].trim();
  if (cleanMime && !rule.mimes.includes(cleanMime)) {
    return {
      valid: false,
      error: `MIME type "${cleanMime}" does not match .${ext} extension.`,
    };
  }
  if (!Number.isFinite(fileSizeBytes) || fileSizeBytes <= 0) {
    return { valid: false, error: 'File cannot be empty.' };
  }
  if (fileSizeBytes > MAX_DOCUMENT_SIZE_BYTES) {
    return { valid: false, error: 'File exceeds the 10 MB maximum size limit.' };
  }
  return {
    valid: true,
    extension: ext,
    sanitizedName: sanitizeFilename(filename),
  };
}

/**
 * Verifies magic-byte file signature for binary formats (PDF, XLSX/DOCX ZIP, PNG, JPG).
 * CSV is validated as printable UTF-8 text without null bytes.
 */
export function verifyFileSignature(extension: string, headerBytes: Uint8Array): boolean {
  if (!headerBytes || headerBytes.length < 4) return false;
  const ext = extension.toLowerCase();

  if (ext === 'pdf') {
    // %PDF
    return (
      headerBytes[0] === 0x25 &&
      headerBytes[1] === 0x50 &&
      headerBytes[2] === 0x44 &&
      headerBytes[3] === 0x46
    );
  }

  if (ext === 'png') {
    // 89 50 4E 47
    return (
      headerBytes[0] === 0x89 &&
      headerBytes[1] === 0x50 &&
      headerBytes[2] === 0x4e &&
      headerBytes[3] === 0x47
    );
  }

  if (ext === 'jpg' || ext === 'jpeg') {
    // FF D8 FF
    return headerBytes[0] === 0xff && headerBytes[1] === 0xd8 && headerBytes[2] === 0xff;
  }

  if (ext === 'xlsx' || ext === 'docx') {
    // OOXML ZIP header: PK\x03\x04
    return (
      headerBytes[0] === 0x50 &&
      headerBytes[1] === 0x4b &&
      headerBytes[2] === 0x03 &&
      headerBytes[3] === 0x04
    );
  }

  if (ext === 'csv') {
    // Reject binary files containing NUL bytes
    for (let i = 0; i < Math.min(headerBytes.length, 64); i++) {
      if (headerBytes[i] === 0x00) return false;
    }
    return true;
  }

  return false;
}
