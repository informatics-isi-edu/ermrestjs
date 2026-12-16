import { runSpec } from '../../utils/run-spec';
import * as catalogError from './tests/01.catalog_error.js';
import * as schemaError from './tests/02.schema_error.js';
import * as tableError from './tests/03.table_error.js';
import * as httpRetryError from './tests/05.http_retry_error.js';
import * as http401Error from './tests/06.http_401_error.js';
import * as http409Error from './tests/07.http_409_error.js';
import * as httpContentError from './tests/08.http_content_error.js';
import * as modifierError from './tests/09.modifier_error.js';
import * as http400Error from './tests/10.http_400_error.js';

runSpec({
  description: 'In error spec, ',
  testCases: [catalogError, schemaError, tableError, httpRetryError, http401Error, http409Error, httpContentError, modifierError, http400Error],
  schemaConfigurations: ['/errors/conf/error.conf.json'],
});
