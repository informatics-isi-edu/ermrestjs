/**
 * Compares the parity data of two runs of the suite (written by test/setup/parity.ts, or test/parity/jasmine-reporter.cts
 * for a jasmine run): node test/parity/compare.mts <base dir> <branch dir>
 *
 * Tests are matched by name, in run order. A test that exists in only one run is listed as added or removed. A matched
 * test must have the same result (pass, fail, skip) and the same number of assertions. Exits 1 on any difference.
 * Only specs under test/specs are compared (the setup project's own tests exist only on the vitest side).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type ParityTest = { name: string; state: 'pass' | 'fail' | 'skip'; assertions: number | null };
type ParityFile = { file: string; finishedAt: number; durationMs: number; hookFailures: number; tests: ParityTest[] };
type Run = { tests: ParityTest[]; durationMs: number; hookFailures: number };

const load = (dir: string): Run => {
  const files: ParityFile[] = readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(readFileSync(join(dir, name), 'utf8')) as ParityFile)
    .filter((data) => data.file === 'jasmine' || data.file.startsWith('test/specs/'))
    .sort((a, b) => a.finishedAt - b.finishedAt);
  if (files.length === 0) throw new Error(`no parity data in ${dir}`);
  return {
    tests: files.flatMap((data) => data.tests),
    durationMs: files.reduce((sum, data) => sum + data.durationMs, 0),
    hookFailures: files.reduce((sum, data) => sum + data.hookFailures, 0),
  };
};

// longest common subsequence of the two name lists, so an added or removed test doesn't shift every later match
const align = (a: string[], b: string[]): Array<[number, number]> => {
  const width = b.length + 1;
  const lengths = new Uint32Array((a.length + 1) * width);
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      lengths[i * width + j] =
        a[i] === b[j] ? lengths[(i + 1) * width + j + 1] + 1 : Math.max(lengths[(i + 1) * width + j], lengths[i * width + j + 1]);
    }
  }
  const pairs: Array<[number, number]> = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) pairs.push([i++, j++]);
    else if (lengths[(i + 1) * width + j] >= lengths[i * width + j + 1]) i++;
    else j++;
  }
  return pairs;
};

const [baseDir, branchDir] = process.argv.slice(2);
if (!baseDir || !branchDir) {
  console.error('usage: node test/parity/compare.mts <base dir> <branch dir>');
  process.exit(2);
}
const base = load(baseDir);
const branch = load(branchDir);

const pairs = align(
  base.tests.map((t) => t.name),
  branch.tests.map((t) => t.name),
);
const matchedBase = new Set(pairs.map(([i]) => i));
const matchedBranch = new Set(pairs.map(([, j]) => j));
const removed = base.tests.filter((_, i) => !matchedBase.has(i));
const added = branch.tests.filter((_, j) => !matchedBranch.has(j));
const changed = pairs
  .map(([i, j]) => [base.tests[i], branch.tests[j]] as const)
  .filter(([b, n]) => b.state !== n.state || b.assertions !== n.assertions);

const lines: string[] = [];
const summary = (run: Run) =>
  `${run.tests.length} tests (${run.tests.filter((t) => t.state === 'pass').length} passed, ` +
  `${run.tests.filter((t) => t.state === 'fail').length} failed, ${run.tests.filter((t) => t.state === 'skip').length} skipped), ` +
  `${run.hookFailures} hook failures, ${(run.durationMs / 1000).toFixed(1)}s`;
lines.push(`base:   ${summary(base)}`, `branch: ${summary(branch)}`, '');
const describe = (t: ParityTest) => `${t.state}, ${t.assertions ?? '-'} assertions`;
if (changed.length)
  lines.push(`changed (${changed.length}):`, ...changed.map(([b, n]) => `  ${n.name}\n    base: ${describe(b)} | branch: ${describe(n)}`), '');
if (removed.length) lines.push(`only in base (${removed.length}):`, ...removed.map((t) => `  ${t.name}`), '');
if (added.length) lines.push(`only in branch (${added.length}):`, ...added.map((t) => `  ${t.name}`), '');
const same = changed.length === 0 && removed.length === 0 && added.length === 0 && base.hookFailures === branch.hookFailures;
lines.push(same ? 'No differences.' : 'Differences found.');
console.log(lines.join('\n'));
process.exit(same ? 0 : 1);
