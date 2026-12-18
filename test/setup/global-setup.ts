/**
 * Runs once before all specs: sets up the users' cookies, then creates the catalog that every spec imports its schemas into.
 * The catalog id is passed to the test workers through process.env.DEFAULT_CATALOG.
 */
import { execSync, spawnSync } from 'node:child_process';
import axios from 'axios';
import { importData, tear } from '@isrd-isi-edu/ermrest-data-utils';
import { installConsoleFilter, installOutputFilter, readableError } from '@isrd-isi-edu/ermrestjs/test/setup/errors';

const authnSessionURL = () => (process.env.ERMREST_URL as string).replace('ermrest', 'authn') + '/session';

// logs in on the CI server and returns the webauthn cookie
const login = async (username: string, password: string): Promise<string> => {
  const res = await axios({ url: authnSessionURL(), method: 'POST', data: `username=${username}&password=${password}` });
  const cookieName = 'webauthn';
  const value = (res.headers['set-cookie'] || []).find((c: string) => c.includes(cookieName))?.match(new RegExp(`^${cookieName}=(.+?);`))?.[1];
  if (!value) {
    throw new Error(`Unable to retrieve the cookie for ${username}: set-cookie was not in the response`);
  }
  return `${cookieName}=${value};`;
};

const deleteCatalog = (catalogId: string) =>
  tear({ setup: { catalog: {} }, catalogId, url: process.env.ERMREST_URL, authCookie: process.env.AUTH_COOKIE });

/*
 * Same as deleteCatalog, run as a child process so it can be waited for synchronously. It ignores SIGINT, so pressing
 * Ctrl+C again doesn't stop the delete, treats an already deleted catalog (404) as done, and prints only the error message
 * (an axios error would include the cookie). Its output goes through the parent's redaction.
 */
const DELETE_CATALOG_SCRIPT = `
process.on('SIGINT', () => {});
require('@isrd-isi-edu/ermrest-data-utils')
  .tear({ setup: { catalog: {} }, catalogId: process.env.DEFAULT_CATALOG, url: process.env.ERMREST_URL, authCookie: process.env.AUTH_COOKIE })
  .then(() => process.exit(0), (err) => {
    const status = err && ((err.response && err.response.status) || err.status);
    if (status === 404) process.exit(0);
    console.error('Unable to delete catalog ' + process.env.DEFAULT_CATALOG + ': ' + ((err && err.message) || err));
    process.exit(1);
  });
`;
const DELETE_TIMEOUT_MS = 60_000;

// deletes the catalog synchronously, so it also works in 'exit' and SIGINT handlers; returns whether it succeeded
const deleteCatalogSync = (catalogId: string): boolean => {
  const res = spawnSync(process.execPath, ['-e', DELETE_CATALOG_SCRIPT], {
    cwd: process.cwd(),
    env: { ...process.env, DEFAULT_CATALOG: catalogId },
    stdio: ['ignore', 'pipe', 'pipe'],
    encoding: 'utf8',
    timeout: DELETE_TIMEOUT_MS,
  });
  if (res.stdout) process.stdout.write(res.stdout);
  if (res.stderr) process.stderr.write(res.stderr);
  if (res.status === 0) return true;
  const reason = res.error ? res.error.message : `exit code ${res.status ?? res.signal}`;
  process.stderr.write(`Catalog ${catalogId} may not have been deleted (${reason}). Delete it manually.\n`);
  return false;
};

async function createCatalog() {
  if (process.env.CI) {
    process.env.ERMREST_URL = `http://${execSync('hostname').toString().trim()}/ermrest`;
    process.env.AUTH_COOKIE = await login('test1', 'dummypassword');
    process.env.RESTRICTED_AUTH_COOKIE = await login('test2', 'dummypassword');
  }

  for (const name of ['ERMREST_URL', 'AUTH_COOKIE']) {
    if (!process.env[name]) {
      throw new Error(`${name} environment variable is not set. See docs/dev-docs/unit-test.md`);
    }
  }

  if (process.env.RESTRICTED_AUTH_COOKIE) {
    const res = await axios({ url: authnSessionURL(), method: 'GET', headers: { Cookie: process.env.RESTRICTED_AUTH_COOKIE } });
    process.env.RESTRICTED_AUTH_COOKIE_ID = res.data.client.id;
  }

  /*
   * Create the catalog last, so a failure above can't leave one behind. importData creates the catalog and then sets its
   * ACLs; if that second step fails, it rejects with the new catalogId, so delete it before failing.
   */
  let data: { catalogId: string | number };
  try {
    data = await importData({
      setup: { catalog: { acls: { enumerate: ['*'] } } },
      url: process.env.ERMREST_URL,
      authCookie: process.env.AUTH_COOKIE,
    });
  } catch (err) {
    const orphan = (err as { catalogId?: string | number } | null)?.catalogId;
    if (orphan !== undefined) deleteCatalogSync(String(orphan));
    throw err;
  }
  const catalogId = String(data.catalogId);
  process.env.DEFAULT_CATALOG = catalogId;
  console.log(`Created catalog ${catalogId}`);

  /*
   * On Ctrl+C vitest stops without running the teardown below, so the catalog is deleted right away, synchronously.
   * Under npx the SIGINT arrives twice (from the terminal and forwarded by npm), and vitest's own listeners only handle the
   * first, so without this listener the second one would kill the process before any 'exit' handler runs.
   * The 'exit' handler covers any other early exit. Both stay until the teardown's delete has succeeded.
   */
  let deleted = false;
  const deleteNow = () => {
    if (deleted) return;
    deleted = true;
    deleteCatalogSync(catalogId);
  };
  const onSigint = () => {
    deleteNow();
    process.exit(130);
  };
  process.on('exit', deleteNow);
  process.on('SIGINT', onSigint);

  return async () => {
    if (deleted) return;
    try {
      await deleteCatalog(catalogId);
      deleted = true;
      console.log(`Deleted catalog ${catalogId}`);
    } finally {
      // if the delete failed, deleteNow retries it once more on exit
      process.off('SIGINT', onSigint);
      if (deleted) process.off('exit', deleteNow);
    }
  };
}

export default async function setup() {
  installConsoleFilter();
  installOutputFilter();
  try {
    return await createCatalog();
  } catch (err) {
    throw readableError(err);
  }
}
