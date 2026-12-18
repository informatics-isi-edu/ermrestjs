/**
 * Parity data for comparing two runs of the suite (see .github/workflows/unit-test-parity.yml and test/parity/compare.mts).
 * Only active when ERMRESTJS_PARITY_OUT is set: for each test it records the result and the number of top-level `expect`
 * calls, and writes one JSON file per spec into that folder. beforeEach/afterEach assertions count toward the test and
 * beforeAll/afterAll ones separately, like jasmine did. Tests must use the global `expect` for this to see them.
 * Remove once no JS test case is left.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterAll, afterEach, type RunnerTask } from 'vitest';
import { currentHook } from '@isrd-isi-edu/ermrestjs/test/setup/jasmine-to-vitest';

declare module 'vitest' {
  interface TaskMeta {
    parityAssertions?: number;
  }
}

export type ParityTest = { name: string; state: 'pass' | 'fail' | 'skip'; assertions: number | null };
export type ParityFile = { file: string; finishedAt: number; durationMs: number; hookFailures: number; tests: ParityTest[] };

const outDir = process.env.ERMRESTJS_PARITY_OUT;

if (outDir) {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const g = globalThis as any;
  const prevExpect = g.expect;
  const startedAt = Date.now();
  let testAssertions = 0;

  g.expect = Object.assign((actual: unknown, message?: string) => {
    if (currentHook() !== 'all') testAssertions++;
    return prevExpect(actual, message);
  }, prevExpect);

  afterEach(({ task }) => {
    task.meta.parityAssertions = testAssertions;
    testAssertions = 0;
  });

  // eslint-disable-next-line no-empty-pattern
  afterAll(({}, suite) => {
    const tests: ParityTest[] = [];
    let hookFailures = 0;
    const walk = (task: RunnerTask, path: string[]) => {
      if (task.type === 'suite') {
        if (task.result?.state === 'fail' && (task.result.errors || []).length > 0) hookFailures++;
        task.tasks.forEach((child) => walk(child, task.name ? [...path, task.name] : path));
        return;
      }
      const skipped = task.mode === 'skip' || task.mode === 'todo' || task.result?.state === 'skip';
      tests.push({
        name: [...path, task.name].join(' > '),
        state: skipped ? 'skip' : task.result?.state === 'pass' ? 'pass' : 'fail',
        assertions: skipped ? null : (task.meta.parityAssertions ?? 0),
      });
    };
    suite.tasks.forEach((task) => walk(task, []));

    const file = relative(process.cwd(), suite.file.filepath);
    const data: ParityFile = { file, finishedAt: Date.now(), durationMs: Date.now() - startedAt, hookFailures, tests };
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, file.replace(/[\\/]/g, '__') + '.json'), JSON.stringify(data, null, 1));
  });
}
