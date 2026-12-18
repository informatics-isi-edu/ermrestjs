/**
 * Helpers shared by the test cases.
 */
import * as ermrestImport from '@isrd-isi-edu/ermrestjs/test/utils/ermrest-import';
import type { TestOptions } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';

/* eslint-disable @typescript-eslint/no-explicit-any */
// a jasmine-style done callback, still used by the JavaScript test cases
type Done = { (): void; fail: (err?: unknown) => void };

/**
 * Verifies that the returned data is the same as the submitted data.
 * @param pageData data returned from the update request
 * @param tuples tuples sent to the database for the update
 * @param sortBy column used to sort both lists the same way
 */
export const checkPageValues = (pageData: any[], tuples: any[], sortBy: string) => {
  pageData.sort((a, b) => a[sortBy].toString().localeCompare(b[sortBy].toString()));
  tuples.sort((a, b) => a._data[sortBy].toString().localeCompare(b._data[sortBy].toString()));

  for (let i = 0; i < pageData.length; i++) {
    const tupleData = tuples[i]._data;
    const responseData = pageData[i];
    for (const columnName of Object.keys(tupleData)) {
      expect(responseData[columnName], `Value ${responseData[columnName]} for column ${columnName} does not match tuple data value`).toBe(
        tupleData[columnName],
      );
    }
  }
};

export const checkColumnList = (columns: any[], expectedColNames: unknown[], message?: string) => {
  expect(
    columns.map((col) => {
      // the name for pseudoColumns is a hash, this way of testing it is easier to read
      if (col.isPathColumn) return col.sourceObject.source;
      if (col.isPseudo && (col.isKey || col.isForeignKey || col.isInboundForeignKey)) return col._constraintName;
      return col.name;
    }),
    message,
  ).toEqual(expectedColNames);
};

export const removeCachedCatalog = (ERMrest: any, catalogId: string) => {
  const server = ERMrest.ermrestFactory.getServer(process.env.ERMREST_URL, { cid: 'test' });
  delete server.catalogs._catalogs[catalogId];
  ERMrest._clearConstraintNames();
};

export const setCatalogAcls = (
  ERMrest: any,
  done: Done,
  uri: string,
  catalogId: string,
  acls: any,
  cb: (reference: any) => void,
  userCookie?: string,
) => {
  ermrestImport
    .importAcls(acls)
    .then(() => {
      removeCachedCatalog(ERMrest, catalogId);
      if (userCookie) {
        ERMrest.setUserCookie(userCookie);
      } else {
        ERMrest.resetUserCookie();
      }
      return ERMrest.resolve(uri, { cid: 'test' });
    })
    .then((response: any) => {
      cb(response);
      done();
    })
    .catch((err: unknown) => {
      console.log('failed to set catalog ACLs');
      console.dir(err);
      done.fail(err);
    });
};

export const resetCatalogAcls = (done: Done, acls: any) => {
  ermrestImport.importAcls(acls).then(
    () => done(),
    (err: unknown) => done.fail(err),
  );
};

export const findEntity = (options: TestOptions, currSchema: string, currTable: string, keyName: string, keyValue: unknown) =>
  // eslint-disable-next-line eqeqeq -- the test data mixes numbers and strings
  options.entities[currSchema][currTable].filter((e: any) => e[keyName] == keyValue)[0];

export const findEntityRID = (options: TestOptions, currSchema: string, currTable: string, keyName: string, keyValue: unknown) => {
  const row = findEntity(options, currSchema, currTable, keyName, keyValue);
  return row ? row.RID : '';
};

/**
 * Sets the catalog annotations, and replaces the catalog attached to the test options with the updated one.
 */
export const setCatalogAnnotations = async (testOptions: TestOptions, annotations: any): Promise<void> => {
  await ermrestImport.setCatalogAnnotations(testOptions.catalogId, annotations);
  removeCachedCatalog(testOptions.ermRest, testOptions.catalogId);
  testOptions.catalog = await testOptions.server.catalogs.get(testOptions.catalogId);
};

/**
 * Resolves with the error the promise rejects with, and fails right away when it resolves instead. For the JS pattern
 * `promise.then(null, (err) => { ...; done(); })`, which only checked rejections and timed out on success.
 */
export const getRejection = async (promise: Promise<unknown>): Promise<any> => {
  try {
    await promise;
  } catch (err) {
    return err;
  }
  throw new Error('expected the promise to reject, but it resolved');
};

export class DeferredPromise<T = unknown> {
  promise: Promise<T>;
  resolve!: (value: T) => void;
  reject!: (reason?: unknown) => void;
  constructor() {
    this.promise = new Promise<T>((resolve, reject) => {
      this.resolve = resolve;
      this.reject = reject;
    });
  }
}

export const appLinkFn = (tag: string, location: { path: string }) => {
  const chaiseURL = 'https://example.org/chaise';
  const urls: Record<string, string> = {
    'tag:isrd.isi.edu,2016:chaise:record': chaiseURL + '/record',
    'tag:isrd.isi.edu,2016:chaise:record-two': chaiseURL + '/record-two',
    'tag:isrd.isi.edu,2016:chaise:viewer': chaiseURL + '/viewer',
    'tag:isrd.isi.edu,2016:chaise:search': chaiseURL + '/search',
    'tag:isrd.isi.edu,2016:chaise:recordset': chaiseURL + '/recordset',
  };
  return (urls[tag] || urls['tag:isrd.isi.edu,2016:chaise:record']) + '/' + location.path;
};

/**
 * Resolves a reference for the given schema and table, and optional facets.
 */
export const resolveURL = (options: TestOptions, schemaName: string, tableName: string, facets?: object) => {
  const catalogId = process.env.DEFAULT_CATALOG;
  let url = `${options.url}/catalog/${catalogId}/entity/${schemaName}:${tableName}`;
  if (facets && typeof facets === 'object') {
    url += `/*::facets::${options.ermRest.encodeFacet(facets)}}`;
  }
  return options.ermRest.resolve(url, { cid: 'test' });
};
