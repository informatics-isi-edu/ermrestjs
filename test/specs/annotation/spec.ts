import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as displayname from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/01.displayname.js';
import * as tableDisplay from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/03.table_display.js';
import * as visibleForeignKeys from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/04.visible_foreign_keys.js';
import * as citation from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/05.citation.js';
import * as catalog from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/06.catalog.js';
import * as sourceDefinitions from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/07.source_definitions.js';
import * as showSavedQueries from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/08.show_saved_queries.js';
import * as showSavedQueriesCatalog from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/09.show_saved_queries_catalog.js';
import * as tableConfig from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/10.table_config.js';
import * as columnDefaults from '@isrd-isi-edu/ermrestjs/test/specs/annotation/tests/11.column_defaults.js';

runSpec({
  description: 'In annotations, ',
  testCases: [
    displayname,
    tableDisplay,
    visibleForeignKeys,
    citation,
    catalog,
    sourceDefinitions,
    showSavedQueries,
    showSavedQueriesCatalog,
    tableConfig,
    columnDefaults,
  ],
  schemaConfigurations: [
    '/annotation/conf/displayname.conf.json',
    '/annotation/conf/table_display.conf.json',
    '/annotation/conf/visible_foreign_keys.json',
    '/annotation/conf/citation.conf.json',
    '/annotation/conf/catalog.conf.json',
    '/annotation/conf/source_definitions.conf.json',
    '/annotation/conf/show_saved_queries.conf.json',
    '/annotation/conf/show_saved_queries_catalog.conf.json',
    '/annotation/conf/table_config.conf.json',
    '/annotation/conf/column_defaults.conf.json',
  ],
});
