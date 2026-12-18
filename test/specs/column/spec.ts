import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as columnsList from '@isrd-isi-edu/ermrestjs/test/specs/column/tests/01.columns_list.js';
import * as referenceColumn from '@isrd-isi-edu/ermrestjs/test/specs/column/tests/02.reference_column.js';
import * as pseudoColumn from '@isrd-isi-edu/ermrestjs/test/specs/column/tests/03.pseudo_column.js';
import * as pseudoColumnDisplaySelf from '@isrd-isi-edu/ermrestjs/test/specs/column/tests/04.pseudo_column_display_self.js';
import * as activeList from '@isrd-isi-edu/ermrestjs/test/specs/column/tests/05.active_list.js';
import * as iframeInput from '@isrd-isi-edu/ermrestjs/test/specs/column/tests/06.iframe_input.js';
import * as filePreview from '@isrd-isi-edu/ermrestjs/test/specs/column/tests/07.file_preview.js';

runSpec({
  description: 'For Colummn related APIs,',
  testCases: [columnsList, referenceColumn, pseudoColumn, pseudoColumnDisplaySelf, activeList, iframeInput, filePreview],
  schemaConfigurations: [
    '/column/conf/columns.conf.json',
    '/column/conf/pseudo_column.conf.json',
    '/column/conf/pseudo_column_display_self.conf.json',
    '/column/conf/active_list.conf.json',
    '/column/conf/file_preview.conf.json',
  ],
});
