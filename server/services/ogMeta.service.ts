// Builds per-URL Open Graph tags over the built index.html, so shared
// palette links preview as the palette itself and everything else
// previews as the app screenshot.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { config } from '../configs/config.js';
import { findPaletteByIdKey } from '../models/palette.model.js';
import { parsePaletteParam } from '../utils/ogImage.util.js';

interface OgTags {
  title: string;
  description: string;
  image: string;
}

const DEFAULT_TITLE = 'Raangi — Find your next favorite color';
const DEFAULT_DESCRIPTION =
  'Raangi is a free public color library. Generate palettes, add colors for everyone to use, and share your color taste on your profile.';

let cachedIndexHtml: string | null = null;

function indexHtml(): string {
  if (cachedIndexHtml === null) {
    cachedIndexHtml = readFileSync(join(config.paths.clientDist, 'index.html'), 'utf8');
  }
  return cachedIndexHtml;
}

function escapeAttr(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function replaceTag(html: string, property: string, content: string): string {
  return html.replace(
    new RegExp(`(<meta property="${property}" content=")[^"]*(")`),
    (_match, before: string, after: string) => before + escapeAttr(content) + after
  );
}

function savedPaletteTags(id: string, base: string): OgTags | null {
  if (!/^\d+$/.test(id)) return null;
  const row = findPaletteByIdKey(id);
  if (!row) return null;
  const colors = JSON.parse(row.colors) as string[];
  return {
    title: `${row.name} — a color palette on Raangi`,
    description:
      row.description || `${colors.length} colors: ${colors.map((color) => '#' + color).join(' · ')}`,
    image: `${base}/og/palette/${row.id}.png`,
  };
}

function generatorTags(param: string, base: string): OgTags | null {
  const colors = parsePaletteParam(param);
  if (!colors) return null;
  return {
    title: `${colors.length} colors — a palette mixed on Raangi`,
    description: colors.map((color) => '#' + color).join(' · '),
    image: `${base}/og/palette.png?p=${colors.map((color) => color.toLowerCase()).join('-')}`,
  };
}

function tagsFor(pathname: string, query: URLSearchParams, base: string): OgTags {
  if (pathname === '/palettes') {
    const id = query.get('palette');
    if (id) {
      const tags = savedPaletteTags(id, base);
      if (tags) return tags;
    }
  }
  if (pathname === '/generator') {
    const param = query.get('p');
    if (param) {
      const tags = generatorTags(param, base);
      if (tags) return tags;
    }
  }
  return { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, image: `${base}/og-app.jpg` };
}

export function indexHtmlWithOg(base: string, url: string, pathname: string, search: string): string {
  const tags = tagsFor(pathname, new URLSearchParams(search), base);
  let html = indexHtml();
  html = replaceTag(html, 'og:title', tags.title);
  html = replaceTag(html, 'og:description', tags.description);
  html = replaceTag(html, 'og:image', tags.image);
  html = replaceTag(html, 'og:url', url);
  return html;
}
