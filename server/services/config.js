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
