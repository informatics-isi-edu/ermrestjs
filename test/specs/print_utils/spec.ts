import { runSpec } from '../../utils/run-spec';
import * as printUtils from './tests/01.print_utils.js';
import * as format from './tests/02.format.js';

runSpec({
  description: 'Formatters, ',
  testCases: [printUtils, format],
});
