import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as agReference from '@isrd-isi-edu/ermrestjs/test/specs/ag_reference/tests/01.ag_reference.js';

runSpec({
  description: 'In Attributegroup Reference, ',
  testCases: [agReference],
  schemaConfigurations: ['/ag_reference/conf/agref_schema.conf.json'],
});
