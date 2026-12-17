import { runSpec } from '../../utils/run-spec';
import * as foreignkey from './tests/01.foreignkey.js';
import * as column from './tests/02.column.js';
import * as table from './tests/03.table.js';
import * as catalog from './tests/04.catalog.js';
import * as visibleCellHeight from './tests/05.visible_cell_height.js';

runSpec({
  description: 'After introspection, ',
  testCases: [foreignkey, column, table, catalog, visibleCellHeight],
  schemaConfigurations: [
    // this should come first since schema_1 has fk to it.
    '/common/conf/common_schema_2.conf.json',
    '/common/conf/common_schema_1.conf.json',
  ],
});
