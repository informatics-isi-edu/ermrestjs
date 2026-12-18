import { defineConfig } from 'vitest/config';
import { BaseSequencer, type TestSpecification } from 'vitest/node';

/**
 * The specs run one at a time, in this order: they all import their schemas into the one catalog
 * that test/setup/global-setup.ts creates, and some change catalog-level annotations and ACLs.
 */
const SPEC_ORDER = [
  'common',
  'parser',
  'annotation',
  'reference',
  'column',
  'ag_reference',
  'faceting',
  'comment',
  'print_utils',
  'errors',
  'upload',
  'export',
  'json_ld',
];

// vitest would otherwise order files by size and previous results
class SpecOrderSequencer extends BaseSequencer {
  async sort(files: TestSpecification[]) {
    const rank = (file: TestSpecification) => {
      const index = SPEC_ORDER.findIndex((name) => file.moduleId.endsWith(`/test/specs/${name}/spec.ts`));
      return index === -1 ? SPEC_ORDER.length : index;
    };
    return [...files].sort((a, b) => rank(a) - rank(b));
  }
}

export default defineConfig({
  // the same alias as vite.config.mts and tsconfig.json, so tests import with it instead of relative paths
  resolve: { alias: { '@isrd-isi-edu/ermrestjs': import.meta.dirname } },
  test: {
    globals: true,
    // a watch rerun would import the schemas again into the same catalog
    watch: false,
    fileParallelism: false,
    // the default 'forks' pool crashed at random on Node 24.11 while loading the larger specs
    pool: 'threads',
    testTimeout: 180_000,
    hookTimeout: 180_000,
    teardownTimeout: 60_000,
    allowOnly: false,
    // a test that makes no assertion fails (assertions in beforeEach and helpers count, like in jasmine)
    expect: { requireAssertions: true },
    setupFiles: ['test/setup/errors.ts', 'test/setup/matchers.ts', 'test/setup/jasmine-to-vitest.ts', 'test/setup/parity.ts'],
    sequence: { sequencer: SpecOrderSequencer },
    // console output only for failing tests (and suites with a failure), so passing runs stay short
    silent: 'passed-only',
    reporters: process.env.GITHUB_ACTIONS ? ['tree', 'github-actions'] : ['tree'],
    projects: [
      // tests of the test setup itself (e.g. matcher parity), no server needed: npx vitest run --project setup
      ...(process.env.ERMRESTJS_TEST_SINGLE ? [] : [{ extends: true, test: { name: 'setup', include: ['test/setup/**/*.test.ts'] } }]),
      {
        extends: true,
        test: {
          name: 'specs',
          // `make test-single` runs test/support/single.spec.ts instead (see test/support/single.spec.ts.sample)
          include: process.env.ERMRESTJS_TEST_SINGLE ? ['test/support/single.spec.ts'] : SPEC_ORDER.map((name) => `test/specs/${name}/spec.ts`),
          // creates the catalog that all specs import their schemas into
          globalSetup: ['test/setup/global-setup.ts'],
        },
      },
    ],
  },
});
