import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as referenceGoogleDataset from '@isrd-isi-edu/ermrestjs/test/specs/json_ld/tests/01.reference_google_dataset.js';
import * as jsonLdValidator from '@isrd-isi-edu/ermrestjs/test/specs/json_ld/tests/02.json_ld_validator.js';

runSpec({
  description: 'In annotations, ',
  testCases: [referenceGoogleDataset, jsonLdValidator],
  schemaConfigurations: ['/json_ld/conf/google_metadata.conf'],
});
