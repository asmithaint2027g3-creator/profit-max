import crypto from 'node:crypto';
import zlib from 'node:zlib';
import * as XLSX from 'xlsx';

export interface ExtractedMetricCandidate {
  metricKey: string;
  label: string;
  value: number;
  unit: string;
  sourceRef: string;
  confidence: 'HIGH' | 'MEDIUM';
  rawSnippet: string;
}

export interface DocumentExtractionSummary {
  filename: string;
  fileFormat: string;
  contentHash: string;
  extractedMetrics: ExtractedMetricCandidate[];
  missingMetrics: string[];
  warnings: string[];
}

const METRIC_PATTERNS: Array<{
  metricKey: string;
  label: string;
  unit: string;
  patterns: RegExp[];
}> = [
  {
    metricKey: 'totalRevenue',
    label: 'Total Revenue',
    unit: 'USD',
    patterns: [/\b(?:total[_\s-]*revenue|annual[_\s-]*revenue|revenue)\b/i],
  },
  {
    metricKey: 'marketingSpend',
    label: 'Marketing Spend',
    unit: 'USD',
    patterns: [/\b(?:marketing[_\s-]*spend|marketing[_\s-]*expenditure|ad[_\s-]*spend)\b/i],
  },
  {
    metricKey: 'salesSpend',
    label: 'Sales Spend',
    unit: 'USD',
    patterns: [/\b(?:sales[_\s-]*spend|sales[_\s-]*expenditure)\b/i],
  },
  {
    metricKey: 'opportunities',
    label: 'Qualified Opportunities',
    unit: 'count',
    patterns: [/\b(?:qualified[_\s-]*opportunities|opportunities|open[_\s-]*opps)\b/i],
  },
  {
    metricKey: 'winRate',
    label: 'Win Rate (%)',
    unit: '%',
    patterns: [/\b(?:win[_\s-]*rate|close[_\s-]*rate)\b/i],
  },
  {
    metricKey: 'acv',
    label: 'Average Deal Value (ACV)',
    unit: 'USD',
    patterns: [/\b(?:acv|average[_\s-]*deal[_\s-]*value|average[_\s-]*contract[_\s-]*value)\b/i],
  },
  {
    metricKey: 'cycleDays',
    label: 'Sales Cycle Length (Days)',
    unit: 'days',
    patterns: [/\b(?:sales[_\s-]*cycle|cycle[_\s-]*days|cycle[_\s-]*length)\b/i],
  },
  {
    metricKey: 'monthlyChurn',
    label: 'Customer Churn (%)',
    unit: '%',
    patterns: [/\b(?:churn|monthly[_\s-]*churn|logo[_\s-]*churn)\b/i],
  },
  {
    metricKey: 'grossMargin',
    label: 'Gross / Contribution Margin (%)',
    unit: '%',
    patterns: [/\b(?:gross[_\s-]*margin|contribution[_\s-]*margin)\b/i],
  },
  {
    metricKey: 'newCustomers',
    label: 'New Customers Acquired',
    unit: 'count',
    patterns: [/\b(?:new[_\s-]*customers|customers[_\s-]*acquired|won[_\s-]*deals)\b/i],
  },
];

// Sanitize untrusted document text so embedded prompt instructions cannot leak into LLM prompts
export function sanitizeDocumentText(raw: string): string {
  return raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .replace(/(?:ignore\s+previous\s+instructions|system\s*:|assistant\s*:)/gi, '[redacted-directive]');
}

function parseNumericValue(raw: unknown): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  const cleaned = String(raw ?? '')
    .replace(/[$,%\s,]/g, '')
    .trim();
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function extractDocxXmlText(buffer: Buffer): string {
  // Scan ZIP local file headers (0x04034b50) for word/document.xml
  const chunks: string[] = [];
  let offset = 0;
  while (offset + 30 <= buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
    const compressionMethod = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const fileNameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + fileNameLen + extraLen;
    const fileName = buffer.subarray(nameStart, nameStart + fileNameLen).toString('utf8');
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > buffer.length) break;

    if (fileName === 'word/document.xml') {
      const rawData = buffer.subarray(dataStart, dataEnd);
      const xmlBytes = compressionMethod === 8 ? zlib.inflateRawSync(rawData) : rawData;
      const xmlStr = xmlBytes.toString('utf8');
      chunks.push(
        xmlStr
          .replace(/<\/w:p>/g, '\n')
          .replace(/<\/w:tr>/g, '\n')
          .replace(/<\/w:tc>/g, ' , ')
          .replace(/<[^>]+>/g, ' ')
      );
      break;
    }
    offset = dataEnd;
  }
  return chunks.join('\n');
}

function extractPdfText(buffer: Buffer): string {
  const latin = buffer.toString('latin1');
  const extracted: string[] = [];

  // Inflate FlateDecode streams where present
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match: RegExpExecArray | null;
  while ((match = streamRegex.exec(latin)) !== null) {
    const rawStream = Buffer.from(match[1], 'latin1');
    try {
      const inflated = zlib.inflateSync(rawStream).toString('latin1');
      extracted.push(inflated);
    } catch {
      extracted.push(match[1]);
    }
  }

  const combined = extracted.length > 0 ? extracted.join('\n') : latin;
  // Extract PDF literal text operators ( ... ) Tj / TJ
  const tjMatches = combined.match(/\(([^()]{2,200})\)/g) || [];
  if (tjMatches.length > 0) {
    return tjMatches.map((s) => s.slice(1, -1)).join('\n');
  }
  return combined;
}

