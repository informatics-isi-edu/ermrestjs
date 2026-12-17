/**
 * Parity data from a jasmine run, in the same shape test/setup/parity.ts writes for vitest. Only needed while the
 * comparison base still runs jasmine (step 1 of the vitest migration); remove once master runs vitest.
 *
 * Preload it into the jasmine runner of the base checkout:
 *   ERMRESTJS_PARITY_OUT=<dir> node -r <this file> test/jasmine-runner.js
 * It adds a reporter to every Jasmine instance before it runs, and writes <dir>/jasmine.json.
 */
/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-require-imports */
const { mkdirSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

type ParityTest = { name: string; state: 'pass' | 'fail' | 'skip'; assertions: number | null };

const outDir = process.env.ERMRESTJS_PARITY_OUT;
if (!outDir) throw new Error('ERMRESTJS_PARITY_OUT is not set');

// the jasmine package of the checkout being run
const Jasmine = require(require.resolve('jasmine', { paths: [process.cwd()] }));

const tests: ParityTest[] = [];
const suites: string[] = [];
let hookFailures = 0;

const reporter = {
  suiteStarted: (result: any) => suites.push(result.description),
  suiteDone: (result: any) => {
    suites.pop();
    // beforeAll/afterAll failures are reported on the suite
    if ((result.failedExpectations || []).length > 0) hookFailures++;
  },
  specDone: (result: any) => {
    const skipped = result.status === 'pending' || result.status === 'excluded';
    tests.push({
      name: [...suites, result.description].join(' > '),
      state: skipped ? 'skip' : result.status === 'passed' ? 'pass' : 'fail',
      assertions: skipped ? null : result.passedExpectations.length + result.failedExpectations.length,
    });
  },
  jasmineDone: (result: any) => {
    mkdirSync(outDir, { recursive: true });
    const data = { file: 'jasmine', finishedAt: Date.now(), durationMs: result.totalTime, hookFailures, tests };
    writeFileSync(join(outDir, 'jasmine.json'), JSON.stringify(data, null, 1));
  },
};

const execute = Jasmine.prototype.execute;
Jasmine.prototype.execute = function (...args: unknown[]) {
  this.addReporter(reporter);
  return execute.apply(this, args);
};
