import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VALID_CATEGORIES = [
  'Broken Footpath',
  'Pothole',
  'Blocked Ramp',
  'Missing Ramp',
  'Staircase Obstruction',
  'Road Construction',
  'Unsafe Crossing',
  'Poor Lighting',
  'Waterlogging',
  'Other',
] as const;

const VALID_SEVERITIES = ['low', 'medium', 'high', 'critical'] as const;

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/extract-hazard', async (req, res) => {
    const { transcript, nearbyStreetHint } = req.body ?? {};
    if (typeof transcript !== 'string' || !transcript.trim()) {
      return res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        error: 'Please enter or speak a description of the hazard.',
      });
    }

    const cleanTranscript = transcript.trim().slice(0, 1200);
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      return res.status(200).json({
        ok: false,
        code: 'NO_API_KEY',
        error: 'Gemini API key is not configured in environment secrets.',
      });
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const prompt = [
        'Extract a structured pedestrian accessibility hazard report from the user statement.',
        `Allowed categories: ${VALID_CATEGORIES.join(', ')}.`,
        `Allowed severities: ${VALID_SEVERITIES.join(', ')}.`,
        nearbyStreetHint ? `Nearby GPS context: ${String(nearbyStreetHint).slice(0, 140)}` : '',
        `User statement: "${cleanTranscript}"`,
        'Return strict JSON. If the statement is too vague to identify a clear hazard or location, set confidence below 0.55 and provide a friendly single-sentence clarifyingQuestion.',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an accessibility hazard parser for SafeRoute AI. Be concise, conservative, and honest. Never invent street names not mentioned or hinted.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              category: {
                type: Type.STRING,
                description: `One of: ${VALID_CATEGORIES.join(', ')}`,
              },
              locationPhrase: {
                type: Type.STRING,
                description: 'Extracted street, intersection, or landmark phrase, or "Near current location" if unspecified.',
              },
              accessibilityImpact: {
                type: Type.STRING,
                description: 'Plain-language impact on pedestrians, wheelchair users, older adults, or visually impaired walkers.',
              },
              estimatedSeverity: {
                type: Type.STRING,
                description: 'One of: low, medium, high, critical.',
              },
              confidence: {
                type: Type.NUMBER,
                description: 'Confidence score from 0.0 to 1.0.',
              },
              clarifyingQuestion: {
                type: Type.STRING,
                description: 'Optional clarifying question if confidence < 0.55, else empty string.',
              },
              normalizedSummary: {
                type: Type.STRING,
                description: 'Warm, clear 1-sentence summary of the reported hazard.',
              },
            },
            required: [
              'category',
              'locationPhrase',
              'accessibilityImpact',
              'estimatedSeverity',
              'confidence',
              'clarifyingQuestion',
              'normalizedSummary',
            ],
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);

      const category = VALID_CATEGORIES.includes(parsed.category) ? parsed.category : 'Other';
      const estimatedSeverity = VALID_SEVERITIES.includes(parsed.estimatedSeverity)
        ? parsed.estimatedSeverity
        : 'medium';
      const confidence =
        typeof parsed.confidence === 'number'
          ? Math.max(0, Math.min(1, parsed.confidence))
          : 0.7;

      return res.json({
        ok: true,
        source: 'gemini',
        extraction: {
          category,
          locationPhrase: String(parsed.locationPhrase || 'Near current location').slice(0, 160),
          accessibilityImpact: String(
            parsed.accessibilityImpact || 'May impede safe pedestrian passage.',
          ).slice(0, 240),
          estimatedSeverity,
          confidence,
          clarifyingQuestion: String(parsed.clarifyingQuestion || '').slice(0, 200),
          normalizedSummary: String(parsed.normalizedSummary || cleanTranscript).slice(0, 240),
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gemini request failed';
      return res.status(200).json({
        ok: false,
        code: 'UPSTREAM_ERROR',
        error: message,
      });
    }
  });

  app.post('/api/overpass', async (req, res) => {
    const { query } = req.body ?? {};
    if (typeof query !== 'string' || !query.trim() || query.length > 2500) {
      return res.status(400).json({
        ok: false,
        status: 400,
        error: 'Invalid Overpass query.',
        elements: [],
      });
    }

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 6500);
      const upstream = await fetch('https://overpass-api.de/api/interpreter', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=UTF-8',
          'User-Agent': 'SafeRouteAI-Bengaluru/1.0',
        },
        body: query,
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!upstream.ok) {
        return res.status(200).json({
          ok: false,
          status: upstream.status,
          error: `Overpass upstream returned ${upstream.status}`,
          elements: [],
        });
      }

      const data = (await upstream.json()) as { elements?: unknown[] };
      return res.json({
        ok: true,
        status: 200,
        elements: Array.isArray(data.elements) ? data.elements : [],
      });
    } catch {
      return res.status(200).json({
        ok: false,
        status: 504,
        error: 'Overpass request timed out or unreachable',
        elements: [],
      });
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
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`SafeRoute AI server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
