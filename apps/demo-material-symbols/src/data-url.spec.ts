import type { IconifyJSON } from '@iconify/types';
import { describe, expect, it } from 'vitest';

import { iconSvg, svgDataUrl } from './data-url';

const set = {
  prefix: 'test',
  width: 24,
  height: 24,
  icons: {
    edit: { body: '<path fill="currentColor" d="M1 1"/>' },
  },
} as IconifyJSON;

describe('data url', () => {
  const svg = iconSvg(set, 'edit');

  it('builds an svg that keeps currentColor', () => {
    expect(svg).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svg).toContain('currentColor');
    expect(svg).toContain('viewBox="0 0 24 24"');
  });

  it('percent-encodes by default and base64-encodes when asked', () => {
    expect(svg).toBeTruthy();
    const text = svg ?? '';
    const plain = svgDataUrl(text, false);
    const encoded = svgDataUrl(text, true);
    expect(plain.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    expect(plain).not.toContain(';base64');
    expect(decodeURIComponent(plain.slice(plain.indexOf(',') + 1))).toBe(text);
    expect(encoded.startsWith('data:image/svg+xml;base64,')).toBe(true);
    expect(atob(encoded.slice(encoded.indexOf(',') + 1))).toBe(text);
  });
});
