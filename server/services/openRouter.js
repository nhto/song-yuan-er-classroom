import {
  openRouterApiKey,
  openRouterAppTitle,
  openRouterBaseUrl,
  openRouterHttpReferer,
  openRouterImageModel,
  openRouterProviderSort,
  openRouterQuatrainEnabled,
  openRouterTextModel,
} from './config.js';

export { openRouterQuatrainEnabled };

/** Node fetch header values must be ISO-8859-1 (ByteString); strip CJK etc. */
export function openRouterHttpHeaderValue(value, fallback = '') {
  const s = String(value ?? '').trim();
  if (!s) return fallback;
  if (/^[\u0000-\u00FF]*$/.test(s)) return s;
  const ascii = s.replace(/[^\x20-\x7E]/g, '').trim();
  return ascii || fallback;
}

function openRouterHeaders() {
  const key = openRouterApiKey();
  const headers = {
    Authorization: `Bearer ${openRouterHttpHeaderValue(key)}`,
    'Content-Type': 'application/json',
  };
  const referer = openRouterHttpHeaderValue(openRouterHttpReferer());
  if (referer) headers['HTTP-Referer'] = referer;
  const title = openRouterHttpHeaderValue(openRouterAppTitle(), 'Song Yuan Er AI Classroom');
  if (title) headers['X-Title'] = title;
  return headers;
}

/**
 * @param {unknown} data
 * @returns {string | null}
 */
const GEMINI_IMAGE_TEXT_MODELS = new Set([
  'google/gemini-2.5-flash-image',
  'google/gemini-3-pro-image-preview',
  'google/gemini-3.1-flash-image-preview',
]);

export function modalitiesForImageModel(modelId) {
  const id = String(modelId || '').trim();
  return GEMINI_IMAGE_TEXT_MODELS.has(id) ? ['image', 'text'] : ['image'];
}

export function extractImageUrlFromOpenRouterResponse(data) {
  const msg = data?.choices?.[0]?.message;
  if (!msg) return null;
  const images = msg.images;
  if (Array.isArray(images)) {
    for (const im of images) {
      const url = im?.image_url?.url || im?.url;
      if (typeof url === 'string' && url.trim()) return url.trim();
    }
  }
  const content = msg.content;
  if (Array.isArray(content)) {
    for (const part of content) {
      if (part?.type === 'image_url' && typeof part.image_url?.url === 'string') {
        return part.image_url.url.trim();
      }
    }
  }
  if (typeof content === 'string' && content.trim().startsWith('data:image/')) {
    return content.trim();
  }
  return null;
}

/**
 * @param {{ system: string, user: string, maxTokens?: number, temperature?: number }} opts
 * @returns {Promise<string>}
 */
export async function openRouterChat(opts) {
  const key = openRouterApiKey();
  if (!key) {
    throw new Error('openrouter_not_configured');
  }

  const headers = openRouterHeaders();

  const model = openRouterTextModel();
  const basePayload = {
    model,
    messages: [
      { role: 'system', content: opts.system },
      { role: 'user', content: opts.user },
    ],
    max_tokens: opts.maxTokens ?? 256,
    temperature: opts.temperature ?? 0.7,
    provider: {
      sort: openRouterProviderSort(),
    },
  };

  async function call(payload) {
    const res = await fetch(`${openRouterBaseUrl()}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { res, data };
  }

  const attempts = [];
  const supportsJsonMode = !/deepseek/i.test(model);
  if (supportsJsonMode) {
    attempts.push({ ...basePayload, response_format: { type: 'json_object' } });
  }
  attempts.push({ ...basePayload });
  attempts.push({
    model: basePayload.model,
    messages: basePayload.messages,
    max_tokens: basePayload.max_tokens,
    temperature: basePayload.temperature,
  });

  let res = null;
  let data = null;
  let lastErr = null;
  for (const payload of attempts) {
    ({ res, data } = await call(payload));
    if (res.ok) break;
    const msg =
      (data && (data.error?.message || data.error)) ||
      res.statusText ||
      'openrouter_request_failed';
    lastErr = new Error(String(msg));
    lastErr.status = res.status;
    lastErr.data = data;
    if (res.status !== 400 && res.status !== 402 && res.status !== 404) break;
  }

  if (!res?.ok) {
    throw lastErr || new Error('openrouter_request_failed');
  }

  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('openrouter_empty_response');
  }
  return content.trim();
}

/**
 * @param {{ prompt: string }} opts
 * @returns {Promise<string>} data: or https image URL
 */
async function openRouterGenerateImageViaImagesApi(prompt, model) {
  const headers = openRouterHeaders();
  const body = {
    model,
    prompt,
    response_format: 'b64_json',
    provider: { sort: openRouterProviderSort() },
  };
  const res = await fetch(`${openRouterBaseUrl()}/images`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      (data && (data.error?.message || data.error)) ||
      res.statusText ||
      'openrouter_images_failed';
    const err = new Error(String(msg));
    err.status = res.status;
    err.data = data;
    throw err;
  }
  const row = Array.isArray(data?.data) ? data.data[0] : null;
  if (row?.b64_json && typeof row.b64_json === 'string') {
    return `data:image/png;base64,${row.b64_json}`;
  }
  if (row?.url && typeof row.url === 'string') return row.url.trim();
  throw new Error('openrouter_empty_image');
}

export async function openRouterGenerateImage(opts) {
  if (!openRouterApiKey()) {
    throw new Error('openrouter_not_configured');
  }
  const prompt = String(opts.prompt || '').trim();
  if (!prompt) throw new Error('prompt_required');

  const model = openRouterImageModel();
  const headers = openRouterHeaders();
  const provider = { sort: openRouterProviderSort() };
  const modalities = modalitiesForImageModel(model);

  let lastErr = null;

  try {
    return await openRouterGenerateImageViaImagesApi(prompt, model);
  } catch (err) {
    lastErr = err;
    if (err?.status && err.status !== 400 && err.status !== 404) {
      /* try chat completions below */
    }
  }

  const base = {
    model,
    messages: [{ role: 'user', content: prompt }],
    provider,
    modalities,
  };

  const attempts = [
    base,
    { ...base, modalities: ['image'] },
    { model, messages: base.messages, provider },
  ];

  for (const payload of attempts) {
    const res = await fetch(`${openRouterBaseUrl()}/chat/completions`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    const imageUrl = extractImageUrlFromOpenRouterResponse(data);
    if (res.ok && imageUrl) return imageUrl;
    if (res.ok && !imageUrl) {
      lastErr = new Error('openrouter_empty_image');
      continue;
    }
    const msg =
      (data && (data.error?.message || data.error)) ||
      res.statusText ||
      'openrouter_request_failed';
    lastErr = new Error(String(msg));
    lastErr.status = res.status;
    lastErr.data = data;
    if (res.status !== 400 && res.status !== 404) break;
  }
  throw lastErr || new Error('openrouter_image_failed');
}