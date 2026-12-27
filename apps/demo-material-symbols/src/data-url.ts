import type { IconifyJSON } from '@iconify/types';
import { getIconData, iconToSVG } from '@iconify/utils';

export function iconSvg(set: IconifyJSON, name: string): string | null {
  const data = getIconData(set, name);
  if (!data) return null;
  const built = iconToSVG(data);
  const attrs = Object.entries(built.attributes)
    .filter((entry): entry is [string, string] => entry[1] !== undefined)
    .map(([key, value]) => `${key}="${value}"`)
    .join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" ${attrs}>${built.body}</svg>`;
}

export function svgDataUrl(svg: string, base64: boolean): string {
  if (!base64) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
  const bytes = new TextEncoder().encode(svg);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}
