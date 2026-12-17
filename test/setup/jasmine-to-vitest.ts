/**
 * Temporary jasmine compatibility for test cases that are still JavaScript.
 * Remove when the last JS case is converted to TypeScript.
 *
 * - `done` / `done.fail` callbacks on plain `it()` and hooks become a Promise.
 *   Any other test API given a `done` callback throws at load instead of silently passing. Calling done twice, or taking
 *   done and also returning a promise, fails the run.
 * - Inside tests, `expect` records a failure and continues (like jasmine), so a failing check
 *   inside `.then(success, fail)` fails the test right away instead of hanging until the timeout.
 *   Hooks use the throwing `expect`, since `expect.soft` only works inside a test.
 * - `xit` maps to `it.skip`, and `jasmine.any/objectContaining/arrayContaining` map to the strict helpers.
 */
import { beforeEach as rawBeforeEach, expect as hardExpect } from 'vitest';
import { formatForOutput, readableError } from './errors';

/* eslint-disable @typescript-eslint/no-explicit-any */
type AnyFn = (...args: any[]) => any;

const USES_DONE = /^(async\s*)?(function[^(]*)?\(\s*done\b|^(async\s*)?done\s*=>/;
const hasDoneParam = (fn: AnyFn): boolean => {
  const params = /^(async\s*)?(function[^(]*)?\(([^)]*)\)|^(async\s*)?(\w+)\s*=>/.exec(fn.toString());
  return (
    !!params &&
    [params[3], params[5]]
      .join(',')
      .split(',')
      .some((p) => p.trim() === 'done')
  );
};

type HookKind = 'all' | 'each';
let inHook: HookKind | false = false;
// which kind of hook is running, if any (parity.ts counts beforeEach/afterEach assertions toward the test, like jasmine)
export const currentHook = (): HookKind | false => inHook;

// jasmine failed a test when done.fail or a throw came after done(); here the test already passed, so it's reported as an unhandled error, which fails the run
const reportAfterDone = (err: unknown) => {
  const error = err instanceof Error ? readableError(err) : new Error(formatForOutput(err));
  error.message = `after done() was called: ${error.message}`;
  setTimeout(() => {
    throw error;
  });
};

const asPromise = (fn: AnyFn, hook: HookKind | false) =>
  function (this: unknown) {
    return new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = (err?: unknown) => {
        if (settled) {
          reportAfterDone(err === undefined ? new Error('done() was called more than once') : err);
          return;
        }
        settled = true;
        if (hook) inHook = false;
        if (err === undefined) resolve();
        else reject(readableError(err));
      };
      const done: any = (err?: unknown) => finish(err);
      done.fail = (err?: unknown) => finish(err instanceof Error ? err : new Error(err === undefined ? 'done.fail()' : formatForOutput(err)));
      if (hook) inHook = hook;
      try {
        const result = fn.call(this, done);
        // the returned promise could fail after done() already passed the test
        if (result && typeof result.then === 'function') {
          finish(new Error('a test or hook that takes done must not also return a promise: use one or the other'));
        }
      } catch (e) {
        finish(e);
      }
    });
  };

// the wrappers declare no parameters, because Vitest parses them as fixtures
const wrapHook = (fn: unknown, kind: HookKind) => {
  if (typeof fn !== 'function') return fn;
  if (USES_DONE.test(fn.toString())) return asPromise(fn as AnyFn, kind);
  return async function (this: unknown) {
    inHook = kind;
    try {
      return await (fn as AnyFn).call(this);
    } catch (err) {
      throw readableError(err);
    } finally {
      inHook = false;
    }
  };
};

const guard = (target: AnyFn, path: string): any =>
  new Proxy(target, {
    apply(t, self, args) {
      if (path === 'it') {
        // the test function can come before or after the options argument
        return t(...args.map((arg) => (typeof arg === 'function' && USES_DONE.test(arg.toString()) ? asPromise(arg, false) : arg)));
      }
      for (const arg of args) {
        if (typeof arg === 'function' && hasDoneParam(arg)) {
          throw new Error(`${path}(): done callbacks are only supported on plain it()`);
        }
      }
      const result = Reflect.apply(t, self, args);
      return typeof result === 'function' ? guard(result, `${path}()`) : result;
    },
    get(t, prop, receiver) {
      const value = Reflect.get(t, prop, receiver);
      return typeof value === 'function' ? guard(value, `${path}.${String(prop)}`) : value;
    },
  });

const g = globalThis as any;
const origIt = g.it;
g.it = guard(origIt, 'it');
g.test = g.it;
g.xit = (name: string, fn?: AnyFn) => origIt.skip(name, fn);
// a hook that timed out could leave inHook set, and then the next tests would get the throwing expect
rawBeforeEach(() => {
  inHook = false;
});
for (const hook of ['beforeAll', 'afterAll', 'beforeEach', 'afterEach']) {
  const orig = g[hook];
  const kind: HookKind = hook.endsWith('Each') ? 'each' : 'all';
  g[hook] = (fn: unknown, timeout?: number) => orig(wrapHook(fn, kind), timeout);
}

g.expect = Object.assign(
  (actual: unknown, message?: string) =>
    !inHook && hardExpect.getState().currentTestName ? hardExpect.soft(actual, message) : hardExpect(actual, message),
  hardExpect,
);

g.jasmine = {
  any: (ctor: unknown) => (ctor === Object ? hardExpect.anyNonNullObject() : hardExpect.any(ctor)),
  objectContaining: (sample: Record<string, unknown>) => hardExpect.strictObjectContaining(sample),
  arrayContaining: (sample: unknown[]) => hardExpect.strictArrayContaining(sample),
};
