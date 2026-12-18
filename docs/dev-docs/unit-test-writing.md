# Writing Unit Tests

New test cases are TypeScript and use `async`/`await`. Each spec imports its own schemas into the shared test catalog, and its test cases get everything they need (the ERMrestJS instance, the server, the catalog) through the `options` passed to `execute`. A few of our matchers are stricter than Vitest's defaults, listed under [Assertions](#assertions).

To run the tests, see [Unit testing](unit-test.md).

## Table of contents

- [Test idioms](#test-idioms)
  - [Data and schema](#data-and-schema)
  - [Adding a spec](#adding-a-spec)
  - [Test cases](#test-cases)
  - [Async code](#async-code)
  - [Assertions](#assertions)
  - [Private members](#private-members)
  - [Mocking requests](#mocking-requests)
- [Common issues/errors](#common-issueserrors)
- [Legacy JavaScript test cases (temporary)](#legacy-javascript-test-cases-temporary)

## Test idioms

### Data and schema

- Keep your schema definitions as simple as possible. They only need to cover the cases you want to test. Avoid duplicating existing schemas or tables.
- Use names that describe the situation you are recreating. If you are testing annotation `x`, name the table `table_w_x`, so it's easy to see which cases a schema covers.
- Don't rely on heuristics for the parts of the code you are not testing; define the annotations. Heuristics change more often than annotations do.
- If your test fits an existing spec and can share its schema, extend that schema and add your test case to that spec. Otherwise prefer your own schema over changing one that other tests depend on.
- A schema configuration (`conf/SCHEMA_NAME.conf.json`) looks like this. Leave out `entities` if the tables need no rows. See `test/specs/ag_reference/conf` for a complete example.

  ```jsonc
  {
    "schema": {
      "name": "product",
      "createNew": true,
      "path": "test/specs/SPEC_NAME/conf/product/schema.json" // relative to the repository root
    },
    "tables": { "createNew": true },
    "entities": {
      "createNew": true,
      "path": "test/specs/SPEC_NAME/conf/product/data" // folder with one TABLE_NAME.json per table
    }
  }
  ```

### Adding a spec

1. Create `test/specs/SPEC_NAME/` with `conf/`, `tests/` and `spec.ts` (see the [file structure](unit-test.md#file-structure)).
2. List the test cases and schema configurations in `spec.ts`. They run in the order given. Use `schemaConfigurations: []` if the spec needs no data.

   ```ts
   import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
   import * as comment from '@isrd-isi-edu/ermrestjs/test/specs/comment/tests/01.comment';

   runSpec({
     description: 'In comment spec, ',
     testCases: [comment],
     schemaConfigurations: ['/comment/conf/comment.conf.json'],
   });
   ```

3. Add `SPEC_NAME` to `SPEC_ORDER` in `vitest.config.mts`. `make lint` fails if a spec folder is missing from `SPEC_ORDER`, or a file in `tests/` isn't imported by its `spec.ts`, since neither would ever run.

### Test cases

A test case file exports `execute`, which `runSpec` calls with the spec's `options`. Import with the `@isrd-isi-edu/ermrestjs/` alias, which points at the repository root: lint rejects relative imports, like in `src`.

```ts
import type { TestOptions } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import type { Reference } from '@isrd-isi-edu/ermrestjs/src/models/reference';

export const execute = (options: TestOptions) => {
  describe('For reading a table with a comment,', () => {
    const schemaName = 'schema_with_comment';
    let reference: Reference;

    beforeAll(async () => {
      const uri = `${options.url}/catalog/${options.catalogId}/entity/${schemaName}:table_with_comment`;
      reference = await options.ermRest.resolve(uri, { cid: 'test' });
    });

    it('has the table comment', () => {
      expect(reference.table.comment, 'comment mismatch').toMatchObject({ unformatted: 'table with a comment' });
    });

    it('reads an empty table', async () => {
      const page = await reference.read(5);
      expect(page.tuples, 'the comment schema has no rows').toHaveLength(0);
    });
  });
};
```

- `options` (`TestOptions` in `test/utils/run-spec.ts`) has `ermRest`, `url`, `authCookie` and `importUtils` right away, and `server`, `catalogId`, `catalog`, `entities` and `session` once the spec's `beforeAll` has run. Read the latter inside hooks and tests, not in the `describe` body.
- `options.ermRest` is the built `dist/ermrest.js`, typed with the `src` types.
- The shared helpers are in `test/utils/utilities.ts`:

  ```ts
  import * as utils from '@isrd-isi-edu/ermrestjs/test/utils/utilities';
  ```

- Keep `describe` and `it` descriptions short: the action or expectation in a few words, not the assertion or the reason.

  ```ts
  it('folds the condition source onto the display', ...);   // ✅
  it('should put the entity_set_i8 display in main requests with a condition object so it is read once instead of twice', ...);  // ❌
  ```

- Put separate checks in separate `it`s. When several `it`s build on each other, share the state through `let` variables in the `describe`.
- For tests that should only run locally or only on CI, check `process.env.CI`.

### Async code

- Use `async`/`await`.
- Await or return every promise. A test that doesn't wait passes before its assertions run. The `no-floating-promises` lint rule catches most of these.
- Vitest collects a nested `describe` after the surrounding code has finished. In a loop, use `forEach` or `for...of` with `const`, never a `var` loop, or every iteration sees the last value. The `no-loop-func` lint rule catches this.

  ```ts
  ['a', 'b'].forEach((name) => {
    describe(`for ${name},`, () => { ... });
  });
  ```

### Assertions

- Use the global `expect`, not `import { expect } from 'vitest'`. The parity check counts assertions through the global one, and lint blocks the import.
- Give the message as the second argument: `expect(value, 'row count mismatch').toBe(3)`.
- Every test must make at least one assertion (`requireAssertions`). Assertions in `beforeEach` and in helpers count, but not ones in `afterEach` or `beforeAll`. Always call a matcher: lint rejects a bare `expect(x)`, which checks nothing.
- Where our matchers differ from Vitest's defaults (`test/setup/matchers.ts`):
  - `toEqual` is strict: an extra `undefined` property or a class instance compared to a plain object fails.
  - `toBeLessThan`, `toBeGreaterThan` and their `OrEqual` versions also compare strings.
  - `toMatch` with a string treats it as a regular expression.
  - `toThrow` compares the error's `code`, or else its `message`, with the expected error. It also works with `await expect(promise).rejects.toThrow(...)`.
- Our extra matchers:

  ```ts
  expect([1, 2, 3]).toHaveSameItems([1, 3, 2], true);  // true ignores the order
  expect(1).toBeAnyOf([2, 1]);
  expect(value).toEqual(expect.anyNonNullObject());     // expect.any(Object) also matches null
  expect(value).toEqual(expect.strictObjectContaining({ name: 'a' }));
  expect(list).toEqual(expect.strictArrayContaining([1, 2]));
  ```

  Prefer the strict asymmetric matchers to `expect.objectContaining` and `expect.arrayContaining`, which compare nested values loosely.
- To add a matcher, add it to `test/setup/matchers.ts` and to its `CustomMatchers` interface.

### Private members

Use bracket access. It keeps the real type, so the test still type-checks:

```ts
expect(reference['_location'].path).toContain(schemaName);
```

### Mocking requests

The tests use [nock](https://github.com/nock/nock) to fake server responses. Pass `allowUnmocked` so other requests still reach the server, and clean up afterwards:

```ts
import nock from 'nock';

afterEach(() => {
  nock.cleanAll();
  nock.enableNetConnect();
});

it('returns a 409 as a conflict error', async () => {
  nock(options.url.replace('ermrest', ''), { allowUnmocked: true })
    .get('/ermrest/catalog/1234')
    .reply(409, '409 Conflict\nThe request conflicts with the state of the server.');
  await expect(options.server.catalogs.get('1234')).rejects.toMatchObject({ code: 409, status: 'Conflict' });
});
```

## Common issues/errors

### `Test timed out in 180000ms`

A promise never settles.

### `expected any number of assertion, but got none`

The test made no assertion: a loop that never ran, a check inside a promise that wasn't awaited, or checks that only happen in `afterEach`. Fix the test rather than adding a placeholder assertion.

### `importing the schemas failed: ...`

The spec's `beforeAll` failed while importing its schemas. The message includes the failing request (method, URL, status); check the paths in the schema configuration. `reading the catalog failed` and `reading the session failed` point at the server or the cookies.

### `... environment variable is not set`

See [Setup](unit-test.md#setup).

### Errors after a spec's last test are lost

Each spec runs in its own worker, which ends with its last test. Anything still running then, like an unawaited promise, can't fail the run. Await everything.

## Legacy JavaScript test cases (temporary)

This section describes the compatibility layer for the test cases that were written for jasmine. It goes away with `test/setup/jasmine-to-vitest.ts`, once the last JavaScript test case is converted.

### What the compatibility layer supports

- `done` and `done.fail` callbacks on `it` and the hooks. Calling `done` twice, or taking `done` and also returning a promise, fails the run.
- `xit`, which maps to `it.skip`.
- Inside these tests a failed `expect` records the failure and the test keeps going, and in hooks it throws. This applies to the TypeScript tests too while the layer exists.

### Converting a file

New test files must be TypeScript: `make lint` fails on a JavaScript file under `test/` that isn't in `test/lint/legacy-js-files.txt`. When you change a JavaScript test case, convert it in the same PR:

1. Rename it to `.ts` and type `execute`: `export const execute = (options: TestOptions) => {`.
2. Replace every `done` callback with `async`/`await`:

   ```js
   // before
   it('reads the rows', function (done) {
     reference.read(5).then(function (page) {
       expect(page.tuples.length).toBe(2);
       done();
     }).catch(function (err) {
       done.fail(err);
     });
   });
   ```

   ```ts
   // after
   it('reads the rows', async () => {
     const page = await reference.read(5);
     expect(page.tuples.length).toBe(2);
   });
   ```

3. Update the import in `spec.ts` (drop the `.js`) and remove the file from `test/lint/legacy-js-files.txt`.
4. Keep every `describe` and `it` name exactly as it was, since the parity check matches tests by name.
5. Push with `[parity]` in the commit message. The [parity check](unit-test.md#ci) must show the same results and assertion counts as before.

### Gotchas

These came up converting `comment/tests/01.comment.ts` and `errors/tests/07.http_409_error.ts`, which are good examples to copy.

- `promise.then(null, function (err) { ...; done(); })` only runs its checks when the call fails, and times out when it succeeds. Use `getRejection` from `test/utils/utilities.ts`, which fails right away if the promise resolves:

  ```ts
  const err = await getRejection(reference.delete());
  expect(err.status).toBe('Conflict');
  ```

- A `beforeAll` that chains several `.then` calls becomes a list of `await`s.
- Some `src` types don't match what the tests see at runtime. For example `comment` is typed `false | {...}` but is `null` when missing, so read it as `comment && comment.unformatted`. Prefer narrowing like this over casts or `as any`.
- `obj.hasOwnProperty('x')` fails lint (`no-prototype-builtins`). Use `Object.prototype.hasOwnProperty.call(obj, 'x')`.
- TypeScript doesn't know `xit`. Use `it.skip`.

### Common issues/errors

- `Test timed out in 180000ms`: `done` was never called, for example because the error path threw before reaching `done.fail`.
- `...(): done callbacks are only supported on plain it()`: a `done` callback was given to `it.each`, `describe` or another API the layer doesn't wrap. Use `async`/`await`.
- `after done() was called: ...`: an assertion failed or an error was thrown after the test called `done()`, so the test had already passed. Move `done()` to the end of the chain, or switch to `async`/`await`.
- `done() was called more than once` or `a test or hook that takes done must not also return a promise`: use either `done` or a returned promise, once.
