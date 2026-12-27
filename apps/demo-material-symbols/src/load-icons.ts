import type { IconifyJSON } from '@iconify/types';

let iconsPromise: Promise<IconifyJSON> | undefined;

export function loadIconSet(): Promise<IconifyJSON> {
  iconsPromise ??= import('@iconify-json/material-symbols/icons.json')
    .then(loaded => {
      const set = loaded.default;
      if (!set?.icons) throw new Error('Material Symbols icon set is missing');
      return set;
    })
    .catch(error => {
      iconsPromise = undefined;
      throw error;
    });
  return iconsPromise;
}
