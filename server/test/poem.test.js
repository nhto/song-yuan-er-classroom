import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  countHan,
  extractLines,
  softFixLines,
  validateQuatrain,
  normalizePoemLine,
} from '../../workers/classroom-api/src/poem.js';

describe('quatrain post-process', () => {
  it('counts Han characters', () => {
    assert.equal(countHan('渭城朝雨浥輕塵'), 7);
    assert.equal(countHan('hello'), 0);
  });

  it('normalizes punctuation and numbering', () => {
    assert.equal(normalizePoemLine('1. 渭城朝雨浥輕塵。'), '渭城朝雨浥輕塵');
  });

  it('extracts lines from JSON blob', () => {
    const raw = 'Here you go:\n{"lines":["渭城朝雨浥輕塵","客舍青青柳色新","勸君更盡一杯酒","西出陽關無故人"]}';
    const lines = extractLines(raw);
    assert.ok(lines);
    assert.equal(lines.length, 4);
    assert.equal(lines[0], '渭城朝雨浥輕塵');
  });

  it('validates exactly seven Han chars per line', () => {
    const good = ['渭城朝雨浥輕塵', '客舍青青柳色新', '勸君更盡一杯酒', '西出陽關無故人'];
    assert.equal(validateQuatrain(good).ok, true);
    assert.equal(validateQuatrain(['太短', '客舍青青柳色新', '勸君更盡一杯酒', '西出陽關無故人']).ok, false);
  });

  it('soft-fixes near-miss lengths', () => {
    const fixed = softFixLines(['渭城朝雨浥輕', '客舍青青柳色新啊', '勸君更盡一杯酒', '西出陽關無故人']);
    assert.equal(fixed.every((l) => countHan(l) === 7), true);
  });
});