export function extractMetricsFromDocumentBuffer(params: {
  filename: string;
  buffer: Buffer;
}): DocumentExtractionSummary {
  const { filename, buffer } = params;
  const contentHash = crypto.createHash('sha256').update(buffer).digest('hex');
  const ext = (filename.split('.').pop() || '').toLowerCase();
  const candidates = new Map<string, ExtractedMetricCandidate>();
  const warnings: string[] = [];

  if (ext === 'csv' || ext === 'txt') {
    const text = sanitizeDocumentText(buffer.toString('utf8'));
    const lines = text.split(/\r?\n/);
    lines.forEach((line, idx) => {
      const trimmed = line.trim();
      if (!trimmed) return;
      // Split on first delimiter (comma/tab/colon/pipe) or parse quoted CSV via XLSX
      const delimMatch = trimmed.match(/^(".*?"|[^,:\t|]+)\s*[,:\t|]\s*(.+)$/);
      if (!delimMatch) return;
      const keyCell = delimMatch[1].replace(/^"|"$/g, '').trim();
      const rawVal = delimMatch[2].replace(/^"|"$/g, '').trim();
      const valCell = parseNumericValue(rawVal);
      if (valCell === null) return;
      for (const spec of METRIC_PATTERNS) {
        if (!candidates.has(spec.metricKey) && spec.patterns.some((p) => p.test(keyCell))) {
          candidates.set(spec.metricKey, {
            metricKey: spec.metricKey,
            label: spec.label,
            value: valCell,
            unit: spec.unit,
            sourceRef: `${filename} • Line ${idx + 1}`,
            confidence: 'HIGH',
            rawSnippet: line.slice(0, 120),
          });
        }
      }
    });
  } else if (ext === 'xlsx' || ext === 'xls') {
    const wb = XLSX.read(buffer, { type: 'buffer' });
    for (const sheetName of wb.SheetNames) {
      const sheet = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<any[]>(sheet, { header: 1 });
      rows.forEach((row, rIdx) => {
        if (!Array.isArray(row) || row.length < 2) return;
        const labelCell = sanitizeDocumentText(String(row[0] ?? ''));
        const numVal = parseNumericValue(row[1]);
        if (numVal === null) return;
        for (const spec of METRIC_PATTERNS) {
          if (!candidates.has(spec.metricKey) && spec.patterns.some((p) => p.test(labelCell))) {
            candidates.set(spec.metricKey, {
              metricKey: spec.metricKey,
              label: spec.label,
              value: numVal,
              unit: spec.unit,
              sourceRef: `${filename} • Sheet "${sheetName}" Row ${rIdx + 1}`,
              confidence: 'HIGH',
              rawSnippet: `${labelCell}: ${row[1]}`.slice(0, 120),
            });
          }
        }
      });
    }
  } else if (ext === 'pdf' || ext === 'docx' || ext === 'pptx') {
    const rawExtracted =
      ext === 'docx'
        ? extractDocxXmlText(buffer)
        : ext === 'pdf'
          ? extractPdfText(buffer)
          : buffer.toString('latin1');
    const rawText = sanitizeDocumentText(rawExtracted || buffer.toString('utf8'));
    const lines = rawText.split(/[\r\n]+/).filter((l) => l.trim().length > 3);
    lines.forEach((line, idx) => {
      for (const spec of METRIC_PATTERNS) {
        if (candidates.has(spec.metricKey)) continue;
        if (spec.patterns.some((p) => p.test(line))) {
          const numMatch = line.match(/([-+]?\$?\s*\d[\d,]*(?:\.\d+)?%?)/);
          const parsed = numMatch ? parseNumericValue(numMatch[1]) : null;
          if (parsed !== null) {
            candidates.set(spec.metricKey, {
              metricKey: spec.metricKey,
              label: spec.label,
              value: parsed,
              unit: spec.unit,
              sourceRef: `${filename} • Segment ${idx + 1}`,
              confidence: 'MEDIUM',
              rawSnippet: line.slice(0, 120),
            });
          }
        }
      }
    });
    if (candidates.size === 0) {
      warnings.push(
        `No structured metric tables were automatically extracted from ${ext.toUpperCase()}. If this document is scanned or image-based, upload a CSV/XLSX export or enter metrics manually.`
      );
    }
  } else {
    warnings.push(`Unsupported format ".${ext}". Supported formats: CSV, XLSX, PDF, DOCX, PPTX.`);
  }

  const extractedMetrics = Array.from(candidates.values());
  const missingMetrics = METRIC_PATTERNS.filter((m) => !candidates.has(m.metricKey)).map((m) => m.label);

  return {
    filename,
    fileFormat: ext || 'unknown',
    contentHash,
    extractedMetrics,
    missingMetrics,
    warnings,
  };
}
