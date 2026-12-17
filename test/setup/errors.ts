/**
 * Keeps axios errors readable in the test output, and keeps cookies out of it:
 * - console.log/dir/info/warn/error print an axios error as one line: method, URL, status and the start of the response body.
 * - Every webauthn cookie value in console output is replaced with <hidden> (ermrest-data-utils logs the cookie it's given).
 *   The main process also redacts everything written to stdout and stderr, which covers the reporters' failure messages and diffs.
 * - A test that fails with an axios error reports the method, URL and status in its message.
 *   Hooks and done.fail don't go through onTestFailed, so run-spec.ts and jasmine-to-vitest.ts call readableError themselves.
 */
import { format, inspect } from 'node:util';
import { beforeEach, onTestFailed } from 'vitest';

type AxiosLikeError = Error & {
  isAxiosError?: boolean;
  code?: string;
  config?: { method?: string; url?: string };
  response?: { status?: number; statusText?: string; data?: unknown };
  status?: number;
};

const MAX_BODY_LENGTH = 300;

const isAxiosError = (value: unknown): value is AxiosLikeError =>
  !!value && typeof value === 'object' && ((value as AxiosLikeError).isAxiosError === true || (value as AxiosLikeError).name === 'AxiosError');

const shortBody = (data: unknown): string => {
  if (data === undefined || data === null || data === '') return '';
  let text: string;
  try {
    text = typeof data === 'string' ? data : JSON.stringify(data);
  } catch {
    return '';
  }
  text = text.replace(/\s+/g, ' ').trim();
  return text.length > MAX_BODY_LENGTH ? text.slice(0, MAX_BODY_LENGTH) + '...' : text;
};

// e.g. "GET https://host/ermrest/catalog/1 -> 404 Not Found: Catalog 1 not found."
const requestSummary = (err: AxiosLikeError): string => {
  const method = (err.config?.method || '').toUpperCase();
  const request = [method, err.config?.url].filter(Boolean).join(' ') || 'request';
  const status = err.response?.status ?? err.status;
  const outcome = status ? `${status}${err.response?.statusText ? ' ' + err.response.statusText : ''}` : err.code || 'no response';
  const body = shortBody(err.response?.data);
  return `${request} -> ${outcome}${body ? ': ' + body : ''}`;
};

const withSummary = (message: string, summary: string) => (message.includes(summary) ? message : `${message} (${summary})`);

/**
 * For an axios error that is about to fail a test or hook: adds the request summary to its message, and hides the
 * request details (config with headers, request, response) from reporters. Changes the error in place and returns it.
 * Other values are returned as-is.
 */
export const readableError = <T>(err: T): T => {
  if (isAxiosError(err)) {
    err.message = withSummary(err.message, requestSummary(err));
    // vitest serializes errors through toJSON, and AxiosError's includes the request config
    const { name, message, code } = err;
    const status = err.response?.status ?? err.status;
    Object.defineProperty(err, 'toJSON', { value: () => ({ name, message, code, status }), enumerable: false, configurable: true });
    for (const key of ['config', 'request', 'response'] as const) {
      if (key in err) Object.defineProperty(err, key, { enumerable: false });
    }
  }
  return err;
};

const describeForConsole = (value: unknown): unknown =>
  isAxiosError(value) ? `${value.name}: ${withSummary(value.message, requestSummary(value))}` : value;

// the cookie values from the environment: as set, the bare token, and URL-encoded
const cookieSecrets = (): string[] => {
  const secrets = new Set<string>();
  for (const cookie of [process.env.AUTH_COOKIE, process.env.RESTRICTED_AUTH_COOKIE]) {
    if (!cookie) continue;
    const token = cookie.replace(/^\s*webauthn=/, '').replace(/;\s*$/, '');
    for (const value of [cookie, token]) {
      secrets.add(value);
      secrets.add(encodeURIComponent(value));
    }
  }
  // longest first, so a token inside a longer value doesn't break that value's match
  return [...secrets].filter((value) => value.length > 8).sort((a, b) => b.length - a.length);
};

export const redactCookies = (text: string): string => {
  let result = text.replace(/(webauthn=)[^;\s'"]+/g, '$1<hidden>');
  for (const secret of cookieSecrets()) {
    result = result.split(secret).join('<hidden cookie>');
  }
  return result;
};

/**
 * Formats console arguments the way console.log does, with axios errors summarized and cookies hidden.
 */
export const formatForOutput = (...args: unknown[]): string => redactCookies(format(...args.map(describeForConsole)));

let consoleFilterInstalled = false;
/**
 * Routes console output through formatForOutput.
 */
export const installConsoleFilter = (): void => {
  if (consoleFilterInstalled) return;
  consoleFilterInstalled = true;
  for (const method of ['log', 'info', 'warn', 'error'] as const) {
    const original = console[method].bind(console);
    console[method] = (...args: unknown[]) => original(formatForOutput(...args));
  }
  const log = console.log.bind(console);
  console.dir = (value: unknown, options?: object) => log(inspect(describeForConsole(value), options));
};

let outputFilterInstalled = false;
/**
 * Redacts cookies in everything written to stdout and stderr. Installed by the global setup in vitest's main process,
 * where the reporters print failure messages, diffs and stacks, and the workers' console output.
 */
export const installOutputFilter = (): void => {
  if (outputFilterInstalled) return;
  outputFilterInstalled = true;
  for (const stream of [process.stdout, process.stderr]) {
    const write = stream.write.bind(stream) as (chunk: unknown, ...rest: unknown[]) => boolean;
    stream.write = ((chunk: unknown, ...rest: unknown[]) => {
      if (typeof chunk === 'string') return write(redactCookies(chunk), ...rest);
      if (Buffer.isBuffer(chunk)) return write(redactCookies(chunk.toString('utf8')), ...rest);
      return write(chunk, ...rest);
    }) as typeof stream.write;
  }
};

/**
 * True when this module runs as a test setup file (inside a test worker), false when it's imported by the global setup.
 */
const inTestWorker = typeof (globalThis as { it?: unknown }).it === 'function';

if (inTestWorker) {
  installConsoleFilter();

  /*
   * An axios error thrown straight out of a test is serialized with its request config: summarize it, then drop config
   * and headers from the report. Errors that went through readableError already have their summary and no config.
   */
  beforeEach(() => {
    onTestFailed(({ task }) => {
      for (const error of (task.result?.errors || []) as Array<AxiosLikeError & Record<string, unknown>>) {
        if (!error || error.name !== 'AxiosError') continue;
        if (error.config) error.message = withSummary(error.message, requestSummary(error));
        delete error.config;
        delete error.request;
        delete error.response;
      }
    });
  });
}
