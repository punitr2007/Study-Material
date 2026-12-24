import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DRIVE_COPIES, PREVIEW_LIMIT, previewUrl } from '../src/lib/preview.ts';

const { documents } = JSON.parse(readFileSync(new URL('../public/catalog.json', import.meta.url), 'utf8'));

test('files that jsDelivr refuses open from Google Drive or not at all', () => {
  for (const d of documents) {
    const url = previewUrl(d);
    if (d.size_bytes <= PREVIEW_LIMIT) assert.equal(url, d.preview_url);
    else assert.ok(url === null || url.startsWith('https://drive.google.com/file/d/'), d.relative_path);
  }
  const large = new Set(documents.filter((d: any) => d.size_bytes > PREVIEW_LIMIT).map((d: any) => d.relative_path));
  for (const path of Object.keys(DRIVE_COPIES)) assert.ok(large.has(path), `${path} is gone or small now`);
});
