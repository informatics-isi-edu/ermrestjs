import { runSpec } from '../../utils/run-spec';
import * as reference from './tests/01.reference.js';
import * as relatedReference from './tests/02.related_reference.js';
import * as referenceSort from './tests/03.reference_sort.js';
import * as paging from './tests/04.paging.js';
import * as referenceValues from './tests/05.reference_values.js';
import * as permissionsAcls from './tests/06_1.permissions_acls.js';
import * as permissionsAnnotations from './tests/06_2.permissions_annotations.js';
import * as contextualize from './tests/07.contextualize.js';
import * as alternativeTables from './tests/08.alternative_tables.js';
import * as appLinking from './tests/09.app_linking.js';
import * as update from './tests/10.update.js';
import * as deleteTests from './tests/11.delete.js';
import * as referenceValuesEdit from './tests/12.reference_values_edit.js';
import * as search from './tests/13.search.js';
import * as aggregates from './tests/15.aggregates.js';
import * as disabledSystemColumns from './tests/16.disabled_system_columns.js';
import * as referencePreFormatValues from './tests/17.reference_pre_format_values.js';
import * as commentDisplayInline from './tests/18.comment_display_inline.js';
import * as commentDisplayRelated from './tests/19.comment_display_related.js';
import * as bulkCreateForeignKeys from './tests/20.bulk_create_foreign_keys.js';
import * as resultset from './tests/21.resultset.js';

runSpec({
  description: 'In reference,',
  testCases: [
    reference,
    relatedReference,
    referenceSort,
    paging,
    referenceValues,
    permissionsAcls,
    permissionsAnnotations,
    contextualize,
    alternativeTables,
    appLinking,
    update,
    deleteTests,
    referenceValuesEdit,
    search,
    aggregates,
    disabledSystemColumns,
    referencePreFormatValues,
    commentDisplayInline,
    commentDisplayRelated,
    resultset,
    bulkCreateForeignKeys,
  ],
  schemaConfigurations: [
    '/reference/conf/generated.conf.json',
    '/reference/conf/generated_table.conf.json',
    '/reference/conf/immutable.conf.json',
    '/reference/conf/nondeletable.conf.json',
    '/reference/conf/reference.conf.json',
    '/reference/conf/reference_2.conf.json',
    '/reference/conf/reference_altTables.conf.json',
    '/reference/conf/update.conf.json',
    '/reference/conf/delete.conf.json',
    '/reference/conf/aggregate.conf.json',
    '/reference/conf/permission.conf.json',
    '/reference/conf/search.conf.json',
    '/reference/conf/comment_display_inline.conf.json',
    '/reference/conf/comment_display_related.conf.json',
    '/reference/conf/resultset.conf.json',
    '/reference/conf/bulk_create_foreign_keys.conf.json',
  ],
});
