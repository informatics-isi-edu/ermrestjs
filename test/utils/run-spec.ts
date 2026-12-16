/**
 * Registers one spec: imports its schemas into the shared catalog, then runs its test cases in order.
 * Replaces the jasmine-era starter.spec.js and keeps its behavior.
 */
import { createRequire } from 'node:module';
import type * as ERMrestAPI from '@isrd-isi-edu/ermrestjs/src/index';
import { formatForOutput, readableError } from '../setup/errors';

// the case-facing helpers are still JavaScript, and must load through `require` like the cases do (one instance each)
const require = createRequire(import.meta.url);

/* eslint-disable @typescript-eslint/no-explicit-any */
export type TestOptions = {
  includes: any;
  importUtils: any;
  description: string;
  schemaConfs: string[] | undefined;
  ermRest: typeof ERMrestAPI;
  url: string;
  authCookie: string;
  // set in beforeAll
  server: any;
  catalogId: string;
  entities: any;
  catalog: any;
  session: any;
};

export type TestCase = { execute: (options: TestOptions) => void };

// runs one setup step, so a failure says which step it was (and which request, for axios errors)
const step = async <T>(name: string, run: () => Promise<T>): Promise<T> => {
  try {
    return await run();
  } catch (err) {
    const error = readableError(err);
    if (error instanceof Error) {
      error.message = `${name} failed: ${error.message}`;
      throw error;
    }
    // ermrest-data-utils rejects with plain objects
    throw new Error(`${name} failed: ${formatForOutput(error)}`);
  }
};

/*
 * Vitest only shows a passing spec's console output with --silent=false, so the schema import's progress (from
 * ermrest-data-utils) is written straight to stdout instead. Cookies are hidden by formatForOutput.
 */
const withImportProgress = async <T>(description: string, run: () => Promise<T>): Promise<T> => {
  const write = (...args: unknown[]) => process.stdout.write(formatForOutput(...args) + '\n');
  const methods = ['log', 'info', 'warn', 'error', 'dir'] as const;
  const saved = methods.map((method) => console[method]);
  write(`\n${description.trim()} importing the schemas:`);
  methods.forEach((method) => (console[method] = write));
  try {
    return await run();
  } finally {
    methods.forEach((method, i) => (console[method] = saved[i]));
  }
};

type SpecOptions = {
  description: string;
  testCases: TestCase[];
  // paths relative to test/specs, e.g. "/comment/conf/comment.conf.json". Imported in order.
  schemaConfigurations?: string[];
};

export const runSpec = ({ description, testCases, schemaConfigurations }: SpecOptions): void => {
  // ermrest-init loads a fresh copy of dist/ermrest.js for this spec
  const includes = require('./ermrest-init.js').init();
  const importUtils = includes.importUtils;
  const testOptions = {
    includes,
    importUtils,
    description,
    schemaConfs: schemaConfigurations,
    ermRest: includes.ermRest,
    url: includes.url,
    authCookie: includes.authCookie,
  } as TestOptions;

  describe(description, () => {
    beforeAll(async () => {
      testOptions.server = testOptions.ermRest.ermrestFactory.getServer(testOptions.url, { cid: 'test' });

      const res = await step<{ catalogId: string; entities: any }>('importing the schemas', () =>
        withImportProgress(description, async () => {
          const imported = await importUtils.importSchemas(schemaConfigurations || [], process.env.DEFAULT_CATALOG);
          console.log('Data imported with catalogId ' + imported.catalogId);
          return imported;
        }),
      );
      testOptions.catalogId = res.catalogId;
      testOptions.entities = res.entities;

      testOptions.catalog = await step<any>('reading the catalog', () => testOptions.server.catalogs.get(process.env.DEFAULT_CATALOG));

      const sessionURL = (process.env.ERMREST_URL as string).replace('ermrest', 'authn') + '/session';
      const response = await step<{ data: any }>('reading the session', () => testOptions.server.http.get(sessionURL));
      testOptions.session = response.data;
      testOptions.ermRest.AuthnService.setClientSession(response.data);
    });

    afterAll(() => {
      // remove the client-config that may have been set by any of the test cases
      testOptions.ermRest.setClientConfig({});
    });

    testCases.forEach((testCase) => testCase.execute(testOptions));
  });
};
