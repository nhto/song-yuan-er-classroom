import {
  buildQuatrainSystemPrompt,
  buildQuatrainUserPrompt,
  extractLines,
  softFixLines,
  validateQuatrain,
  wishKeywords,
} from '../../workers/classroom-api/src/poem.js';
import { openRouterChat } from './openRouter.js';

/**
 * @param {{ message: string, itemName: string, toName?: string, reference?: string }} input
 */
export async function generateQuatrainViaOpenRouter(input) {
  const message = String(input.message || '').trim();
  const itemName = String(input.itemName || '').trim();
  const toName = String(input.toName || '').trim();
  const reference = String(input.reference || '送元二使安西').trim();

  const raw = await openRouterChat({
    system: buildQuatrainSystemPrompt(),
    user: buildQuatrainUserPrompt({ message, itemName, toName }),
  });

  let lines = extractLines(raw);
  if (lines) {
    const soft = softFixLines(lines);
    const v = validateQuatrain(soft);
    lines = v.ok ? soft : lines;
  }

  if (!lines || lines.length !== 4) {
    const err = new Error('ai_parse_failed');
    err.code = 'ai_parse_failed';
    throw err;
  }

  return {
    lines,
    keywords: wishKeywords(message),
    rhymeNote: '偶句末字盡量同韻；可於畫面上逐句修改',
    reference,
  };
}