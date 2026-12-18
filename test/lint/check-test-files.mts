/**
 * Checks that test files can't be added without running, or in JavaScript. Run by `make lint`. Fails when:
 * - a JavaScript file under test/ (.js, .cjs, .mjs) isn't in legacy-js-files.txt, or a listed file is gone.
 *   New test code is TypeScript. When you convert a listed file, remove it from the list.
 * - a spec folder under test/specs isn't in SPEC_ORDER in vitest.config.mts, or the reverse.
 * - a file in a spec's tests/ folder isn't imported by its spec.ts.
 * Only files git tracks or would track are checked, so gitignored local files (like test/support/single.spec.ts) don't count.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const root = join(import.meta.dirname, '..', '..');
const errors: string[] = [];
const report = (title: string, items: string[]) => {
  if (items.length) errors.push(title, ...items.map((item) => `  ${item}`));
};

// javascript files
const listed = readFileSync(join(import.meta.dirname, 'legacy-js-files.txt'), 'utf8')
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith('#'));
const jsFiles = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '--', 'test'], { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter((file) => /\.[cm]?js$/.test(file) && existsSync(join(root, file)));
report(
  'New test code must be TypeScript (see docs/dev-docs/unit-test-writing.md). Not in test/lint/legacy-js-files.txt:',
  jsFiles.filter((file) => !listed.includes(file)),
);
report(
  'Listed in test/lint/legacy-js-files.txt but no longer there, remove them from the list:',
  listed.filter((file) => !jsFiles.includes(file)),
);

// specs and their test cases
const specsDir = join(root, 'test', 'specs');
const specOrder = /const SPEC_ORDER = \[([^\]]*)\]/.exec(readFileSync(join(root, 'vitest.config.mts'), 'utf8'));
if (!specOrder) throw new Error('SPEC_ORDER not found in vitest.config.mts');
const ordered = [...specOrder[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
const specs = readdirSync(specsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name);
report(
  'Spec folders missing from SPEC_ORDER in vitest.config.mts (they would never run):',
  specs.filter((name) => !ordered.includes(name)),
);
report(
  'SPEC_ORDER entries without a test/specs/<name>/spec.ts:',
  ordered.filter((name) => !existsSync(join(specsDir, name, 'spec.ts'))),
);

const unimported: string[] = [];
for (const name of specs) {
  const testsDir = join(specsDir, name, 'tests');
  const specFile = join(specsDir, name, 'spec.ts');
  if (!existsSync(testsDir) || !existsSync(specFile)) continue;
  const spec = readFileSync(specFile, 'utf8');
  for (const file of readdirSync(testsDir)) {
    const base = file.replace(/\.[cm]?[jt]s$/, '');
    const escaped = base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const from = `(\\./|@isrd-isi-edu/ermrestjs/test/specs/${name}/)tests/${escaped}(\\.js)?`;
    if (!new RegExp(`from '${from}'`).test(spec)) unimported.push(`test/specs/${name}/tests/${file}`);
  }
}
report('Test cases not imported by their spec.ts (they would never run):', unimported);

if (errors.length) {
  errors.forEach((line) => console.error(line));
  process.exit(1);
}
