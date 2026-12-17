/**
 * New test code is TypeScript: fails when a JavaScript file under test/ is not in legacy-js-files.txt.
 * When you convert a listed file to TypeScript, remove it from the list (the check also fails on listed files that are gone).
 * Run by `make lint`.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = join(import.meta.dirname, '..', '..');
const listed = new Set(
  readFileSync(join(import.meta.dirname, 'legacy-js-files.txt'), 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#')),
);

const found: string[] = [];
const walk = (dir: string) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    // files the upload tests generate while they run
    if (entry.isDirectory() && path.endsWith(join('upload', 'files'))) continue;
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith('.js')) found.push(relative(root, path).split(sep).join('/'));
  }
};
walk(join(root, 'test'));

const added = found.filter((file) => !listed.has(file));
const gone = [...listed].filter((file) => !found.includes(file));
if (added.length) {
  console.error('New test code must be TypeScript (see docs/dev-docs/unit-test-writing.md). Not in test/lint/legacy-js-files.txt:');
  added.forEach((file) => console.error(`  ${file}`));
}
if (gone.length) {
  console.error('Listed in test/lint/legacy-js-files.txt but no longer there, remove them from the list:');
  gone.forEach((file) => console.error(`  ${file}`));
}
process.exit(added.length || gone.length ? 1 : 0);
