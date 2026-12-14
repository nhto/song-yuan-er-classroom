import { cloudflareGiftStoreEnabled } from './config.js';
import { proxyToWorker } from './cloudflareProxy.js';
import { resolveLocalGiftCardsForPrint } from './localGiftStore.js';

/**
 * Load gift cards for PDF / JPEG export (teacher or admin).
 * @param {string} sessionId
 * @param {string[]} [ids]
 */
export async function loadGiftCardsForExport(sessionId, ids) {
  const idList = Array.isArray(ids) ? ids.map(String) : [];
  if (cloudflareGiftStoreEnabled()) {
    const list = await proxyToWorker({
      path: `/api/sessions/${encodeURIComponent(sessionId)}/gift-cards`,
      method: 'GET',
      role: 'teacher',
      sessionId,
      timeoutMs: 15000,
    });
    if (list.status >= 400) {
      return { error: list.data, status: list.status };
    }
    let cards = list.data?.giftCards || [];
    if (idList.length) {
      const idSet = new Set(idList);
      cards = cards.filter((c) => idSet.has(c.id));
    }
    return { cards };
  }
  return {
    cards: resolveLocalGiftCardsForPrint(sessionId, idList.length ? idList : undefined),
  };
}