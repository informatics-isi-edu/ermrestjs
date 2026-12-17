import { runSpec } from '../../utils/run-spec';
import * as parser from './tests/01.parser.js';

runSpec({
  description: 'In parser,',
  testCases: [parser],
  schemaConfigurations: ['/parser/conf/parser.conf.json'],
});
