import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/ai/health', (_req, res) => {
    const ai = getAiClient();
    res.json({
      configured: Boolean(ai),
      provider: 'Google Gemini',
      model: MODEL_NAME,
    });
  });

  app.post('/api/ai/test', async (_req, res) => {
    const started = Date.now();
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        ok: false,
        latencyMs: Date.now() - started,
        error: 'GEMINI_API_KEY is not configured in the server environment Secrets panel.',
      });
      return;
    }
    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: 'Reply with OK.',
      });
      res.json({
        ok: true,
        model: MODEL_NAME,
        latencyMs: Date.now() - started,
        sample: (response.text ?? 'OK').trim(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini diagnostic check failed.';
      res.status(500).json({
        ok: false,
        latencyMs: Date.now() - started,
        error: message,
      });
    }
  });

  app.post('/api/ai/generate-palette', async (req, res) => {
    const started = Date.now();
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.',
      });
      return;
    }

    try {
      const {
        prompt = '',
        method = 'Text-to-Color',
        count = 5,
        temperature = 'Cool',
        saturation = 78,
        brightness = 64,
        contrast = 85,
        harmony = 'Split Complementary',
        stylePreset = 'Futuristic Luxury',
        imageBase64,
        imageMimeType,
        systemPrompt,
      } = req.body ?? {};

      const instruction =
        systemPrompt ||
        'You are Chromatica AI, an expert optical color scientist and luxury digital palette designer. Always return valid 6-character uppercase HEX codes (e.g. #8B5CF6) and accurate WCAG contrast ratios.';

      const userPrompt = [
        `Generate 3 distinct, cohesive color palettes based on this request.`,
        `Method: ${method}`,
        `Prompt: ${prompt}`,
        `Colors per palette: ${count}`,
        `Temperature bias: ${temperature}`,
        `Target saturation: ${saturation}% | brightness: ${brightness}% | contrast: ${contrast}%`,
        `Preferred harmony: ${harmony}`,
        `Style preset: ${stylePreset}`,
        `Each palette must include exactly ${count} hex colors in "colors", plus named role assignments (background, surface, primary, accent, text) and an estimated WCAG contrast ratio string like "14.2:1".`,
      ].join('\n');

      const contents =
        imageBase64 && imageMimeType
          ? {
              parts: [
                {
                  inlineData: {
                    mimeType: imageMimeType,
                    data: imageBase64,
                  },
                },
                { text: userPrompt },
              ],
            }
          : userPrompt;

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: {
          systemInstruction: instruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              palettes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    harmony: { type: Type.STRING },
                    description: { type: Type.STRING },
                    wcagRatio: { type: Type.STRING },
                    colors: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    roles: {
                      type: Type.OBJECT,
                      properties: {
                        background: { type: Type.STRING },
                        surface: { type: Type.STRING },
                        primary: { type: Type.STRING },
                        accent: { type: Type.STRING },
                        text: { type: Type.STRING },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"palettes":[]}').trim());
      res.json({
        palettes: Array.isArray(parsed.palettes) ? parsed.palettes : [],
        latencyMs: Date.now() - started,
        model: MODEL_NAME,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate palettes.';
      res.status(500).json({ error: message, latencyMs: Date.now() - started });
    }
  });

  app.post('/api/ai/refine-palette', async (req, res) => {
    const started = Date.now();
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.',
      });
      return;
    }

    try {
      const { palette, instruction, systemPrompt } = req.body ?? {};
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Refine the following color palette according to this instruction: "${instruction}".\nCurrent palette: ${JSON.stringify(palette)}\nReturn an updated palette object with valid 6-digit uppercase HEX codes.`,
        config: {
          systemInstruction:
            systemPrompt ||
            'You are Chromatica Color Assistant. Refine palettes while preserving chromatic balance and contrast.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              harmony: { type: Type.STRING },
              description: { type: Type.STRING },
              wcagRatio: { type: Type.STRING },
              colors: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              roles: {
                type: Type.OBJECT,
                properties: {
                  background: { type: Type.STRING },
                  surface: { type: Type.STRING },
                  primary: { type: Type.STRING },
                  accent: { type: Type.STRING },
                  text: { type: Type.STRING },
                },
              },
            },
          },
        },
      });

      const refined = JSON.parse((response.text ?? '{}').trim());
      res.json({
        palette: refined,
        latencyMs: Date.now() - started,
        model: MODEL_NAME,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to refine palette.';
      res.status(500).json({ error: message, latencyMs: Date.now() - started });
    }
  });

  app.post('/api/ai/detect-objects', async (req, res) => {
    const started = Date.now();
    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.',
      });
      return;
    }

    try {
      const { imageBase64, mimeType = 'image/jpeg', systemPrompt } = req.body ?? {};
      if (!imageBase64) {
        res.status(400).json({ error: 'imageBase64 is required for object detection.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: imageBase64,
              },
            },
            {
              text: 'Identify up to 6 distinct recolorable objects or surfaces in this image (e.g. Wall, Door, Furniture, Vehicle, Clothing, Product, Floor, Sky). For each, estimate confidence percentage (80-99), dominant current HEX color, and normalized bounding region (x, y, width, height from 0 to 100).',
            },
          ],
        },
        config: {
          systemInstruction:
            systemPrompt ||
            'You are a computer vision material segmentation engine for Chromatica AI Color Application Studio.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              objects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    confidence: { type: Type.INTEGER },
                    currentHex: { type: Type.STRING },
                    region: {
                      type: Type.OBJECT,
                      properties: {
                        x: { type: Type.NUMBER },
                        y: { type: Type.NUMBER },
                        width: { type: Type.NUMBER },
                        height: { type: Type.NUMBER },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{"objects":[]}').trim());
      res.json({
        objects: Array.isArray(parsed.objects) ? parsed.objects : [],
        latencyMs: Date.now() - started,
        model: MODEL_NAME,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Object detection failed.';
      res.status(500).json({ error: message, latencyMs: Date.now() - started });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chromatica server listening on http://localhost:${PORT}`);
  });
}

startServer();
