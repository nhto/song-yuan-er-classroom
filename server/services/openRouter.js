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

function openRouterHeaders() {
  const headers = {
    Authorization: `Bearer ${openRouterApiKey()}`,
    'Content-Type': 'application/json',
  };
  const referer = openRouterHttpReferer();
  if (referer) headers['HTTP-Referer'] = referer;
  const title = openRouterAppTitle();
  if (title) headers['X-Title'] = title;
  return headers;
}

/**
 * @param {unknown} data
 * @returns {string | null}
 */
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

  const basePayload = {
    model: openRouterTextModel(),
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

  let { res, data } = await call({ ...basePayload, response_format: { type: 'json_object' } });
  if (!res.ok && res.status === 400) {
    const hint = JSON.stringify(data?.error || data || '');
    if (hint.includes('response_format') || hint.includes('json_object')) {
      ({ res, data } = await call(basePayload));
    }
  }

  if (!res.ok) {
    const msg =
      (data && (data.error?.message || data.error)) ||
      res.statusText ||
      'openrouter_request_failed';
    const err = new Error(String(msg));
    err.status = res.status;
    err.data = data;
    throw err;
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
export async function openRouterGenerateImage(opts) {
  if (!openRouterApiKey()) {
    throw new Error('openrouter_not_configured');
  }
  const prompt = String(opts.prompt || '').trim();
  if (!prompt) throw new Error('prompt_required');

  const headers = openRouterHeaders();
  const provider = { sort: openRouterProviderSort() };
  const base = {
    model: openRouterImageModel(),
    messages: [{ role: 'user', content: prompt }],
    provider,
  };

  const attempts = [
    { ...base, modalities: ['image', 'text'] },
    { ...base, modalities: ['image'] },
    base,
  ];

  let lastErr = null;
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
    if (res.status !== 400) break;
  }
  throw lastErr || new Error('openrouter_image_failed');
}