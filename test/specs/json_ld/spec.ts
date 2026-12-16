import { runSpec } from '../../utils/run-spec';
import * as referenceGoogleDataset from './tests/01.reference_google_dataset.js';
import * as jsonLdValidator from './tests/02.json_ld_validator.js';

runSpec({
  description: 'In annotations, ',
  testCases: [referenceGoogleDataset, jsonLdValidator],
  schemaConfigurations: ['/json_ld/conf/google_metadata.conf'],
});
