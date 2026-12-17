import { runSpec } from '../../utils/run-spec';
import * as agReference from './tests/01.ag_reference.js';

runSpec({
  description: 'In Attributegroup Reference, ',
  testCases: [agReference],
  schemaConfigurations: ['/ag_reference/conf/agref_schema.conf.json'],
});
