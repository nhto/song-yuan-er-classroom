import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { openRouterHttpHeaderValue } from '../services/openRouter.js';

describe('openRouter HTTP headers', () => {
  it('passes ASCII through unchanged', () => {
    assert.equal(openRouterHttpHeaderValue('sk-or-v1-abc'), 'sk-or-v1-abc');
  });

  it('strips CJK from X-Title-style values', () => {
    const out = openRouterHttpHeaderValue('送元二使安西 AI課堂', 'fallback');
    assert.equal(out, 'AI');
  });

  it('uses fallback when only non-ASCII remains', () => {
    assert.equal(openRouterHttpHeaderValue('送元二', 'Song Yuan Er'), 'Song Yuan Er');
  });
});