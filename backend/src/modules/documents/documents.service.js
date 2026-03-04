import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { DocumentsModel } from './documents.model.js';

const execAsync = promisify(exec);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR     = path.join(__dirname, '../../../uploads/documents');
const PREVIEW_DIR  = path.join(__dirname, '../../../uploads/previews');

[DOCS_DIR, PREVIEW_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

const NEEDS_CONVERSION = [
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

async function libreOfficeAvailable() {
  try {
    await execAsync('which libreoffice || which soffice');
    return true;
  } catch { return false; }
}

async function convertToPdf(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  let filter = 'writer_pdf_Export';
  if (ext === '.xlsx' || ext === '.xls') filter = 'calc_pdf_Export';

  const tmpDir = fs.mkdtempSync('/tmp/sigeci-');
  try {
    await execAsync(
      `libreoffice --headless --norestore --nofirststartwizard \
       --convert-to "pdf:${filter}" --outdir "${tmpDir}" "${filePath}"`,
      { timeout: 60000 }
    );
    const baseName = path.basename(filePath, path.extname(filePath));
    const tmpPdf   = path.join(tmpDir, `${baseName}.pdf`);
    if (!fs.existsSync(tmpPdf)) return null;

    const destName = `${Date.now()}-${baseName}.pdf`;
    const destPath = path.join(PREVIEW_DIR, destName);
    fs.copyFileSync(tmpPdf, destPath);
    fs.rmSync(tmpDir, { recursive: true, force: true });
    return destName;
  } catch (err) {
    console.error('Error convirtiendo a PDF:', err.message);
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
    return null;
  }
}

export class DocumentsService {

  static async generatePreview(file) {
    if (!NEEDS_CONVERSION.includes(file.mimetype)) {
      return { previewPath: null, previewReady: false };
    }
    const hasLO = await libreOfficeAvailable();
    if (!hasLO) return { previewPath: null, previewReady: false };

    const pdfName = await convertToPdf(file.path);
    if (!pdfName) return { previewPath: null, previewReady: false };

    return {
      previewPath:  `/uploads/previews/${pdfName}`,
      previewReady: true,
    };
  }

  static async deleteFiles(doc) {
    const toDelete = [];
    if (doc.file_path) {
      toDelete.push(path.join(__dirname, '../../../uploads/documents',
        path.basename(doc.file_path)));
    }
    if (doc.preview_path) {
      toDelete.push(path.join(__dirname, '../../../uploads/previews',
        path.basename(doc.preview_path)));
    }
    for (const f of toDelete) {
      try {
        if (fs.existsSync(f)) fs.unlinkSync(f);
      } catch (e) { console.error('Error eliminando archivo:', e.message); }
    }
  }
}