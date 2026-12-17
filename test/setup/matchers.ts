/**
 * Custom matchers for the unit tests.
 *
 * Some built-in names are overridden so they keep the semantics the tests were written against (jasmine):
 * - toEqual is strict: extra `undefined` properties and different class types fail.
 * - toMatch treats a string as a regular expression.
 * - toBeLessThan / toBeGreaterThan (and the OrEqual variants) compare any values with < > <= >=, not just numbers.
 * - toThrow compares the thrown error's `code`, else its `message`, else the value itself.
 * The asymmetric helpers are strict versions of any(Object), objectContaining and arrayContaining.
 */
import { expect } from 'vitest';

type MatcherResult = { pass: boolean; message: () => string };

const strictEquals = (actual: unknown, expected: unknown): boolean => {
  try {
    expect(actual).toStrictEqual(expected);
    return true;
  } catch {
    return false;
  }
};

const isPlainObject = (obj: unknown): obj is Record<string, unknown> => Object.prototype.toString.apply(obj) === '[object Object]';

// the value jasmine compared in its toThrow: code, else message, else the value itself
const errorKey = (value: unknown): unknown => {
  if (value && typeof value === 'object') {
    const { code, message } = value as { code?: unknown; message?: unknown };
    return code || message || value;
  }
  return value;
};

type Mismatch = { index: number | string; actual: unknown; expected: unknown };

type Comparable = number | string | bigint | Date;

const compare = (
  ctx: { isNot: boolean; utils: { stringify: (v: unknown) => string } },
  received: unknown,
  expected: unknown,
  op: (a: Comparable, b: Comparable) => boolean,
  label: string,
): MatcherResult => ({
  pass: op(received as Comparable, expected as Comparable),
  message: () => `expected ${ctx.utils.stringify(received)}${ctx.isNot ? ' not' : ''} to be ${label} ${ctx.utils.stringify(expected)}`,
});

