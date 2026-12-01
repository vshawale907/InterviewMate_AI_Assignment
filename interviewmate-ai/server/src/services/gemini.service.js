import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const JSON_ONLY_SUFFIX =
  '\n\nCRITICAL: Respond with valid JSON only. Do not include markdown code fences, backticks, or extra prose.';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const stripCodeFences = (rawText = '') => {
  const trimmed = String(rawText).trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }
  return trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
};

const extractCandidateText = (payload) => {
  const candidates = payload?.candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) {
    return '';
  }

  const parts = candidates[0]?.content?.parts;
  if (!Array.isArray(parts)) {
    return '';
  }

  return parts
    .map((part) => (typeof part?.text === 'string' ? part.text : ''))
    .join('')
    .trim();
};

const mapHttpError = async (response) => {
  let providerMessage = '';
  try {
    const errBody = await response.json();
    providerMessage = errBody?.error?.message || '';
  } catch {
    providerMessage = '';
  }

  if (response.status === 429) {
    return {
      retryable: true,
      error: new AppError(
        'Gemini API rate limit exceeded. Please wait a moment and try again.',
        429
      ),
    };
  }

  const lower = providerMessage.toLowerCase();
  if (
    response.status === 401 ||
    response.status === 403 ||
    (response.status === 400 && (lower.includes('api key') || lower.includes('api_key')))
  ) {
    return {
      retryable: false,
      error: new AppError('Invalid Gemini API key or unauthorized AI request.', 502),
    };
  }

  if (response.status >= 500) {
    return {
      retryable: true,
      error: new AppError('Gemini AI service is temporarily unavailable. Please try again.', 502),
    };
  }

  return {
    retryable: false,
    error: new AppError(
      providerMessage || `Gemini API request failed with status ${response.status}.`,
      502
    ),
  };
};

const normalizeModelName = (model = '') =>
  String(model).trim().replace(/^models\//i, '');

/**
 * Calls Google Gemini with a prompt, enforces JSON-only output, strips code fences,
 * validates the parsed payload, and retries up to maxRetries on transient or format errors.
 * Falls back across configured GEMINI_FALLBACK_MODELS if a model is overloaded/unavailable.
 */
export const generateJsonFromGemini = async ({
  prompt,
  systemInstruction = '',
  validator = null,
  maxRetries = 2,
  timeoutMs = env.geminiTimeoutMs,
  totalBudgetMs = 90000,
  temperature = 0.7,
}) => {
  if (!env.geminiApiKey || !env.geminiModel) {
    throw new AppError(
      'Gemini AI is not configured. Please set GEMINI_API_KEY and GEMINI_MODEL in server/.env.',
      503
    );
  }

  const candidateModels = [
    ...new Set(
      [env.geminiModel, ...(env.geminiFallbackModels || [])]
        .map(normalizeModelName)
        .filter(Boolean)
    ),
  ];

  const requestBody = {
    contents: [
      {
        role: 'user',
        parts: [{ text: `${prompt}${JSON_ONLY_SUFFIX}` }],
      },
    ],
    generationConfig: {
      temperature,
      responseMimeType: 'application/json',
    },
  };

  if (systemInstruction) {
    requestBody.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  let lastError = null;
  const deadline = Date.now() + totalBudgetMs;

  for (let modelIndex = 0; modelIndex < candidateModels.length; modelIndex += 1) {
    const modelName = candidateModels[modelIndex];
    const hasMoreModels = modelIndex < candidateModels.length - 1;
    const endpoint = `${env.geminiApiBaseUrl}/models/${encodeURIComponent(
      modelName
    )}:generateContent`;

    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
      const remainingBudget = deadline - Date.now();
      if (remainingBudget <= 500) {
        throw (
          lastError ||
          new AppError('AI request exceeded total time budget. Please try again.', 504)
        );
      }

      const attemptTimeout = Math.min(timeoutMs, remainingBudget);
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), attemptTimeout);

      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': env.geminiApiKey,
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        });

        if (!response.ok) {
          const mapped = await mapHttpError(response);
          lastError = mapped.error;
          // If a fallback model is configured and this model is unavailable/overloaded/rate-limited, fail over immediately
          if (
            hasMoreModels &&
            (response.status === 503 || response.status === 429 || response.status === 404)
          ) {
            break;
          }
          if (!mapped.retryable) {
            throw mapped.error;
          }
          if (attempt === maxRetries) {
            if (hasMoreModels) {
              break;
            }
            throw mapped.error;
          }
          await sleep(350 * (attempt + 1));
          continue;
        }

        const payload = await response.json();
        const rawText = extractCandidateText(payload);

        if (!rawText) {
          lastError = new AppError('Gemini returned an empty response. Please try again.', 502);
          if (attempt === maxRetries) {
            if (hasMoreModels) {
              break;
            }
            throw lastError;
          }
          await sleep(300 * (attempt + 1));
          continue;
        }

        const cleaned = stripCodeFences(rawText);
        let parsed;
        try {
          parsed = JSON.parse(cleaned);
        } catch {
          lastError = new AppError(
            'Gemini returned malformed JSON output. Please retry.',
            502
          );
          if (attempt === maxRetries) {
            if (hasMoreModels) {
              break;
            }
            throw lastError;
          }
          await sleep(300 * (attempt + 1));
          continue;
        }

        if (typeof validator === 'function') {
          const validated = validator(parsed);
          return validated;
        }

        return parsed;
      } catch (err) {
        if (err.name === 'AbortError') {
          lastError = new AppError(
            'AI request timed out while waiting for Gemini. Please try again.',
            504
          );
          if (hasMoreModels) {
            break;
          }
          if (attempt === maxRetries) {
            throw lastError;
          }
          await sleep(300 * (attempt + 1));
          continue;
        }

        if (err instanceof AppError) {
          lastError = err;
          // Non-retryable client/config errors throw immediately unless fallback model is available for model-level 404/429
          if (err.statusCode === 503 || (err.statusCode === 502 && err.message.includes('API key'))) {
            throw err;
          }
          if (attempt === maxRetries) {
            if (hasMoreModels) {
              break;
            }
            throw err;
          }
          await sleep(300 * (attempt + 1));
          continue;
        }

        lastError = new AppError(`Failed to communicate with Gemini API: ${err.message}`, 502);
        if (attempt === maxRetries) {
          if (hasMoreModels) {
            break;
          }
          throw lastError;
        }
        await sleep(300 * (attempt + 1));
      } finally {
        clearTimeout(timer);
      }
    }
  }

  throw lastError || new AppError('Failed to generate AI response.', 502);
};
