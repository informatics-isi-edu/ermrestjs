import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as exportTests from '@isrd-isi-edu/ermrestjs/test/specs/export/tests/01.export.js';

runSpec({
  description: 'In export spec, ',
  testCases: [exportTests],
  schemaConfigurations: ['/export/conf/export_table_annot_schema.conf.json', '/export/conf/export_schema_annot_schema.conf.json'],
});
