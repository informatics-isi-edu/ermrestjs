import nock from 'nock';
import * as httpError from '@isrd-isi-edu/ermrestjs/test/specs/errors/helpers/http_error.js';

export const execute = function (options) {
  describe('For determining Catalog exceptions, ', function () {
    var id = '123123123',
      server,
      ermRest;

    beforeAll(function () {
      server = options.server;
      ermRest = options.ermRest;
      server.http.max_retries = 0;
    });

    httpError.testForErrors(
      options,
      'GET',
      ['400', '401', '403', '404', '409', '500', '503'],
      function (error, done) {
        server.catalogs
          .get(id)
          .then(
            function () {
              done.fail('Success cb reached');
            },
            function (err) {
              expect(err instanceof ermRest[error.type], 'Error is type: ' + err.constructor.name + ' , when it should be: ' + error.type).toBeTruthy();
              expect(err instanceof ermRest.ERMrestError, 'not an ERMrestError instance').toBe(true);
              expect(err.status, 'status missmatch').toBe(error.status);
              done();
            },
          )
          .catch(function (error) {
            console.dir(error);
            expect(false).toBe(true);
            done();
          });
      },
      'existing catalog retreival',
      '/ermrest/catalog/' + id,
    );

    afterEach(function () {
      nock.cleanAll();
      nock.enableNetConnect();
    });

    afterAll(function () {
      nock.cleanAll();
      nock.enableNetConnect();
    });
  });
};
