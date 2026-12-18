/**
 * Imports the schemas, ACLs and annotations the specs need into the test catalog, through ermrest-data-utils.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* eslint-disable @typescript-eslint/no-explicit-any */
const require = createRequire(import.meta.url);
// the same CommonJS instance (and axios) the global setup uses
const ermrestUtils = require('@isrd-isi-edu/ermrest-data-utils');

const settings = () => ({ url: process.env.ERMREST_URL, authCookie: process.env.AUTH_COOKIE });

/*
 * Read fresh each time, since ermrest-data-utils changes the config objects it's given. require.resolve finds the file
 * like the old require did, so a path without its .json extension still works.
 */
const readConfig = (filePath: string): any => JSON.parse(readFileSync(require.resolve(`${process.env.PWD}/test/specs${filePath}`), 'utf8'));

/**
 * Imports all the given schemas with the bulk ermrest API, converting each spec's config file into the settings that
 * ermrest-data-utils expects. Resolves with the catalog id and the imported entities, per schema and table.
 * @param configFilePaths the configuration files, relative to test/specs
 * @param catalogId the catalog to import into
 */
export const importSchemas = async (
  configFilePaths: string[],
  catalogId?: string,
): Promise<{ catalogId?: string; entities: Record<string, Record<string, any[]>> }> => {
  if (!configFilePaths || configFilePaths.length === 0) return { catalogId, entities: {} };

  const catalog: Record<string, any> = {};
  const schemas: Record<string, { path: string; entities?: string }> = {};
  for (const filePath of configFilePaths) {
    const config = readConfig(filePath);
    // copy annotations and ACLs over to the submitted catalog object
    if (config.catalog && typeof config.catalog === 'object') {
      for (const prop in config.catalog) {
        if (catalog[prop]) {
          console.log(prop + ' is already defined on catalog object, overriding previously set value with new one');
        }
        catalog[prop] = config.catalog[prop];
      }
    }
    schemas[config.schema.name] = { path: config.schema.path };
    if (config.entities) schemas[config.schema.name].entities = config.entities.path;
  }

  // the catalog isn't created here, so only its annotations and ACLs are used (default ACLs are set in global-setup.ts)
  if (catalogId) catalog.id = catalogId;

  let data: any;
  try {
    data = await ermrestUtils.createSchemasAndEntities({ ...settings(), setup: { catalog, schemas } });
  } catch (err) {
    console.log('error while importing the schemas.');
    throw err;
  }
  process.env.catalogId = data.catalogId;

  const entities: Record<string, Record<string, any[]>> = {};
  if (data.schemas) {
    for (const schema of Object.values<any>(data.schemas)) {
      entities[schema.name] = {};
      for (const tableName of Object.keys(schema.tables)) {
        entities[schema.name][tableName] = schema.tables[tableName].entities;
      }
    }
    console.log('Attached entities for the schemas');
  }
  return { entities, catalogId: data.catalogId };
};

export const importAcls = async (params: any): Promise<void> => {
  await ermrestUtils.importACLS({ ...settings(), setup: params });
};

export const setCatalogAnnotations = async (id: string, annotations: any): Promise<void> => {
  await ermrestUtils.createOrModifyCatalog({ url: process.env.ERMREST_URL, id }, process.env.AUTH_COOKIE, annotations, null);
};
