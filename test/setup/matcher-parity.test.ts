/**
 * Checks that our matchers and jasmine helpers give the same result as jasmine 3.99 did. Each case lists the result it
 * had under jasmine (with the old test/utils/jasmine-matchers.js). The few known differences also list the result here;
 * they all fail where jasmine passed, except toBe(NaN), which always failed under jasmine so no passing test relied on it.
 */
import { expect as hardExpect } from 'vitest';

class A {
  x: number;
  constructor() {
    this.x = 1;
  }
}
// eslint-disable-next-line no-sparse-arrays
const sparse = () => [1, , 3];
const err = (msg: string, code?: number) => () => {
  const e: Error & { code?: number } = new Error(msg);
  if (code !== undefined) e.code = code;
  throw e;
};

type Jasmine = {
  any: (ctor: unknown) => unknown;
  objectContaining: (sample: Record<string, unknown>) => unknown;
  arrayContaining: (sample: unknown[]) => unknown;
};
type Outcome = 'pass' | 'fail';
type Case = {
  id: string;
  matcher: string;
  actual: () => unknown;
  args: (j: Jasmine) => unknown[];
  not?: boolean;
  jasmine: Outcome;
  vitest?: Outcome;
};

const CASES: Case[] = [
  { id: 'toBe num', matcher: 'toBe', actual: () => 1, args: () => [1], jasmine: 'pass' },
  { id: 'toBe num ne', matcher: 'toBe', actual: () => 1, args: () => [2], jasmine: 'fail' },
  { id: 'toBe str/num', matcher: 'toBe', actual: () => '1', args: () => [1], jasmine: 'fail' },
  { id: 'toBe NaN', matcher: 'toBe', actual: () => NaN, args: () => [NaN], jasmine: 'fail', vitest: 'pass' },
  { id: 'toBe -0', matcher: 'toBe', actual: () => 0, args: () => [-0], jasmine: 'pass', vitest: 'fail' },
  { id: 'toBe obj same', matcher: 'toBe', actual: () => ({}), args: () => [{}], jasmine: 'fail' },
  { id: 'toBe msg', matcher: 'toBe', actual: () => 1, args: () => [1, 'msg'], jasmine: 'pass' },
  { id: 'toBe msg fail', matcher: 'toBe', actual: () => 1, args: () => [2, 'msg'], jasmine: 'fail' },
  { id: 'not toBe NaN', matcher: 'toBe', actual: () => NaN, args: () => [NaN], not: true, jasmine: 'pass', vitest: 'fail' },
  { id: 'toEqual eq', matcher: 'toEqual', actual: () => ({ a: 1, b: [1, 2] }), args: () => [{ a: 1, b: [1, 2] }], jasmine: 'pass' },
  { id: 'toEqual undef prop', matcher: 'toEqual', actual: () => ({ a: 1, b: undefined }), args: () => [{ a: 1 }], jasmine: 'fail' },
  { id: 'toEqual class', matcher: 'toEqual', actual: () => new A(), args: () => [{ x: 1 }], jasmine: 'fail' },
  { id: 'toEqual sparse', matcher: 'toEqual', actual: sparse, args: () => [[1, undefined, 3]], jasmine: 'pass', vitest: 'fail' },
  { id: 'toEqual date', matcher: 'toEqual', actual: () => new Date(0), args: () => [new Date(0)], jasmine: 'pass' },
  { id: 'toEqual date ne', matcher: 'toEqual', actual: () => new Date(0), args: () => [new Date(1)], jasmine: 'fail' },
  { id: 'toEqual map', matcher: 'toEqual', actual: () => new Map([[1, 2]]), args: () => [new Map([[1, 2]])], jasmine: 'pass' },
  { id: 'toEqual set', matcher: 'toEqual', actual: () => new Set([1]), args: () => [new Set([1])], jasmine: 'pass' },
  {
    id: 'toEqual null proto',
    matcher: 'toEqual',
    actual: () => Object.assign(Object.create(null), { a: 1 }),
    args: () => [{ a: 1 }],
    jasmine: 'pass',
    vitest: 'fail',
  },
  { id: 'toEqual NaN', matcher: 'toEqual', actual: () => NaN, args: () => [NaN], jasmine: 'pass' },
  { id: 'toEqual -0', matcher: 'toEqual', actual: () => 0, args: () => [-0], jasmine: 'fail' },
  { id: 'toEqual str/num', matcher: 'toEqual', actual: () => '1', args: () => [1], jasmine: 'fail' },
  { id: 'toEqual msg', matcher: 'toEqual', actual: () => [1], args: () => [[1], 'msg'], jasmine: 'pass' },
  { id: 'toEqual arr extra prop', matcher: 'toEqual', actual: () => Object.assign([1], { p: 1 }), args: () => [[1]], jasmine: 'fail' },
  { id: 'toEqual nested undef', matcher: 'toEqual', actual: () => ({ a: { b: undefined } }), args: () => [{ a: {} }], jasmine: 'fail' },
  { id: 'toEqual fn', matcher: 'toEqual', actual: () => [Math.max], args: () => [[Math.max]], jasmine: 'pass' },
  { id: 'toEqual error', matcher: 'toEqual', actual: () => new Error('x'), args: () => [new Error('x')], jasmine: 'pass' },
  { id: 'toBeDefined', matcher: 'toBeDefined', actual: () => 0, args: () => [], jasmine: 'pass' },
  { id: 'toBeDefined undef', matcher: 'toBeDefined', actual: () => undefined, args: () => [], jasmine: 'fail' },
  { id: 'toBeDefined msg', matcher: 'toBeDefined', actual: () => null, args: () => ['msg'], jasmine: 'pass' },
  { id: 'toBeUndefined', matcher: 'toBeUndefined', actual: () => undefined, args: () => [], jasmine: 'pass' },
  { id: 'toBeUndefined null', matcher: 'toBeUndefined', actual: () => null, args: () => ['msg'], jasmine: 'fail' },
  { id: 'toBeTruthy', matcher: 'toBeTruthy', actual: () => 'a', args: () => [], jasmine: 'pass' },
  { id: 'toBeTruthy 0', matcher: 'toBeTruthy', actual: () => 0, args: () => ['msg'], jasmine: 'fail' },
  { id: 'toBeFalsy', matcher: 'toBeFalsy', actual: () => '', args: () => [], jasmine: 'pass' },
  { id: 'toBeFalsy NaN', matcher: 'toBeFalsy', actual: () => NaN, args: () => [], jasmine: 'pass' },
  { id: 'toBeNull', matcher: 'toBeNull', actual: () => null, args: () => [], jasmine: 'pass' },
  { id: 'toBeNull undef', matcher: 'toBeNull', actual: () => undefined, args: () => ['msg'], jasmine: 'fail' },
  { id: 'toContain str', matcher: 'toContain', actual: () => 'abc', args: () => ['b'], jasmine: 'pass' },
  { id: 'toContain str msg', matcher: 'toContain', actual: () => 'abc', args: () => ['z', 'msg'], jasmine: 'fail' },
  { id: 'toContain arr', matcher: 'toContain', actual: () => ['a', 'b'], args: () => ['b'], jasmine: 'pass' },
  { id: 'toContain arr obj', matcher: 'toContain', actual: () => [{ a: 1 }], args: () => [{ a: 1 }], jasmine: 'pass', vitest: 'fail' },
  { id: 'toContain arr num/str', matcher: 'toContain', actual: () => [1], args: () => ['1'], jasmine: 'fail' },
  { id: 'not toContain str', matcher: 'toContain', actual: () => 'abc', args: () => ['z'], not: true, jasmine: 'pass' },
  { id: 'toBeLessThan num', matcher: 'toBeLessThan', actual: () => 1, args: () => [2], jasmine: 'pass' },
  { id: 'toBeLessThan str', matcher: 'toBeLessThan', actual: () => 'a', args: () => ['b'], jasmine: 'pass' },
  { id: 'toBeLessThan str fail', matcher: 'toBeLessThan', actual: () => 'b', args: () => ['a'], jasmine: 'fail' },
  { id: 'toBeLessThan date', matcher: 'toBeLessThan', actual: () => new Date(0), args: () => [new Date(1)], jasmine: 'pass' },
  { id: 'toBeLessThan null', matcher: 'toBeLessThan', actual: () => null, args: () => [1], jasmine: 'pass' },
  { id: 'toBeLessThan undef', matcher: 'toBeLessThan', actual: () => undefined, args: () => [1], jasmine: 'fail' },
  { id: 'toBeLessThan msg', matcher: 'toBeLessThan', actual: () => 1, args: () => [2, 'msg'], jasmine: 'pass' },
  { id: 'toBeGreaterThan str', matcher: 'toBeGreaterThan', actual: () => '10', args: () => ['9'], jasmine: 'fail' },
  { id: 'toBeGreaterThan num', matcher: 'toBeGreaterThan', actual: () => 10, args: () => [9], jasmine: 'pass' },
  { id: 'toBeLessThanOrEqual', matcher: 'toBeLessThanOrEqual', actual: () => 'a', args: () => ['a'], jasmine: 'pass' },
  { id: 'toBeGreaterThanOrEqual', matcher: 'toBeGreaterThanOrEqual', actual: () => 2, args: () => [2], jasmine: 'pass' },
  { id: 'not toBeLessThan', matcher: 'toBeLessThan', actual: () => 2, args: () => [1], not: true, jasmine: 'pass' },
  { id: 'toMatch str re', matcher: 'toMatch', actual: () => 'Wallace II', args: () => ['Wallace|II'], jasmine: 'pass' },
  { id: 'toMatch regex', matcher: 'toMatch', actual: () => 'abc', args: () => [/b/], jasmine: 'pass' },
  { id: 'toMatch msg', matcher: 'toMatch', actual: () => 'Hanks', args: () => ['Hanks', 'msg'], jasmine: 'pass' },
  { id: 'toMatch dot', matcher: 'toMatch', actual: () => 'aXc', args: () => ['a.c'], jasmine: 'pass' },
  { id: 'toMatch number', matcher: 'toMatch', actual: () => 111111, args: () => ['111111'], jasmine: 'pass' },
  { id: 'toThrow none', matcher: 'toThrow', actual: () => err('x'), args: () => [], jasmine: 'pass' },
  { id: 'toThrow msg', matcher: 'toThrow', actual: () => err('exact'), args: () => ['exact'], jasmine: 'pass' },
  { id: 'toThrow substr', matcher: 'toThrow', actual: () => err('the term'), args: () => ['term'], jasmine: 'fail' },
  { id: 'toThrow code vs str', matcher: 'toThrow', actual: () => err('m', 404), args: () => ['m'], jasmine: 'fail' },
  {
    id: 'toThrow err same code',
    matcher: 'toThrow',
    actual: () => err('m', 404),
    args: () => [Object.assign(new Error('other'), { code: 404 })],
    jasmine: 'pass',
  },
  { id: 'toThrow err msg', matcher: 'toThrow', actual: () => err('m'), args: () => [new Error('m')], jasmine: 'pass' },
  {
    id: 'toThrow object code extra undefined',
    matcher: 'toThrow',
    actual: () => () => {
      throw Object.assign(new Error('m'), { code: { name: 'code' } });
    },
    args: () => [{ code: { name: 'code', required: undefined } }],
    jasmine: 'fail',
  },
  {
    id: 'toThrow object code equal',
    matcher: 'toThrow',
    actual: () => () => {
      throw Object.assign(new Error('m'), { code: { name: 'code' } });
    },
    args: () => [{ code: { name: 'code' } }],
    jasmine: 'pass',
  },
  { id: 'toThrow no throw', matcher: 'toThrow', actual: () => () => 1, args: () => [], jasmine: 'fail' },
  { id: 'not toThrow', matcher: 'toThrow', actual: () => () => 1, args: () => [], not: true, jasmine: 'pass' },
  { id: 'toThrow two args', matcher: 'toThrow', actual: () => err('a'), args: () => ['a', 'msg'], jasmine: 'pass' },
  {
    id: 'toThrowError class',
    matcher: 'toThrowError',
    actual: () => () => {
      throw new TypeError('t');
    },
    args: () => [TypeError],
    jasmine: 'pass',
  },
  {
    id: 'toThrowError wrong class',
    matcher: 'toThrowError',
    actual: () => () => {
      throw new TypeError('t');
    },
    args: () => [RangeError],
    jasmine: 'fail',
  },
  {
    id: 'toThrowError Error base',
    matcher: 'toThrowError',
    actual: () => () => {
      throw new TypeError('t');
    },
    args: () => [Error],
    jasmine: 'pass',
  },
  { id: 'toHaveSameItems order', matcher: 'toHaveSameItems', actual: () => [1, 2, 3], args: () => [[1, 3, 2], true], jasmine: 'pass' },
  { id: 'toHaveSameItems strict order', matcher: 'toHaveSameItems', actual: () => [1, 2, 3], args: () => [[1, 3, 2]], jasmine: 'fail' },
  {
    id: 'toHaveSameItems objs',
    matcher: 'toHaveSameItems',
    actual: () => [{ a: 1 }, { b: 2 }],
    args: () => [[{ b: 2 }, { a: 1 }], true],
    jasmine: 'pass',
  },
  { id: 'toHaveSameItems undef', matcher: 'toHaveSameItems', actual: () => [{ a: 1, b: undefined }], args: () => [[{ a: 1 }]], jasmine: 'fail' },
  { id: 'toHaveSameItems hash', matcher: 'toHaveSameItems', actual: () => ({ a: 1, b: 2 }), args: () => [{ b: 2, a: 1 }], jasmine: 'pass' },
  { id: 'toHaveSameItems len', matcher: 'toHaveSameItems', actual: () => [1], args: () => [[1, 2]], jasmine: 'fail' },
  { id: 'toBeAnyOf', matcher: 'toBeAnyOf', actual: () => 1, args: () => [[2, 1]], jasmine: 'pass' },
  { id: 'toBeAnyOf miss', matcher: 'toBeAnyOf', actual: () => 3, args: () => [[2, 1]], jasmine: 'fail' },
  { id: 'toBeAnyOf arr', matcher: 'toBeAnyOf', actual: () => ['V'], args: () => [[['V'], ['N']]], jasmine: 'fail' },
  { id: 'any Object', matcher: 'toEqual', actual: () => ({ a: {} }), args: (j) => [{ a: j.any(Object) }], jasmine: 'pass' },
  { id: 'any Object null', matcher: 'toEqual', actual: () => ({ a: null }), args: (j) => [{ a: j.any(Object) }], jasmine: 'fail' },
  { id: 'any Object arr', matcher: 'toEqual', actual: () => ({ a: [] }), args: (j) => [{ a: j.any(Object) }], jasmine: 'pass' },
  { id: 'any Object fn', matcher: 'toEqual', actual: () => ({ a: () => 1 }), args: (j) => [{ a: j.any(Object) }], jasmine: 'fail' },
  { id: 'any String', matcher: 'toEqual', actual: () => ['x'], args: (j) => [[j.any(String)]], jasmine: 'pass' },
  { id: 'any String obj', matcher: 'toEqual', actual: () => [new String('x')], args: (j) => [[j.any(String)]], jasmine: 'pass' },
  { id: 'any Array', matcher: 'toEqual', actual: () => [[1]], args: (j) => [[j.any(Array)]], jasmine: 'pass' },
  { id: 'objectContaining', matcher: 'toEqual', actual: () => ({ a: 1, b: 2 }), args: (j) => [j.objectContaining({ a: 1 })], jasmine: 'pass' },
  {
    id: 'objectContaining nested undef',
    matcher: 'toEqual',
    actual: () => ({ a: { b: 1, c: undefined } }),
    args: (j) => [j.objectContaining({ a: { b: 1 } })],
    jasmine: 'fail',
  },
  {
    id: 'objectContaining missing',
    matcher: 'toEqual',
    actual: () => ({ a: 1 }),
    args: (j) => [j.objectContaining({ z: undefined })],
    jasmine: 'fail',
  },
  {
    id: 'objectContaining inherited',
    matcher: 'toEqual',
    actual: () => Object.create({ a: 1 }),
    args: (j) => [j.objectContaining({ a: 1 })],
    jasmine: 'pass',
  },
  { id: 'arrayContaining', matcher: 'toEqual', actual: () => ['a', 'b', 'c'], args: (j) => [j.arrayContaining(['c', 'a'])], jasmine: 'pass' },
  {
    id: 'arrayContaining objs',
    matcher: 'toEqual',
    actual: () => [{ x: 1 }, { y: 2 }],
    args: (j) => [j.arrayContaining([{ y: 2 }])],
    jasmine: 'pass',
  },
  {
    id: 'arrayContaining undef prop',
    matcher: 'toEqual',
    actual: () => [{ x: 1, z: undefined }],
    args: (j) => [j.arrayContaining([{ x: 1 }])],
    jasmine: 'fail',
  },
  { id: 'arrayContaining dup', matcher: 'toEqual', actual: () => ['a'], args: (j) => [j.arrayContaining(['a', 'a'])], jasmine: 'pass' },
  { id: 'arrayContaining not array', matcher: 'toEqual', actual: () => 'abc', args: (j) => [j.arrayContaining(['a'])], jasmine: 'fail' },
  {
    id: 'toThrow throws undefined',
    matcher: 'toThrow',
    actual: () => () => {
      throw undefined;
    },
    args: () => [],
    jasmine: 'fail',
  },
  {
    id: 'toThrow throws 0',
    matcher: 'toThrow',
    actual: () => () => {
      throw 0;
    },
    args: () => [],
    jasmine: 'fail',
  },
  {
    id: 'toThrow throws null with value',
    matcher: 'toThrow',
    actual: () => () => {
      throw null;
    },
    args: () => ['x'],
    jasmine: 'fail',
  },
  {
    id: 'not toThrow throws undefined',
    matcher: 'toThrow',
    actual: () => () => {
      throw undefined;
    },
    args: () => [],
    not: true,
    jasmine: 'pass',
  },
  { id: 'toMatch g regex reused', matcher: 'toMatch', actual: () => 'aaa', args: () => [/a/g], jasmine: 'pass' },
  { id: 'toMatch number expected', matcher: 'toMatch', actual: () => '1', args: () => [1], jasmine: 'fail' },
];

// what the jasmine.* helpers became in the test cases
const jasmine: Jasmine = {
  any: (ctor: unknown) => (ctor === Object ? hardExpect.anyNonNullObject() : hardExpect.any(ctor)),
  objectContaining: (sample: Record<string, unknown>) => hardExpect.strictObjectContaining(sample),
  arrayContaining: (sample: unknown[]) => hardExpect.strictArrayContaining(sample),
};

const outcome = (c: Case): Outcome => {
  try {
    const assertion = hardExpect(c.actual());
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ((c.not ? assertion.not : assertion) as any)[c.matcher](...c.args(jasmine));
    return 'pass';
  } catch {
    return 'fail';
  }
};

describe('matchers compared with jasmine 3.99', () => {
  for (const c of CASES) {
    it(c.id, () => {
      expect(outcome(c)).toBe(c.vitest ?? c.jasmine);
    });
  }
});
