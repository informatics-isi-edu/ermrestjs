import { runSpec } from '../../utils/run-spec';
import * as checksum from './tests/01.checksum.js';
import * as uploadObj from './tests/02.upload_obj.js';
import * as updateWUpload from './tests/03.update_w_upload.js';
import * as createWUpload from './tests/04.create_w_upload.js';
import * as pauseCancel from './tests/05.pause_cancel.js';
import * as existingFile from './tests/06.existing_file.js';

runSpec({
  description: 'In upload spec, ',
  testCases: [checksum, uploadObj, updateWUpload, createWUpload, pauseCancel, existingFile],
  schemaConfigurations: ['/upload/conf/upload.conf.json'],
});
