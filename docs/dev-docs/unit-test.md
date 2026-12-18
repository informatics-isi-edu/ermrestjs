# Unit Testing

The unit tests run with [Vitest](https://vitest.dev/) in Node against a real ERMrest server. Before the specs run, the global setup creates one catalog; each spec imports its schemas into it and runs its test cases against the built `dist/ermrest.js`. The catalog is deleted at the end, including when you stop the run with Ctrl+C.

This page covers running the tests. To write them, see [Writing unit tests](unit-test-writing.md).

## Table of contents

- [Setup](#setup)
- [Running tests](#running-tests)
- [What a run does](#what-a-run-does)
- [Output](#output)
- [File structure](#file-structure)
- [CI](#ci)
- [Debugging](#debugging)

## Setup

1. Install the test dependencies and build the library. The tests load `dist/ermrest.js`, so rebuild after changing `src`. Use `make dist-wo-deps` here, since `make dist` reinstalls the dependencies first.

   ```sh
   make deps-test
   make dist-wo-deps
   ```

2. Set the environment variables:

   ```sh
   export ERMREST_URL="https://dev.derivacloud.org/ermrest"  # no trailing /
   export AUTH_COOKIE="webauthn=PutYourCookieHere;"           # webauthn= at the start and ; at the end
   export RESTRICTED_AUTH_COOKIE="webauthn=AnotherCookie;"
   ```

   - `ERMREST_URL`: the ERMrest service the tests run against.
   - `AUTH_COOKIE`: a user that can create and delete catalogs.
   - `RESTRICTED_AUTH_COOKIE`: a second user, used by the ACL tests.

   To get a cookie, log in to the deployment (e.g. https://dev.derivacloud.org/), open the browser developer tools, and copy the value of the `webauthn` cookie.

## Running tests

```sh
make test                                       # all specs
make test-single                                # only test/support/single.spec.ts
npx vitest run test/specs/reference/spec.ts     # one spec
npx vitest run test/specs/reference/spec.ts -t "search"
npx vitest run --project setup                  # tests of the test setup, no server needed
```

- `make test-single`: copy `test/support/single.spec.ts.sample` to `test/support/single.spec.ts` (gitignored) and list the test cases and schema configurations you want. It's the fastest way to run a few test files, since only their schemas are imported.
- One spec: pass its path. A bare name like `reference` matches file paths by substring, so it would also run `ag_reference`.
- `-t` filters tests by a regular expression on their full name, including the `describe` names. The spec's whole setup still runs, and a test that depends on an earlier test in the same `describe` can fail if that test is filtered out. Filtering on a `describe` name keeps the block together.
- `npx vitest` without `run` also runs once, since watch mode is off (a rerun would import the schemas again into the same catalog).

## What a run does

1. The global setup (`test/setup/global-setup.ts`) checks the environment variables, creates the catalog, and sets `process.env.DEFAULT_CATALOG`. On CI it first logs in the test users.
2. The spec files run one at a time, in the order of `SPEC_ORDER` in `vitest.config.mts`. Each spec file gets its own worker, so module state doesn't carry over between specs.
3. Each `spec.ts` calls `runSpec` (`test/utils/run-spec.ts`). Its `beforeAll` imports the spec's schemas, reads the catalog and the session, and then the test cases run in order.
4. The teardown deletes the catalog. Ctrl+C deletes it too, even when pressed twice.

The `setup` project (`test/setup/**/*.test.ts`) has no global setup and doesn't need a server. It holds the matcher parity spec, which checks our matchers against the results jasmine gave before the migration.

## Output

- The `tree` reporter prints each spec's tests nested, once the spec is done. CI adds `github-actions` for annotations. Use `--reporter=verbose` to see each test as soon as it finishes, or `--reporter=default` for one line per spec.
- Console output is shown only for failing tests (`silent: 'passed-only'`). The progress of each spec's schema import is always shown.
- Cookies are replaced with `<hidden>` in all output, including failure messages and diffs, and axios errors are printed as one line (method, URL, status and the start of the response body) instead of the whole error object.

## File structure

```
test/
|-- specs
|   `-- SPEC_NAME
|       |-- conf
|       |   |-- SCHEMA_NAME
|       |   |   |-- data
|       |   |   |   `-- TABLE_NAME.json
|       |   |   `-- schema.json
|       |   `-- SCHEMA_NAME.conf.json   # schema configuration
|       |-- tests
|       |   |-- 01.TEST_NAME1.ts        # test cases
|       |   `-- 02.TEST_NAME2.ts
|       `-- spec.ts                     # test cases and schema configurations of this spec
|-- setup                               # loaded by vitest.config.mts, never imported by tests
|   |-- global-setup.ts                 # creates and deletes the catalog
|   |-- errors.ts                       # readable axios errors, cookie redaction
|   |-- matchers.ts                     # custom matchers and jasmine-compatible overrides
|   |-- jasmine-to-vitest.ts            # temporary, runs the JS test cases written for jasmine
|   |-- parity.ts                       # records results for the parity check
|   `-- matcher-parity.test.ts
|-- utils                               # helpers imported by specs and test cases
|   |-- run-spec.ts
|   |-- ermrest-init.ts                 # loads a fresh dist/ermrest.js for each spec
|   |-- ermrest-import.ts               # imports schemas, ACLs and annotations
|   `-- utilities.ts
|-- support
|   `-- single.spec.ts.sample
|-- parity                              # the parity check scripts
`-- lint                                # checks that every test file runs and new ones are TypeScript
```

## CI

- `unit-test.yml` runs on every push: a lint job (`make lint`, which includes the type check of `test/`) and the tests on Node 22.12.0, 24.x and 26.x against a fresh ERMrest server.
- `unit-test-parity.yml` runs when the commit message contains `[parity]`, or manually. It runs the suite at the branch's merge base and at the branch on the same server, then compares every test's result and assertion count. It fails if either run fails or any test differs. Use it for changes that shouldn't change what the tests do, like converting a test file to TypeScript. Locally, setting `ERMRESTJS_PARITY_OUT=<dir>` writes the same per-spec results.

## Debugging

- `npx vitest run test/specs/comment/spec.ts --inspect-brk` starts the Node inspector and waits for a debugger to attach.
- Some tests only run locally or only on CI:

  ```ts
  if (!process.env.CI) {
    // only runs locally
  }
  ```
