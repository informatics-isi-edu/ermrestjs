import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as parser from '@isrd-isi-edu/ermrestjs/test/specs/parser/tests/01.parser.js';

runSpec({
  description: 'In parser,',
  testCases: [parser],
  schemaConfigurations: ['/parser/conf/parser.conf.json'],
});
