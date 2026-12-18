import { runSpec } from '../../utils/run-spec';
import * as comment from './tests/01.comment';

runSpec({
  description: 'In comment spec, ',
  testCases: [comment],
  schemaConfigurations: ['/comment/conf/comment.conf.json'],
});
