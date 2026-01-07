import express from 'express';
import cors from 'cors';
import fs from 'fs/promises';
import path from 'path';
import os from 'os';
import { exec } from 'child_process';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json({ limit: '100mb' }));

function decodeDataUrl(dataUrl) {
  const match = dataUrl.match(/^data:(.*?);base64,(.*)$/);
  if (!match) throw new Error('Invalid data URL');
  const base64 = match[2];
  return Buffer.from(base64, 'base64');
}

app.post('/convert/ppt-to-pdf', async (req, res) => {
  try {
    const { name, data } = req.body || {};
    if (!data || typeof data !== 'string') {
      return res.status(400).json({ error: 'Missing data URL' });
    }

    const buf = decodeDataUrl(data);
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'manpro-'));
    const ext = (name && name.toLowerCase().endsWith('.ppt')) ? '.ppt' : '.pptx';
    const inputPath = path.join(tmpDir, `upload${ext}`);
    await fs.writeFile(inputPath, buf);

    // Use soffice to convert to PDF
    const outDir = tmpDir;
    const cmd = `soffice --headless --convert-to pdf --outdir ${outDir} ${inputPath}`;
    await new Promise((resolve, reject) => {
      exec(cmd, { timeout: 120000 }, (err, stdout, stderr) => {
        if (err) return reject(new Error(stderr || stdout || String(err)));
        resolve();
      });
    });

    const pdfPath = path.join(outDir, `upload.pdf`);
    const pdfBuf = await fs.readFile(pdfPath);
    const pdfDataUrl = `data:application/pdf;base64,${pdfBuf.toString('base64')}`;

    // Cleanup best-effort
    try { await fs.rm(tmpDir, { recursive: true, force: true }); } catch {}

    return res.json({ pdfDataUrl });
  } catch (e) {
    console.error('Conversion error:', e);
    return res.status(500).json({ error: 'Conversion failed', details: String(e.message || e) });
  }
});

app.get('/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`ManPro backend running on http://localhost:${PORT}`);
});
