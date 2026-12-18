import { runSpec } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import * as checksum from '@isrd-isi-edu/ermrestjs/test/specs/upload/tests/01.checksum.js';
import * as uploadObj from '@isrd-isi-edu/ermrestjs/test/specs/upload/tests/02.upload_obj.js';
import * as updateWUpload from '@isrd-isi-edu/ermrestjs/test/specs/upload/tests/03.update_w_upload.js';
import * as createWUpload from '@isrd-isi-edu/ermrestjs/test/specs/upload/tests/04.create_w_upload.js';
import * as pauseCancel from '@isrd-isi-edu/ermrestjs/test/specs/upload/tests/05.pause_cancel.js';
import * as existingFile from '@isrd-isi-edu/ermrestjs/test/specs/upload/tests/06.existing_file.js';

runSpec({
  description: 'In upload spec, ',
  testCases: [checksum, uploadObj, updateWUpload, createWUpload, pauseCancel, existingFile],
  schemaConfigurations: ['/upload/conf/upload.conf.json'],
});