expect.extend({
  toEqual(received: unknown, expected: unknown): MatcherResult {
    let pass = true;
    let detail = '';
    try {
      expect(received).toStrictEqual(expected);
    } catch (e) {
      pass = false;
      detail = (e as Error).message;
    }
    return {
      pass,
      message: () => (pass ? `expected ${this.utils.stringify(received)} not to equal ${this.utils.stringify(expected)}` : detail),
    };
  },

  // jasmine compared with plain operators, so strings (names, RIDs, dates) work too
  toBeLessThan(received: unknown, expected: unknown): MatcherResult {
    return compare(this, received, expected, (a, b) => a < b, 'less than');
  },
  toBeLessThanOrEqual(received: unknown, expected: unknown): MatcherResult {
    return compare(this, received, expected, (a, b) => a <= b, 'less than or equal to');
  },
  toBeGreaterThan(received: unknown, expected: unknown): MatcherResult {
    return compare(this, received, expected, (a, b) => a > b, 'greater than');
  },
  toBeGreaterThanOrEqual(received: unknown, expected: unknown): MatcherResult {
    return compare(this, received, expected, (a, b) => a >= b, 'greater than or equal to');
  },

  toMatch(received: string, expected: string | RegExp): MatcherResult {
    if (typeof expected !== 'string' && !(expected instanceof RegExp)) {
      throw new Error('Expected is not a String or a RegExp');
    }
    // a new RegExp on every call, like jasmine, so a g or y flag doesn't carry lastIndex between calls
    const re = new RegExp(expected);
    return {
      pass: re.test(received),
      message: () => `expected ${this.utils.stringify(received)}${this.isNot ? ' not' : ''} to match ${re}`,
    };
  },

  toThrow(received: unknown, expected?: unknown): MatcherResult {
    let exception: unknown;
    if (this.promise === 'rejects') {
      // expect(promise).rejects.toThrow(...): received is already the rejection value
      exception = received;
    } else {
      if (typeof received !== 'function') {
        throw new Error('Actual is not a function');
      }
      try {
        received();
      } catch (e) {
        exception = e;
      }
    }
    // like the jasmine custom matcher: throwing undefined, null, '' or 0 doesn't count
    const threw = !!exception;
    // strict, like jasmine's equality: an object-valued code with an extra undefined property doesn't match
    const pass = threw && (expected === undefined || this.equals(errorKey(exception), errorKey(expected), [], true));
    return {
      pass,
      message: () => {
        if (!threw) return 'expected function to throw an exception';
        const thrown = (exception as { message?: unknown })?.message || exception;
        const wanted = expected === undefined ? 'an exception' : (expected as { message?: unknown })?.message || expected;
        return `expected function${this.isNot ? ' not' : ''} to throw ${this.utils.stringify(wanted)}, but it threw ${this.utils.stringify(thrown)}`;
      },
    };
  },

  /**
   * expect([1, 2, 3]).toHaveSameItems([1, 3, 2], true); // ignore order
   * expect([1, 2, 3]).toHaveSameItems([1, 2, 3]);        // same order
   * Objects are compared key by key.
   */
  toHaveSameItems(received: unknown, expected: unknown, ignoreOrder?: boolean): MatcherResult {
    const stringify = this.utils.stringify;
    if (!Array.isArray(received) && !isPlainObject(received)) {
      throw new Error('Actual must be an Array or Object. Is type: ' + typeof received);
    }
    if (!Array.isArray(expected) && !isPlainObject(expected)) {
      throw new Error('Expectation must be an Array or Object. Is type: ' + typeof expected);
    }

    let mismatches: Mismatch[];
    if (Array.isArray(received) && Array.isArray(expected)) {
      if (received.length !== expected.length) {
        return {
          pass: false,
          message: () => `Array length differs! Actual length: ${received.length}, expected length: ${expected.length}`,
        };
      }
      if (ignoreOrder) {
        const remaining = expected.slice(0);
        mismatches = [];
        received.forEach((item, i) => {
          const foundIndex = remaining.findIndex((expectedItem) => strictEquals(item, expectedItem));
          if (foundIndex > -1) {
            remaining.splice(foundIndex, 1);
          } else {
            mismatches.push({ index: i, actual: item, expected: null });
          }
        });
        mismatches = mismatches.concat(remaining.map((val, i) => ({ index: received.length + i, actual: null, expected: val })));
      } else {
        mismatches = received
          .map((item, i) => ({ index: i, actual: item, expected: expected[i] }))
          .filter((m) => !strictEquals(m.actual, m.expected));
      }
    } else {
      const actualObj = received as Record<string, unknown>;
      const expectedObj = expected as Record<string, unknown>;
      const keys = new Set([...Object.keys(actualObj), ...Object.keys(expectedObj)]);
      mismatches = [...keys]
        .filter((key) => !strictEquals(actualObj[key], expectedObj[key]))
        .map((key) => ({ index: key, actual: actualObj[key], expected: expectedObj[key] }));
    }

    return {
      pass: mismatches.length === 0,
      message: () => {
        if (mismatches.length === 0) {
          return `The collections do not match in length or objects. \n Expected collection: ${stringify(received)} is not equal to ${stringify(expected)}`;
        }
        return ['The collections have equal length, but do not match.']
          .concat(mismatches.map((m) => `At ${m.index}: expected ${stringify(m.expected)}, actual ${stringify(m.actual)}`))
          .join('\n    ');
      },
    };
  },

  // expect(1).toBeAnyOf([2, 1]);
  toBeAnyOf(received: unknown, expected: unknown): MatcherResult {
    const pass = Array.isArray(expected) && expected.some((value) => received === value);
    return {
      pass,
      message: () =>
        Array.isArray(expected) ? `Expected '${received}' to be any one of these:\n${expected.join(' | ')}` : 'Expected value must be an array.',
    };
  },

  // like jasmine.any(Object): null is not an object here
  anyNonNullObject(received: unknown): MatcherResult {
    return {
      pass: received !== null && typeof received === 'object',
      message: () => `expected ${this.utils.stringify(received)} to be a non-null object`,
    };
  },

  // like jasmine.objectContaining: each sample property must exist and be strictly equal
  strictObjectContaining(received: unknown, sample: Record<string, unknown>): MatcherResult {
    const missing = Object.keys(sample).filter((key) => {
      if (received === null || received === undefined || !(key in Object(received))) return true;
      return !strictEquals((received as Record<string, unknown>)[key], sample[key]);
    });
    return {
      pass: missing.length === 0,
      message: () => `expected ${this.utils.stringify(received)} to contain ${this.utils.stringify(sample)} (mismatch on: ${missing.join(', ')})`,
    };
  },

  // like jasmine.arrayContaining: each sample item must strictly equal some item of the array
  strictArrayContaining(received: unknown, sample: unknown[]): MatcherResult {
    const items = Array.isArray(received) ? received : [];
    const missing = sample.filter((s) => !items.some((item) => strictEquals(item, s)));
    return {
      pass: Array.isArray(received) && missing.length === 0,
      message: () => `expected ${this.utils.stringify(received)} to contain ${this.utils.stringify(sample)} (missing ${missing.length} item(s))`,
    };
  },
});

interface CustomMatchers<R = unknown> {
  toHaveSameItems: (expected: unknown[] | Record<string, unknown>, ignoreOrder?: boolean) => R;
  toBeAnyOf: (expected: unknown[]) => R;
}

interface CustomAsymmetricMatchers {
  anyNonNullObject: () => unknown;
  strictObjectContaining: (sample: Record<string, unknown>) => unknown;
  strictArrayContaining: (sample: unknown[]) => unknown;
}

// ExpectStatic extends AsymmetricMatchersContaining, so expect.anyNonNullObject() etc. are typed too
declare module 'vitest' {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unused-vars
  interface Matchers<R extends void | Promise<void> = void | Promise<void>, T = unknown> extends CustomMatchers<R> {}
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface AsymmetricMatchersContaining extends CustomAsymmetricMatchers {}
}
