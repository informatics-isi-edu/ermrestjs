import { runSpec } from '../../utils/run-spec';
import * as faceting from './tests/01.faceting.js';
import * as fastFilter from './tests/02.fast_filter.js';
import * as facetGroup from './tests/03.facet_group.js';

runSpec({
  description: 'In Faceting, ',
  testCases: [faceting, fastFilter, facetGroup],
  schemaConfigurations: ['/faceting/conf/faceting.conf.json', '/faceting/conf/fast_filter.conf.json', '/faceting/conf/facet_group.conf.json'],
});
