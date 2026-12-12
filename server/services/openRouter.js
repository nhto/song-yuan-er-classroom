import {
  openRouterApiKey,
  openRouterAppTitle,
  openRouterBaseUrl,
  openRouterHttpReferer,
  openRouterProviderSort,
  openRouterQuatrainEnabled,
  openRouterTextModel,
} from './config.js';

export { openRouterQuatrainEnabled };

/**
 * @param {{ system: string, user: string, maxTokens?: number, temperature?: number }} opts
 * @returns {Promise<string>}
 */
export async function openRouterChat(opts) {
  const key = openRouterApiKey();
  if (!key) {
    throw new Error('openrouter_not_configured');
  }

  const headers = {
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  };
  const referer = openRouterHttpReferer();
  if (referer) headers['HTTP-Referer'] = referer;
  const title = openRouterAppTitle();
  if (title) headers['X-Title'] = title;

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