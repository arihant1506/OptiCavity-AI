import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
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

interface CavityTelemetryPayload {
  L_cm: number;
  R1_cm: number | null;
  R2_cm: number | null;
  wavelengthNm: number;
  wavelengthMedium: string;
  g1: number;
  g2: number;
  S: number;
  status: string;
  geometry: string;
  modeConfined: boolean;
  w0_mm: number | null;
  w1_mm: number | null;
  w2_mm: number | null;
  z0_cm: number | null;
  zR_cm: number | null;
  divergence_mrad: number | null;
  fsr_MHz: number;
}

function validatePayload(body: unknown): CavityTelemetryPayload | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (
    typeof b.L_cm !== 'number' ||
    !Number.isFinite(b.L_cm) ||
    typeof b.wavelengthNm !== 'number' ||
    !Number.isFinite(b.wavelengthNm) ||
    typeof b.g1 !== 'number' ||
    !Number.isFinite(b.g1) ||
    typeof b.g2 !== 'number' ||
    !Number.isFinite(b.g2) ||
    typeof b.S !== 'number' ||
    !Number.isFinite(b.S) ||
    typeof b.status !== 'string' ||
    typeof b.geometry !== 'string'
  ) {
    return null;
  }

  return {
    L_cm: b.L_cm,
    R1_cm: typeof b.R1_cm === 'number' && Number.isFinite(b.R1_cm) ? b.R1_cm : null,
    R2_cm: typeof b.R2_cm === 'number' && Number.isFinite(b.R2_cm) ? b.R2_cm : null,
    wavelengthNm: b.wavelengthNm,
    wavelengthMedium: typeof b.wavelengthMedium === 'string' ? b.wavelengthMedium : 'Laser',
    g1: b.g1,
    g2: b.g2,
    S: b.S,
    status: b.status,
    geometry: b.geometry,
    modeConfined: Boolean(b.modeConfined),
    w0_mm: typeof b.w0_mm === 'number' && Number.isFinite(b.w0_mm) ? b.w0_mm : null,
    w1_mm: typeof b.w1_mm === 'number' && Number.isFinite(b.w1_mm) ? b.w1_mm : null,
    w2_mm: typeof b.w2_mm === 'number' && Number.isFinite(b.w2_mm) ? b.w2_mm : null,
    z0_cm: typeof b.z0_cm === 'number' && Number.isFinite(b.z0_cm) ? b.z0_cm : null,
    zR_cm: typeof b.zR_cm === 'number' && Number.isFinite(b.zR_cm) ? b.zR_cm : null,
    divergence_mrad:
      typeof b.divergence_mrad === 'number' && Number.isFinite(b.divergence_mrad)
        ? b.divergence_mrad
        : null,
    fsr_MHz: typeof b.fsr_MHz === 'number' && Number.isFinite(b.fsr_MHz) ? b.fsr_MHz : 0,
  };
}

async function callWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      if (status && status >= 400 && status < 500 && status !== 429) {
        throw err;
      }
      if (attempt < maxRetries) {
        await new Promise((resolve) => setTimeout(resolve, 450 * Math.pow(2, attempt)));
      }
    }
  }
  throw lastError;
}

