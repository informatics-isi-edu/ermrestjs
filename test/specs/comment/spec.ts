import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as comment from '@isrd-isi-edu/ermrestjs/test/specs/comment/tests/01.comment';

runSpec({
  description: 'In comment spec, ',
  testCases: [comment],
  schemaConfigurations: ['/comment/conf/comment.conf.json'],
});
