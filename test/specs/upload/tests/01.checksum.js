import * as uploadUtils from '@isrd-isi-edu/ermrestjs/test/specs/upload/utils.js';
import childProcess from 'child_process';

export const execute = function (options) {
  var exec = childProcess.execSync;

  describe('For Checking upload object creation and checksum calculation works, ', function () {
    var schemaName = 'upload',
      schema,
      tableName = 'file',
      columnName = 'uri',
      column,
      columnNameWOHatrac = 'uri_wo_hatrac',
      columnWOHatrac,
      template = '/hatrac/js/ermrestjs/{{{_timestamp}}}/{{{_uri.md5_hex}}}',
      ermRest,
      reference;

    var files = [
      {
        name: 'testfile50MB.pdf',
        size: 52428800,
        displaySize: '50MB',
        type: 'application/pdf',
        hash: 'd54ead2fe9e6e2bf801bb62b3af43b91',
        hash_64: '1U6tL+nm4r+AG7YrOvQ7kQ==',
        doNotRunInCI: true,
      },
      {
        name: 'testfile5MB.txt',
        size: 5242880,
        displaySize: '5MB',
        type: 'text/plain',
        hash: '08b46181d7094b5ece88bb389c7499af',
        hash_64: 'CLRhgdcJS17OiLs4nHSZrw==',
      },
      {
        name: 'testfile500kb.png',
        size: 512000,
        displaySize: '500KB',
        type: 'image/png',
        hash: '4b178700e5f3b15ce799f2c6c1465741',
        hash_64: 'SxeHAOXzsVznmfLGwUZXQQ==',
      },
    ];

    if (process.env.CI)
      files = files.filter(function (f) {
        if (!f.doNotRunInCI) return f;
      });

    var baseUri = options.url + '/catalog/' + process.env.DEFAULT_CATALOG + '/entity/' + schemaName + ':' + tableName;

    beforeAll(function (done) {
      schema = options.catalog.schemas.get(schemaName);
      ermRest = options.ermRest;

      files.forEach(function (f) {
        var filePath = 'test/specs/upload/files/' + f.name;

        exec('perl -e \'print "\\x01" x ' + f.size + "' > " + filePath);

        //exec("dd if=/dev/random of=" + filePath + " bs=" + f.size + " count=1");
        f.file = uploadUtils.createMockFile(filePath);
      });

      ermRest.resolve(baseUri, { cid: 'test' }).then(
        function (response) {
          reference = response.contextualize.entryCreate;
          column = reference.columns.find(function (c) {
            return c.name == columnName;
          });
          columnWOHatrac = reference.columns.find(function (c) {
            return c.name == columnNameWOHatrac;
          });

          if (!column) throw new Error('Unable to find column ' + columnName);
          done();
        },
        function (err) {
          console.dir(err);
          done.fail();
        },
      );
    });

    files.forEach(function (f) {
      (function (file) {
        describe('For file ' + file.name + ',', function () {
          var currentTime = Date.now();

          var uploadObj,
            uploadObj2,
            invalidRow = { timestamp: null, uri: { md5_hex: 'wfqewf4234' } },
            validRow = { timestamp: currentTime, uri: { md5_hex: 'wfqewf4234' } };

          it('should create an upload object', function (done) {
            try {
              uploadObj = new ermRest.Upload(file.file, {
                column: column,
                reference: reference,
                chunkSize: 5 * 1024 * 1024,
              });

              uploadObj2 = new ermRest.Upload(file.file, {
                column: columnWOHatrac,
                reference: reference,
                chunkSize: 5 * 1024 * 1024,
              });

              expect(uploadObj instanceof ermRest.Upload).toBe(true);
              done();
            } catch (e) {
              console.dir(e);
              done.fail();
            }
          });

          it(
            'should contains properties of file in `file` property of uploadObj (Size: ' +
              file.size +
              ' (' +
              file.displaySize +
              '), type: ' +
              file.type +
              ', name: ' +
              file.name +
              ')',
            function () {
              expect(uploadObj.file.size).toBe(file.size);
              expect(uploadObj.file.name).toBe(file.name);
              expect(uploadObj.file.type).toBe(file.type);
            },
          );

          it("should return false for `validateURL` method if tempalte doesn't start with hatrac", function () {
            expect(uploadObj2.validateURL(validRow)).toBe(false);
          });

          it("should return false for `validateurl` method as one of the properties 'timestamp' is null in template `" + template + '`', function () {
            //Note: Property uri.md5_hex is generated at runtime so we don't need to send it
            expect(uploadObj.validateURL(invalidRow)).toBe(false);
          });

          it(
            "should return true for `validateurl` method as one of the properties 'timestamp' is not null in template `" + template + '`',
            function () {
              //Note: Property uri.md5_hex is generated at runtime so we don't need to send it
              expect(uploadObj.validateURL(validRow)).toBe(true);
            },
          );

          it('should show progress on calculation of checksum as well as calculate correct hash in hex and base64 format with correct url', async () => {
            let uploaded = 0;
            const url = await uploadObj.calculateChecksum(validRow, undefined, undefined, (uploadedSize) => {
              uploaded = uploadedSize;
            });

            expect(uploaded).toBe(file.size);
            expect(uploadObj.hash instanceof ermRest.Checksum).toBe(true);
            expect(url).toBe(`/hatrac/js/ermrestjs/${currentTime}/${file.hash}`);

            // values that are attached to the row
            expect(validRow.filename).toBe(file.name);
            expect(validRow.bytes).toBe(file.size);
            expect(validRow.checksum).toBe(file.hash);
          });

          it('should have the checksum properly defined.', function () {
            var checksum = uploadObj.hash;

            expect(checksum.file, 'file is incorrect').toEqual(uploadObj.file);
            expect(checksum.md5_hex, 'md5 hex is incorrect').toBe(file.hash);
            expect(checksum.md5_base64, 'md5 base64 is incorrect').toBe(file.hash_64);
          });
        });
      })(f);
    });

    afterAll(function (done) {
      // this removes the files from the folder in chaise
      files.forEach(function (f) {
        var filePath = 'test/specs/upload/files/' + f.name;
        exec('rm ' + filePath);
      });
      // no reason to remove the files from hatrac as they were never uploaded, just checksums were calculated
      done();
    });
  });

  describe('For a file with a "custom filename" to be generated and used in place of the initial file name, ', function () {
    var schemaName = 'upload',
      tableName = 'file_custom_filename',
      columnName = 'uri',
      column,
      reference,
      uploadObj,
      ermRest;

    var file = {
      name: 'testfile500kb.png.zip',
      size: 512000,
      displaySize: '500KB',
      type: 'application/zip',
      hash: '4b178700e5f3b15ce799f2c6c1465741',
      hash_64: 'SxeHAOXzsVznmfLGwUZXQQ==',
    };

    var time = Date.now();
    var validRow = {
      timestamp: time,
      uri: { md5_hex: file.hash },
    };

    var baseUri = options.url + '/catalog/' + process.env.DEFAULT_CATALOG + '/entity/' + schemaName + ':' + tableName;

    beforeAll(function (done) {
      ermRest = options.ermRest;

      var filePath = 'test/specs/upload/files/' + file.name;

      exec('perl -e \'print "\\x01" x ' + file.size + "' > " + filePath);

      file.file = uploadUtils.createMockFile(filePath);

      ermRest.resolve(baseUri, { cid: 'test' }).then(
        function (response) {
          reference = response.contextualize.entryCreate;
          column = reference.columns.find(function (c) {
            return c.name == columnName;
          });

          if (!column) throw new Error('Unable to find column ' + columnName);
          done();
        },
        function (err) {
          console.dir(err);
          done.fail();
        },
      );
    });

    it('should create an upload object', function (done) {
      try {
        uploadObj = new ermRest.Upload(file.file, {
          column: column,
          reference: reference,
          chunkSize: 5 * 1024 * 1024,
        });

        expect(uploadObj instanceof ermRest.Upload).toBe(true);
        done();
      } catch (e) {
        console.dir(e);
        done.fail();
      }
    });

    it(
      'should contain properties of file in `file` property of uploadObj (Size: ' +
        file.size +
        ' (' +
        file.displaySize +
        '), type: ' +
        file.type +
        ', name: ' +
        file.name +
        ')',
      function () {
        expect(uploadObj.file.size).toBe(file.size);
        // the file object should continue to inform us about the file being uploaded
        // the name won't be updated when we readt the annotation and calculated the filename for content-disposition and the database
        expect(uploadObj.file.name).toBe(file.name);
        expect(uploadObj.file.type).toBe(file.type);
      },
    );

    it('should calculate correct hash in hex and base64 format with correct url and generated filename', async () => {
      let uploaded = 0;
      const url = await uploadObj.calculateChecksum(validRow, undefined, undefined, (uploadedSize) => {
        uploaded = uploadedSize;
      });

      expect(uploaded).toBe(file.size);
      expect(uploadObj.hash instanceof ermRest.Checksum).toBe(true);
      expect(url).toBe(`/hatrac/js/ermrestjs/testfile500kb.png/${file.hash}`);

      // values that are attached to the row
      expect(validRow.filename).not.toBe(file.name);
      expect(validRow.filename).toBe(`${time}.zip`);
      expect(validRow.bytes).toBe(file.size);
      expect(validRow.checksum).toBe(file.hash);
    });

    it('should have the checksum properly defined.', function () {
      var checksum = uploadObj.hash;

      expect(checksum.file, 'file is incorrect').toEqual(uploadObj.file);
      expect(checksum.md5_hex, 'md5 hex is incorrect').toBe(file.hash);
      expect(checksum.md5_base64, 'md5 base64 is incorrect').toBe(file.hash_64);
    });
  });

  describe('For an asset with a url_pattern that is not under /hatrac/, ', () => {
    let testFile;
    let reference;
    let column;

    beforeAll(async () => {
      testFile = uploadUtils.createTestFile('testfile_wo_hatrac.png', 1000);

      const uri = `${options.url}/catalog/${process.env.DEFAULT_CATALOG}/entity/upload:file`;
      const response = await options.ermRest.resolve(uri, { cid: 'test' });
      reference = response.contextualize.entryCreate;
      column = reference.columns.find((c) => c.name === 'uri_wo_hatrac');
    });

    afterAll(() => {
      uploadUtils.removeTestFile(testFile.path);
    });

    it('calculateChecksum rejects with MalformedURIError', async () => {
      const upload = new options.ermRest.Upload(testFile.file, { column, reference });

      let error;
      try {
        await upload.calculateChecksum({ timestamp: Date.now(), uri_wo_hatrac: {} });
      } catch (err) {
        error = err;
      }

      expect(error instanceof options.ermRest.MalformedURIError).toBe(true);
    });
  });
};
