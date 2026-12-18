import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as catalogError from '@isrd-isi-edu/ermrestjs/test/specs/errors/tests/01.catalog_error.js';
import * as schemaError from '@isrd-isi-edu/ermrestjs/test/specs/errors/tests/02.schema_error.js';
import * as tableError from '@isrd-isi-edu/ermrestjs/test/specs/errors/tests/03.table_error.js';
import * as httpRetryError from '@isrd-isi-edu/ermrestjs/test/specs/errors/tests/05.http_retry_error.js';
import * as http401Error from '@isrd-isi-edu/ermrestjs/test/specs/errors/tests/06.http_401_error.js';
import * as http409Error from '@isrd-isi-edu/ermrestjs/test/specs/errors/tests/07.http_409_error';
import * as httpContentError from '@isrd-isi-edu/ermrestjs/test/specs/errors/tests/08.http_content_error.js';
import * as modifierError from '@isrd-isi-edu/ermrestjs/test/specs/errors/tests/09.modifier_error.js';
import * as http400Error from '@isrd-isi-edu/ermrestjs/test/specs/errors/tests/10.http_400_error.js';

runSpec({
  description: 'In error spec, ',
  testCases: [catalogError, schemaError, tableError, httpRetryError, http401Error, http409Error, httpContentError, modifierError, http400Error],
  schemaConfigurations: ['/errors/conf/error.conf.json'],
});
