/** Feature flags and Cloudflare Worker proxy config. */

export function useCloudflareAi() {
  const raw = String(process.env.USE_CLOUDFLARE_AI ?? '0').trim().toLowerCase();
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on';
}

export function classroomAiBase() {
  return String(process.env.CLASSROOM_AI_BASE || '')
    .trim()
    .replace(/\/$/, '');
}

export function classroomAiServiceToken() {
  return String(process.env.CLASSROOM_AI_SERVICE_TOKEN || '').trim();
}

export function cloudflareProxyEnabled() {
  return useCloudflareAi() && Boolean(classroomAiBase()) && Boolean(classroomAiServiceToken());
}

export function openRouterApiKey() {
  let raw = String(process.env.OPENROUTER_API_KEY || '').trim();
  if (
    (raw.startsWith('"') && raw.endsWith('"')) ||
    (raw.startsWith("'") && raw.endsWith("'"))
  ) {
    raw = raw.slice(1, -1).trim();
  }
  return raw;
}

export function openRouterTextModel() {
  return String(
    process.env.OPENROUTER_TEXT_MODEL || 'deepseek/deepseek-v4.1-flash-1017',
  ).trim();
}

export function openRouterImageModel() {
  return String(
    process.env.OPENROUTER_IMAGE_MODEL || 'bytedance-seed/seedream-5-5',
  ).trim();
}

export function openRouterBaseUrl() {
  return String(process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1')
    .trim()
    .replace(/\/$/, '');
}

/** Shown on openrouter.ai activity; optional. */
export function openRouterHttpReferer() {
  return String(process.env.OPENROUTER_HTTP_REFERER || process.env.PUBLIC_URL || '').trim();
}

export function openRouterAppTitle() {
  return String(process.env.OPENROUTER_APP_TITLE || '送元二使安西 AI課堂').trim();
}

/**
 * OpenRouter routing hint: throughput (fast) | price | latency
 * @see https://openrouter.ai/docs/guides/routing/provider-selection
 */
export function openRouterProviderSort() {
  const raw = String(process.env.OPENROUTER_PROVIDER_SORT || 'throughput').trim().toLowerCase();
  if (raw === 'price' || raw === 'latency' || raw === 'throughput') return raw;
  return 'throughput';
}

export function openRouterQuatrainEnabled() {
  return Boolean(openRouterApiKey());
}

export function openRouterIllustrationEnabled() {
  return Boolean(openRouterApiKey());
}
