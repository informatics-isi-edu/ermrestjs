/**
 * Loads a fresh copy of the built dist/ermrest.js and configures it for the tests.
 */
import { createRequire } from 'node:module';
import * as importUtils from '@isrd-isi-edu/ermrestjs/test/utils/ermrest-import';

const require = createRequire(import.meta.url);

// a fresh copy on every call, so each caller gets its own ERMrest instance
const requireFresh = (path: string) => {
  const id = require.resolve(path);
  delete require.cache[id];
  return require(id);
};

export const init = (options: { url?: string; authCookie?: string } = {}) => {
  const url = options.url || (process.env.ERMREST_URL as string);
  const authCookie = options.authCookie || (process.env.AUTH_COOKIE as string);

  const ermRest = requireFresh(`${process.env.PWD}/dist/ermrest.js`);
  // nock only works with the configured http client. Node's CommonJS axios, the same instance ermrest-data-utils uses
  ermRest.configure(require('axios'), require('q'));
  // after configure: setUserCookie sets the cookie on the http client that configure installs
  ermRest.setUserCookie(authCookie);

  return {
    ermrestUtils: require('@isrd-isi-edu/ermrest-data-utils'),
    ermRest,
    url,
    authCookie,
    restrictedAuthCookie: process.env.RESTRICTED_AUTH_COOKIE,
    importUtils,
  };
};
