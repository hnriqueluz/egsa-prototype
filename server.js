import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Permissions-Policy', 'camera=*, microphone=*, geolocation=*');
  next();
});

// OCR Route for Invoice extraction using Gemini API
app.post('/api/ocr', async (req, res) => {
  try {
    const { fileDataUrl, fileName } = req.body;
    if (!fileDataUrl) {
      return res.status(400).json({ error: 'Nenhum arquivo enviado.' });
    }

    const matches = fileDataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!matches) {
      return res.status(400).json({ error: 'Formato de arquivo inválido.' });
    }

    const mimeType = matches[1];
    const base64Data = matches[2];

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const prompt = `Analise este documento de Nota Fiscal (NF / NF-e) e identifique o número da Nota Fiscal.
Retorne um objeto JSON estrito com o seguinte formato:
{
  "invoiceNumber": "número da nota fiscal encontrado ou string vazia se não identificado"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: [
        {
          inlineData: {
            mimeType: mimeType.includes('pdf') ? 'application/pdf' : mimeType,
            data: base64Data
          }
        },
        prompt
      ],
      config: {
        responseMimeType: 'application/json'
      }
    });

    const responseText = response.text || '{}';
    let result = { invoiceNumber: '' };
    try {
      result = JSON.parse(responseText);
    } catch {
      const foundMatch = responseText.match(/\d{4,9}/);
      if (foundMatch) {
        result.invoiceNumber = foundMatch[0];
      }
    }

    return res.json({ invoiceNumber: result.invoiceNumber || '' });
  } catch (err) {
    console.error('Erro no OCR da NF:', err);
    return res.status(500).json({ error: 'Falha ao processar OCR da Nota Fiscal.' });
  }
});

// Health Checks
app.get('/healthz', (req, res) => res.status(200).send('OK'));
app.get('/health', (req, res) => res.status(200).send('OK'));

// Serve static dist
const distPath = path.join(__dirname, 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
} else {
  app.use(express.static(__dirname));
}

// Fallback to index.html for SPA
app.get('*', (req, res) => {
  const rootDistIndex = path.join(__dirname, 'dist', 'index.html');
  if (fs.existsSync(rootDistIndex)) {
    return res.sendFile(rootDistIndex);
  }
  return res.sendFile(path.join(__dirname, 'index.html'));
});

function startServer(port) {
  const s = app.listen(port, '0.0.0.0', () => {
    console.log(`[EGSA DO BRASIL] Servidor ativo na porta ${port}`);
  });
  s.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      if (port !== 3000) {
        startServer(3000);
      } else {
        console.warn(`[EGSA DO BRASIL] Porta 3000 já em uso.`);
      }
    } else {
      console.error('Erro no servidor:', err);
    }
  });
}

startServer(PORT);
