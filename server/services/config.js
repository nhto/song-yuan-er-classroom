/** Feature flags and Cloudflare Worker proxy config. */

function envFlagOn(name, defaultValue = '0') {
  const raw = String(process.env[name] ?? defaultValue).trim().toLowerCase();
  return raw === '1' || raw === 'true' || raw === 'yes' || raw === 'on';
}

/** Workers AI for poems/illustrations (optional; OpenRouter is the default generator). */
export function useCloudflareAi() {
  return envFlagOn('USE_CLOUDFLARE_AI');
}

/**
 * Persist gift cards (贈言卡) in Cloudflare D1 via the Worker.
 * Independent of USE_CLOUDFLARE_AI — enabling gift storage does not turn on Workers AI.
 */
export function useCloudflareGiftStore() {
  return envFlagOn('USE_CLOUDFLARE_GIFT_STORE');
}

export function classroomAiBase() {
  return String(process.env.CLASSROOM_AI_BASE || '')
    .trim()
    .replace(/\/$/, '');
}

export function classroomAiServiceToken() {
  return String(process.env.CLASSROOM_AI_SERVICE_TOKEN || '').trim();
}

/** Worker origin + service token are set (shared by AI proxy and gift store). */
export function classroomWorkerConfigured() {
  return Boolean(classroomAiBase()) && Boolean(classroomAiServiceToken());
}

/** Route AI generation to Workers AI (not used when OpenRouter is the generator). */
export function cloudflareProxyEnabled() {
  return useCloudflareAi() && classroomWorkerConfigured();
}

/** Route gift-card CRUD / report count to D1 via the Worker; otherwise in-memory. */
export function cloudflareGiftStoreEnabled() {
  return useCloudflareGiftStore() && classroomWorkerConfigured();
}

/** Passkey for /admin and /api/admin (override via ADMIN_PASSKEY in production). */
export function adminPasskey() {
  return String(process.env.ADMIN_PASSKEY || 'bubulovebb').trim();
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
    process.env.OPENROUTER_IMAGE_MODEL || 'recraft/recraft-v4.1-flash-v2',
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
  return String(process.env.OPENROUTER_APP_TITLE || 'Song Yuan Er AI Classroom').trim();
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
