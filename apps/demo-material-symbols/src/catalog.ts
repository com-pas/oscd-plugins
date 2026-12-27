import type { IconifyJSON } from '@iconify/types';

const variantSuffixes = [
  'outline-rounded',
  'outline-sharp',
  'outline',
  'rounded',
  'sharp',
] as const;

export type IconStyle = 'outlined' | 'rounded' | 'sharp';
export type IconFill = 'filled' | 'outline';

export interface CatalogIcon {
  base: string;
  label: string;
  search: string;
}

export interface IconCatalog {
  icons: CatalogIcon[];
  names: ReadonlySet<string>;
}

function allNames(set: IconifyJSON): string[] {
  return [...Object.keys(set.icons), ...Object.keys(set.aliases ?? {})];
}

/** Strip a style or fill suffix only when that shorter name exists. */
function baseName(name: string, names: ReadonlySet<string>): string {
  for (const suffix of variantSuffixes) {
    const mark = `-${suffix}`;
    if (!name.endsWith(mark)) continue;
    const base = name.slice(0, -mark.length);
    if (base && names.has(base)) return base;
  }
  return name;
}

function canonicalName(name: string, set: IconifyJSON): string {
  const aliases = set.aliases ?? {};
  const seen = new Set<string>();
  let current = name;
  while (aliases[current]?.parent && !seen.has(current)) {
    seen.add(current);
    current = aliases[current].parent;
  }
  return current;
}

export function buildCatalog(set: IconifyJSON): IconCatalog {
  const names = new Set(allNames(set));
  const groups = new Map<string, string[]>();
  for (const name of names) {
    const base = baseName(canonicalName(name, set), names);
    const group = groups.get(base);
    if (group) group.push(name);
    else groups.set(base, [name]);
  }

  const icons = [...groups.keys()].sort().map(base => ({
    base,
    label: base.split('-').join('_'),
    search: (groups.get(base) ?? [])
      .map(name => name.toLowerCase().split('_').join('-'))
      .join(' '),
  }));
  return { icons, names };
}

export function variantName(
  base: string,
  style: IconStyle,
  fill: IconFill,
): string {
  const styleSuffix =
    style === 'rounded' ? 'rounded' : style === 'sharp' ? 'sharp' : '';
  if (fill === 'outline') {
    return styleSuffix ? `${base}-outline-${styleSuffix}` : `${base}-outline`;
  }
  return styleSuffix ? `${base}-${styleSuffix}` : base;
}

/** Exact combination, or the same style without `-outline` when that entry is missing. */
export function resolveVariant(
  names: ReadonlySet<string>,
  base: string,
  style: IconStyle,
  fill: IconFill,
): string | null {
  const exact = variantName(base, style, fill);
  if (names.has(exact)) return exact;
  if (fill === 'outline') {
    const fallback = variantName(base, style, 'filled');
    if (names.has(fallback)) return fallback;
  }
  return null;
}

export function isHidden(set: IconifyJSON, name: string): boolean {
  const seen = new Set<string>();
  let current = name;
  while (!seen.has(current)) {
    seen.add(current);
    const icon = set.icons[current];
    if (icon) return icon.hidden === true;
    const alias = set.aliases?.[current];
    if (!alias) return false;
    if (alias.hidden) return true;
    current = alias.parent;
  }
  return false;
}

export function visibleIcons(
  catalog: IconCatalog,
  set: IconifyJSON,
  query: string,
  style: IconStyle,
  fill: IconFill,
  showRemoved: boolean,
): CatalogIcon[] {
  const needle = query.trim().toLowerCase().split('_').join('-');
  const result: CatalogIcon[] = [];
  for (const icon of catalog.icons) {
    if (needle && !icon.search.includes(needle)) continue;
    const name = resolveVariant(catalog.names, icon.base, style, fill);
    if (!name) continue;
    if (!showRemoved && isHidden(set, name)) continue;
    result.push(icon);
  }
  return result;
}
