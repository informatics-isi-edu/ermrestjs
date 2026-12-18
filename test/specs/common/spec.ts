import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as foreignkey from '@isrd-isi-edu/ermrestjs/test/specs/common/tests/01.foreignkey.js';
import * as column from '@isrd-isi-edu/ermrestjs/test/specs/common/tests/02.column.js';
import * as table from '@isrd-isi-edu/ermrestjs/test/specs/common/tests/03.table.js';
import * as catalog from '@isrd-isi-edu/ermrestjs/test/specs/common/tests/04.catalog.js';
import * as visibleCellHeight from '@isrd-isi-edu/ermrestjs/test/specs/common/tests/05.visible_cell_height.js';

runSpec({
  description: 'After introspection, ',
  testCases: [foreignkey, column, table, catalog, visibleCellHeight],
  schemaConfigurations: [
    // this should come first since schema_1 has fk to it.
    '/common/conf/common_schema_2.conf.json',
    '/common/conf/common_schema_1.conf.json',
  ],
});