function handleApiError(res: Response, err: unknown) {
  const status = (err as { status?: number })?.status || 500;
  const rawMessage = err instanceof Error ? err.message : 'Unexpected server error';

  if (status === 403 || rawMessage.includes('API_KEY_INVALID') || rawMessage.includes('PERMISSION_DENIED')) {
    return res.status(403).json({
      error: 'Gemini API authentication failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: 'Gemini API rate limit reached. Please wait a moment and try again.',
    });
  }
  return res.status(status >= 400 && status < 600 ? status : 500).json({
    error: rawMessage,
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/examiner/diagnose', async (req: Request, res: Response) => {
    const payload = validatePayload(req.body);
    if (!payload) {
      return res.status(400).json({ error: 'Invalid optical cavity state payload.' });
    }

    try {
      const ai = createGeminiClient();
      const prompt = `Analyze this two-mirror optical laser resonator telemetry snapshot and produce a rigorous 3-point optical engineering diagnostic report.

Cavity JSON State:
${JSON.stringify(
  {
    cavityLength_cm: payload.L_cm,
    cavityLength_mm: payload.L_cm * 10,
    mirror1Radius_cm: payload.R1_cm === null ? 'Flat (Infinity)' : payload.R1_cm,
    mirror2Radius_cm: payload.R2_cm === null ? 'Flat (Infinity)' : payload.R2_cm,
    wavelength_nm: payload.wavelengthNm,
    laserMedium: payload.wavelengthMedium,
    g1: Number(payload.g1.toFixed(4)),
    g2: Number(payload.g2.toFixed(4)),
    stabilityProduct_S: Number(payload.S.toFixed(4)),
    status: payload.status,
    geometryClass: payload.geometry,
    modeConfined: payload.modeConfined,
    beamWaist_w0_mm: payload.w0_mm !== null ? Number(payload.w0_mm.toFixed(4)) : 'N/A (Mode Unconfined)',
    mirror1Spot_w1_mm: payload.w1_mm !== null ? Number(payload.w1_mm.toFixed(4)) : 'N/A (Mode Unconfined)',
    mirror2Spot_w2_mm: payload.w2_mm !== null ? Number(payload.w2_mm.toFixed(4)) : 'N/A (Mode Unconfined)',
    waistPosition_z0_cm: payload.z0_cm !== null ? Number(payload.z0_cm.toFixed(2)) : 'N/A',
    rayleighRange_zR_cm: payload.zR_cm !== null ? Number(payload.zR_cm.toFixed(2)) : 'N/A',
    halfAngleDivergence_mrad:
      payload.divergence_mrad !== null ? Number(payload.divergence_mrad.toFixed(3)) : 'N/A',
    freeSpectralRange_MHz: Number(payload.fsr_MHz.toFixed(2)),
  },
  null,
  2
)}

Requirements:
- Be quantitative, precise, and direct (2–4 crisp sentences per section).
- Section 1 (classificationSummary): Explain the resonator's exact geometric class, its location on the g1-g2 stability diagram, and physical TEM00 mode confinement or diffraction loss behavior.
- Section 2 (alignmentSensitivity): Quantify practical mirror-tilt misalignment sensitivity, mechanical tolerance, and vulnerability to thermal lensing or cavity drift relative to the nearest stability boundary (S = 0 or S = 1).
- Section 3 (optimizationRecommendation): Give a concrete, exact millimeter adjustment (e.g., "Reduce L by 450 mm to L = 700 mm" or "Shift L by +100 mm to reach S = 0.25") that either restores stability, maximizes stability margin near S ≈ 0.25–0.5, or minimizes/controls beam spot size, explaining the resulting g1, g2, and S values.`;

      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a senior laser physicist and optical resonator engineer writing concise, textbook-accurate lab diagnostic reports. Never invent values that contradict the provided cavity telemetry.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                classificationSummary: {
                  type: Type.STRING,
                  description: 'Point 1: Cavity Classification & Physics Summary.',
                },
                alignmentSensitivity: {
                  type: Type.STRING,
                  description: 'Point 2: Real-World Alignment Sensitivity.',
                },
                optimizationRecommendation: {
                  type: Type.STRING,
                  description:
                    'Point 3: Exact millimeter adjustment to maximize stability or optimize spot size.',
                },
                riskLevel: {
                  type: Type.STRING,
                  description: 'Short label: Low, Moderate, High, or Critical.',
                },
              },
              required: [
                'classificationSummary',
                'alignmentSensitivity',
                'optimizationRecommendation',
                'riskLevel',
              ],
            },
          },
        })
      );

      const text = (response.text ?? '').trim();
      const parsed = JSON.parse(text);
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err);
    }
  });

  app.post('/api/examiner/viva', async (req: Request, res: Response) => {
    const payload = validatePayload(req.body);
    if (!payload) {
      return res.status(400).json({ error: 'Invalid optical cavity state payload.' });
    }

    try {
      const ai = createGeminiClient();
      const prompt = `You are a demanding graduate laser physics professor conducting an oral viva examination based directly on the student's currently active optical cavity setup:

Active Resonator State:
- Cavity Length L = ${payload.L_cm} cm (${payload.L_cm * 10} mm)
- Mirror M1 Radius R1 = ${payload.R1_cm === null ? 'Flat (∞)' : `${payload.R1_cm} cm`}
- Mirror M2 Radius R2 = ${payload.R2_cm === null ? 'Flat (∞)' : `${payload.R2_cm} cm`}
- Wavelength λ = ${payload.wavelengthNm} nm (${payload.wavelengthMedium})
- Stability Factors: g1 = ${payload.g1.toFixed(4)}, g2 = ${payload.g2.toFixed(4)}, S = g1*g2 = ${payload.S.toFixed(4)}
- Status: ${payload.status} | Geometry: ${payload.geometry}
- Gaussian TEM00 Mode: ${
        payload.modeConfined && payload.w0_mm !== null && payload.zR_cm !== null
          ? `w0 = ${payload.w0_mm.toFixed(3)} mm, w1 = ${payload.w1_mm?.toFixed(3)} mm, w2 = ${payload.w2_mm?.toFixed(3)} mm, z0 = ${payload.z0_cm?.toFixed(2)} cm, zR = ${payload.zR_cm.toFixed(2)} cm, FSR = ${payload.fsr_MHz.toFixed(1)} MHz`
          : 'N/A (Mode Unconfined)'
      }

Generate exactly 3 tough, conceptually probing graduate-level viva questions tailored specifically to these numbers and geometry (e.g., ABCD round-trip matrix eigenvalues, Gouy phase & transverse mode degeneracy, thermal lens perturbation, diffraction losses, wavelength scaling of w0, or mirror tilt sensitivity).
Provide concise, crystal-clear, mathematically sound answers (2–4 sentences each) and a compact governing equation hint.`;

      const response = await callWithRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a university professor of quantum electronics and laser optics. Write tough, insightful viva questions anchored specifically to the active resonator parameters, with concise and accurate solutions.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                questions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      topic: {
                        type: Type.STRING,
                        description: 'Short physics topic label (e.g. ABCD Stability, Thermal Lensing, Mode Volume).',
                      },
                      question: {
                        type: Type.STRING,
                        description: 'Tough oral viva question referencing the current cavity parameters.',
                      },
                      answer: {
                        type: Type.STRING,
                        description: 'Concise, rigorous professor-grade model answer.',
                      },
                      equationHint: {
                        type: Type.STRING,
                        description: 'Compact key equation or relation in plain Unicode math notation.',
                      },
                    },
                    required: ['topic', 'question', 'answer', 'equationHint'],
                  },
                },
              },
              required: ['questions'],
            },
          },
        })
      );

      const text = (response.text ?? '').trim();
      const parsed = JSON.parse(text);
      return res.json(parsed);
    } catch (err) {
      return handleApiError(res, err);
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
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OptiCavity AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start OptiCavity AI server:', err);
  process.exit(1);
});
