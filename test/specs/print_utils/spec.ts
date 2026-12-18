import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as printUtils from '@isrd-isi-edu/ermrestjs/test/specs/print_utils/tests/01.print_utils.js';
import * as format from '@isrd-isi-edu/ermrestjs/test/specs/print_utils/tests/02.format.js';

runSpec({
  description: 'Formatters, ',
  testCases: [printUtils, format],
});
