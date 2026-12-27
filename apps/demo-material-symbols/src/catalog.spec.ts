import type { IconifyJSON } from '@iconify/types';
import { describe, expect, it } from 'vitest';

import {
  buildCatalog,
  isHidden,
  resolveVariant,
  visibleIcons,
} from './catalog';

function iconSet(): IconifyJSON {
  return {
    prefix: 'test',
    icons: {
      home: { body: '<path d="M1"/>' },
      'home-outline': { body: '<path d="M2"/>', hidden: false },
      'home-rounded': { body: '<path d="M3"/>' },
      edit: { body: '<path d="M4"/>' },
      'android-camera': { body: '<path d="M5"/>', hidden: true },
      'drive-file-rename-outline': { body: '<path d="M6"/>' },
      'drive-file-rename-outline-rounded': { body: '<path d="M7"/>' },
    },
    aliases: {
      house: { parent: 'home' },
    },
  };
}

describe('catalog', () => {
  const set = iconSet();
  const catalog = buildCatalog(set);

  it('keeps one tile per base and folds aliases into the search text', () => {
    const bases = catalog.icons.map(icon => icon.base);
    expect(bases.filter(base => base === 'home')).toHaveLength(1);
    expect(bases).not.toContain('house');
    const home = catalog.icons.find(icon => icon.base === 'home');
    expect(home?.label).toBe('home');
    expect(home?.search).toContain('house');
  });

  it('keeps a real name that ends in outline when no shorter base exists', () => {
    const found = catalog.icons.find(
      icon => icon.base === 'drive-file-rename-outline',
    );
    expect(found?.label).toBe('drive_file_rename_outline');
    expect(
      catalog.icons.some(icon => icon.base === 'drive-file-rename'),
    ).toBe(false);
  });

  it('resolves outline, falls back when the outline entry is missing, and drops a missing style', () => {
    expect(resolveVariant(catalog.names, 'home', 'outlined', 'outline')).toBe(
      'home-outline',
    );
    expect(resolveVariant(catalog.names, 'edit', 'outlined', 'outline')).toBe(
      'edit',
    );
    expect(resolveVariant(catalog.names, 'edit', 'sharp', 'filled')).toBeNull();
    expect(
      resolveVariant(catalog.names, 'home', 'rounded', 'filled'),
    ).toBe('home-rounded');
  });

  it('matches underscores, hides removed names, and shows them when asked', () => {
    const renamed = visibleIcons(
      catalog,
      set,
      'drive_file_rename',
      'outlined',
      'outline',
      false,
    );
    expect(renamed.map(icon => icon.base)).toEqual([
      'drive-file-rename-outline',
    ]);

    const home = visibleIcons(catalog, set, 'home', 'outlined', 'outline', false);
    expect(home.map(icon => icon.base)).toEqual(['home']);

    const alias = visibleIcons(catalog, set, 'house', 'outlined', 'filled', false);
    expect(alias.map(icon => icon.base)).toEqual(['home']);

    const hidden = visibleIcons(
      catalog,
      set,
      'android_camera',
      'outlined',
      'filled',
      false,
    );
    expect(hidden).toEqual([]);
    expect(isHidden(set, 'android-camera')).toBe(true);

    const shown = visibleIcons(
      catalog,
      set,
      'android_camera',
      'outlined',
      'filled',
      true,
    );
    expect(shown.map(icon => icon.base)).toEqual(['android-camera']);
  });
});
