import { runSpec } from '../../utils/run-spec';
import * as columnsList from './tests/01.columns_list.js';
import * as referenceColumn from './tests/02.reference_column.js';
import * as pseudoColumn from './tests/03.pseudo_column.js';
import * as pseudoColumnDisplaySelf from './tests/04.pseudo_column_display_self.js';
import * as activeList from './tests/05.active_list.js';
import * as iframeInput from './tests/06.iframe_input.js';
import * as filePreview from './tests/07.file_preview.js';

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
