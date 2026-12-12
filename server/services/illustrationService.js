import { openRouterGenerateImage } from './openRouter.js';

/**
 * @param {{ itemName: string, style?: string }} opts
 * @returns {Promise<string>}
 */
export async function generateIllustrationViaOpenRouter(opts) {
  const itemName = String(opts.itemName || '').trim();
  const style = String(opts.style || 'guofeng_watercolor_picturebook');
  const prompt = [
    'Traditional Chinese guofeng watercolor picture-book illustration,',
    'soft Xuan paper texture, gentle washes, ample white space, elegant and calm,',
    `single centered object: ${itemName},`,
    'no text, no watermark, no signature, no people, soft studio lighting,',
    style === 'guofeng_watercolor_picturebook' ? 'children picture book style' : style,
  ].join(' ');

  return openRouterGenerateImage({ prompt });
}