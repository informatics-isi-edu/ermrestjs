import * as uploadUtils from '@isrd-isi-edu/ermrestjs/test/specs/upload/utils.js';
import childProcess from 'child_process';

export const execute = function (options) {
  var exec = childProcess.execSync;

  describe('For verifying the upload object, ', function () {
    var schemaName = 'upload',
      tableName = 'file',
      columnName = 'uri',
      chunkSize = 128000,
      reference,
      column,
      filePath,
      uploadObj,
      chunkUrl,
      filePathDiffName,
      uploadObjDiffName;

    var serverUri = options.url.replace('/ermrest', '');
    var baseUri = options.url + '/catalog/' + process.env.DEFAULT_CATALOG + '/entity/' + schemaName + ':' + tableName;

    var file = {
      name: 'testfile500kb.png',
      size: 512000,
      displaySize: '500KB',
      type: 'image/png',
      hash: '4b178700e5f3b15ce799f2c6c1465741',
      hash_64: 'SxeHAOXzsVznmfLGwUZXQQ==',
    };

    // should be same file as
    var fileDiffName = {
      name: 'diff_testfile500kb.png',
      size: 512000,
      displaySize: '500KB',
      type: 'image/png',
      hash: '4b178700e5f3b15ce799f2c6c1465741',
      hash_64: 'SxeHAOXzsVznmfLGwUZXQQ==',
    };

    var firstTime = Date.now();
    var validRow = {
      timestamp: firstTime,
      uri: { md5_hex: file.hash },
    };

    var serverFilePath = '/hatrac/js/ermrestjs/' + validRow.timestamp + '/' + file.hash;

    beforeAll(function (done) {
      filePath = 'test/specs/upload/files/' + file.name;
      filePathDiffName = 'test/specs/upload/files/' + fileDiffName.name;

      exec('perl -e \'print "\\x01" x ' + file.size + "' > " + filePath);
      exec('cp ' + filePath + ' ' + filePathDiffName);

      file.file = uploadUtils.createMockFile(filePath);
      fileDiffName.file = uploadUtils.createMockFile(filePathDiffName);

      options.ermRest.resolve(baseUri, { cid: 'test' }).then(
        function (response) {
          reference = response;

          column = reference.columns.find(function (c) {
            return c.name == columnName;
          });

          if (!column) {
            console.log('Unable to find column ' + columnName);
            done.fail();
            return;
          }

          done();
        },
        function (err) {
          console.dir(err);
          done.fail();
        },
      );
    });

    it('should have properties set appropriately by its constructor.', function () {
      uploadObj = new options.ermRest.Upload(file.file, {
        column: column,
        reference: reference,
        chunkSize: chunkSize,
      });

      expect(uploadObj.PART_SIZE, 'chunk size is incorrect').toBe(chunkSize);
      expect(uploadObj.CHUNK_QUEUE_SIZE, 'chunk queue size is incorrect').toBe(4);
      expect(uploadObj.file, 'file is not an Object').toEqual(file.file);
      expect(uploadObj.column, 'column is incorrect').toEqual(column);

      // reference associated
      expect(uploadObj.reference, 'reference is incorrect').toEqual(reference);
      expect(uploadObj.SERVER_URI, 'server uri is incorrect').toBe(serverUri);
      expect(uploadObj.http, 'http is incorrect').toEqual(reference._server.http);

      // initial values
      expect(uploadObj.isPaused, 'is paused is incorrect').toBeFalsy();
      expect(uploadObj.chunks, 'chunks is incorrect').toBeDefined();
    });

    it('should have a file the same as the one that was uploaded.', function () {
      expect(uploadObj.file.path, 'file path is incorrect').toBe(filePath);
      expect(uploadObj.file.name, 'file name is incorrect').toBe(file.name);
      expect(uploadObj.file.type, 'file type is incorrect').toBe(file.type);
      expect(uploadObj.file.size, 'file size is incorrect').toBe(file.size);
    });

    it('should verify the URL functions.', function (done) {
      expect(uploadObj.validateURL(validRow)).toBe(true);

      uploadObj.calculateChecksum(validRow).then(
        function (url) {
          expect(url, 'File generated url is incorrect after calculating the checksum').toBe(serverFilePath);

          expect(validRow.filename, 'Valid row name is incorrect').toBe(file.name);
          expect(validRow.bytes, 'Valid row size is incorrect').toBe(file.size);
          expect(validRow.checksum, 'Valid row hash is incorrect').toBe(file.hash);

          expect(uploadObj.hash instanceof options.ermRest.Checksum, 'hash is not of type ermRest.Checksum').toBeTruthy();

          // calculateChecksum() calls generateUrl(), verify values are set properly on uploadObj
          expect(uploadObj.url, 'url is incorrect').toBe(serverFilePath);
          expect(uploadObj.chunkUrl, 'chunk url is incorrect').toBeFalsy();
          expect(uploadObj.fileExistsFlag, 'file exists flag is incorrect').toBeFalsy();
          expect(uploadObj.completed, 'completed is incorrect').toBeFalsy();
          expect(uploadObj.jobDone, 'job done is incorrect').toBeFalsy();

          expect(uploadObj._getAbsoluteUrl(uploadObj.url), 'absolute url is incorrect').toBe(serverUri + serverFilePath);

          done();
        },
        function (err) {
          console.dir(err);
          done.fail();
        },
      );
    });

    it("should verify the job doesn't exist yet and neither does the file.", function (done) {
      uploadObj
        ._getExistingJobStatus()
        .then(function (response) {
          expect(response, 'Job status is defined').not.toBeDefined();

          return uploadObj.fileExists();
        })
        .then(function (response) {
          expect(response, 'Server file path is incorrect').toBe(serverFilePath);

          done();
        })
        .catch(function (err) {
          console.dir(err);
          done.fail(err);
        });
    });

    it('should verify the upload job is created.', function (done) {
      uploadObj.createUploadJob().then(
        function (response) {
          chunkUrl = response;
          expect(response.startsWith(serverFilePath), 'Upload job file path is incorrect').toBeTruthy();
          done();
        },
        function (err) {
          console.dir(err);
          done.fail(err);
        },
      );
    });

    it('should verify the job now exists but the file does not yet.', function (done) {
      uploadObj
        ._getExistingJobStatus()
        .then(function (response) {
          expect(response, 'Job status is not defined').toBeDefined();
          var data = response.data;

          expect(data.url, 'Job status chunk url is incorrect').toBe(chunkUrl);
          expect(data.target, 'Job status server file path is incorrect').toBe(serverFilePath);
          expect(data['content-md5'], 'Job status hash 64 is incorrect').toBe(file.hash_64);
          expect(data['content-length'], 'Job status size is incorrect').toBe(file.size);
          expect(data['content-type'], 'Job status type is incorrect').toBe(file.type);
          expect(data['chunk-length'], 'Job status chunk size is incorrect').toBe(chunkSize);

          return uploadObj.fileExists();
        })
        .then(function (response) {
          expect(response, 'Server file path is incorrect').toBe(serverFilePath);

          done();
        })
        .catch(function (err) {
          console.dir(err);
          done.fail();
        });
    });

    it('reports the progress until all the chunks are uploaded', async () => {
      let progressCalls = 0;
      let lastUploaded = 0;
      const url = await uploadObj.start(0, (uploaded, fileSize) => {
        progressCalls++;
        lastUploaded = uploaded;
        expect(fileSize).toBe(file.size);
        expect(uploaded).toBeLessThanOrEqual(file.size);
      });

      expect(url).toBe(serverFilePath);
      expect(uploadObj.isPaused).toBe(false);
      expect(uploadObj.completed).toBe(true);
      expect(uploadObj.chunks.length).toBe(file.size / chunkSize);
      uploadObj.chunks.forEach((chunk) => {
        expect(chunk.completed).toBe(true);
        expect(chunk.progress).toBe(chunkSize);
      });

      // called after each chunk is uploaded (and while the chunks are being uploaded)
      expect(progressCalls).toBeGreaterThanOrEqual(uploadObj.chunks.length);
      expect(lastUploaded).toBe(file.size);
    });

    it('should complete the upload.', function (done) {
      uploadObj.completeUpload().then(
        function (response) {
          expect(response.startsWith(serverFilePath + ':'), 'Upload job file path is incorrect').toBeTruthy();
          expect(uploadObj.jobDone, 'Upload job is not complete').toBeTruthy();

          done();
        },
        function (err) {
          console.dir(err);
          done.fail();
        },
      );
    });

    // test trying to upload the same file but with a different file.name
    describe('now trying to upload the same file again with a different file name', function () {
      it('should have properties set appropriately by its constructor.', function () {
        uploadObjDiffName = new options.ermRest.Upload(fileDiffName.file, {
          column: column,
          reference: reference,
          chunkSize: chunkSize,
        });

        expect(uploadObjDiffName.PART_SIZE, 'chunk size is incorrect').toBe(chunkSize);
        expect(uploadObjDiffName.CHUNK_QUEUE_SIZE, 'chunk queue size is incorrect').toBe(4);
        expect(uploadObjDiffName.file, 'file is not an Object').toEqual(fileDiffName.file);
        expect(uploadObjDiffName.column, 'column is incorrect').toEqual(column);

        // reference associated
        expect(uploadObjDiffName.reference, 'reference is incorrect').toEqual(reference);
        expect(uploadObjDiffName.SERVER_URI, 'server uri is incorrect').toBe(serverUri);
        expect(uploadObjDiffName.http, 'http is incorrect').toEqual(reference._server.http);

        // initial values
        expect(uploadObjDiffName.isPaused, 'is paused is incorrect').toBeFalsy();
        expect(uploadObjDiffName.chunks, 'chunks is incorrect').toBeDefined();
      });

      it('should have a file the same as the one that was uploaded.', function () {
        expect(uploadObjDiffName.file.path, 'file path is incorrect').toBe(filePathDiffName);
        expect(uploadObjDiffName.file.name, 'file name is incorrect').toBe(fileDiffName.name);
        expect(uploadObjDiffName.file.type, 'file type is incorrect').toBe(fileDiffName.type);
        expect(uploadObjDiffName.file.size, 'file size is incorrect').toBe(fileDiffName.size);
      });

      it('should verify the URL functions.', function (done) {
        expect(uploadObjDiffName.validateURL(validRow)).toBe(true);

        uploadObjDiffName.calculateChecksum(validRow).then(
          function (url) {
            expect(url, 'File generated url is incorrect after calculating the checksum').toBe(serverFilePath);

            expect(validRow.filename, 'Valid row name is incorrect').toBe(fileDiffName.name);
            expect(validRow.bytes, 'Valid row size is incorrect').toBe(fileDiffName.size);
            expect(validRow.checksum, 'Valid row hash is incorrect').toBe(fileDiffName.hash);

            expect(uploadObjDiffName.hash instanceof options.ermRest.Checksum, 'hash is not of type ermRest.Checksum').toBeTruthy();

            // calculateChecksum() calls generateUrl(), verify values are set properly on uploadObj
            expect(uploadObjDiffName.url, 'url is incorrect').toBe(serverFilePath);
            expect(uploadObjDiffName.chunkUrl, 'chunk url is incorrect').toBeFalsy();
            expect(uploadObjDiffName.fileExistsFlag, 'file exists flag is incorrect').toBeFalsy();
            expect(uploadObjDiffName.completed, 'completed is incorrect').toBeFalsy();
            expect(uploadObjDiffName.jobDone, 'job done is incorrect').toBeFalsy();

            expect(uploadObjDiffName._getAbsoluteUrl(uploadObjDiffName.url), 'absolute url is incorrect').toBe(serverUri + serverFilePath);

            done();
          },
          function (err) {
            console.dir(err);
            done.fail();
          },
        );
      });

      it("should verify the job doesn't exist yet but a version of the same file does with a different filename. The file metadata update request should then run", function (done) {
        uploadObjDiffName
          ._getExistingJobStatus()
          .then(function (response) {
            expect(response, 'Job status is defined').not.toBeDefined();

            return uploadObjDiffName.fileExists();
          })
          .then(function (response) {
            expect(response, 'Server file path is incorrect').toBe(serverFilePath);

            expect(uploadObjDiffName.isPaused, 'is paused is incorrect').toBeFalsy();
            expect(uploadObjDiffName.completed, 'completed is incorrect').toBeTruthy();
            expect(uploadObjDiffName.jobDone, 'job done is incorrect').toBeTruthy();

            done();
          })
          .catch(function (err) {
            console.dir(err);
            done.fail();
          });
      });

      it("should verify the upload doesn't run and returns before getting existing job status.", function (done) {
        uploadObjDiffName.createUploadJob().then(
          function (response) {
            expect(response, 'create upload job returned the wrong response').toBeFalsy();

            done();
          },
          function (err) {
            console.dir(err);
            done.fail();
          },
        );
      });

      it("should return since file didn't need to be uploaded and is marked complete already.", function (done) {
        uploadObjDiffName
          .start()
          .then(function (response) {
            expect(response, 'Upload job file path is incorrect').toBe(serverFilePath);
            expect(uploadObjDiffName.isPaused, 'is paused is incorrect').toBeFalsy();

            done();
          })
          .catch(function (err) {
            console.dir(err);
            done.fail();
          });
      });

      it('should complete the upload.', function (done) {
        uploadObjDiffName.completeUpload().then(
          function (response) {
            // the versioned url of the existing file (its metadata was updated in place)
            expect(response.startsWith(serverFilePath + ':'), 'Upload job file path is incorrect').toBeTruthy();
            expect(uploadObjDiffName.jobDone, 'Upload job is not complete').toBeTruthy();

            done();
          },
          function (err) {
            console.dir(err);
            done.fail();
          },
        );
      });
    });

    describe('for an empty (0-byte) file, ', function () {
      var emptyFile = { name: 'testfile0kb.txt', size: 0 };
      var emptyFilePath, emptyUploadObj;

      beforeAll(function () {
        emptyFilePath = 'test/specs/upload/files/' + emptyFile.name;
        // size 0 => `"\x01" x 0` is the empty string => a genuine 0-byte file
        exec('perl -e \'print "\\x01" x ' + emptyFile.size + "' > " + emptyFilePath);
        emptyFile.file = uploadUtils.createMockFile(emptyFilePath);
        emptyUploadObj = new options.ermRest.Upload(emptyFile.file, {
          column: column,
          reference: reference,
          chunkSize: chunkSize,
        });
      });

      it('allowEmptyFile should default to false when the annotation is not set.', function () {
        expect(column.allowEmptyFile, 'allowEmptyFile should default to false').toBe(false);
      });

      it('start() should reject with an InvalidInputError.', function (done) {
        emptyUploadObj
          .start()
          .then(
            function () {
              done.fail('start() should have rejected the empty file');
            },
            function (err) {
              expect(err instanceof options.ermRest.InvalidInputError, 'error is not an InvalidInputError').toBe(true);
              done();
            },
          )
          .catch(function (err) {
            console.dir(err);
            done.fail();
          });
      });

      afterAll(function () {
        exec('rm ' + emptyFilePath);
      });
    });

    // pause, resume, and cancel are tested in 05.pause_cancel.js

    afterAll(function (done) {
      // removes the file from the chaise folder
      exec('rm ' + filePath);
      exec('rm ' + filePathDiffName);
      // removes the files from hatrac
      uploadObj
        .deleteFile()
        .then(function () {
          return uploadObjDiffName.deleteFile();
        })
        .then(function () {
          done();
        })
        .catch(function (err) {
          console.dir(err);
          done.fail();
        });
    });
  });
};
