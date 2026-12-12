import { openRouterGenerateImage } from './openRouter.js';
import { persistAiArtImage } from './aiArtPersist.js';

/**
 * @param {{ itemName: string, style?: string, sessionId: string, studentId?: string }} opts
 * @returns {Promise<string>} same-origin `/uploads/ai-art/...` URL
 */
export async function generateIllustrationViaOpenRouter(opts) {
  const itemName = String(opts.itemName || '').trim();
  const style = String(opts.style || 'guofeng_watercolor_picturebook');
  const subject = itemName.replace(/["\\]/g, '').slice(0, 40);
  const prompt = [
    `Delicate Chinese guofeng watercolor still-life illustration of: ${subject}.`,
    'Rice-paper texture, soft ink-wash edges, warm earthy palette, gentle side light,',
    'single object centered, generous empty background, picture-book quality,',
    'no people, no faces, no text, no letters, no logo, no watermark, no frame.',
    style === 'guofeng_watercolor_picturebook' ? 'Children book illustration style.' : '',
  ].filter(Boolean).join(' ');

  const generated = await openRouterGenerateImage({ prompt });
  return persistAiArtImage({
    sessionId: opts.sessionId,
    studentId: opts.studentId,
    sourceUrl: generated,
  });
}