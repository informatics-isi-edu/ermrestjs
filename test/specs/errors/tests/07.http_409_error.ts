import nock from 'nock';
import type { TestOptions } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import type { Reference } from '@isrd-isi-edu/ermrestjs/src/models/reference';
import { appLinkFn, getRejection } from '@isrd-isi-edu/ermrestjs/test/utils/utilities';

export const execute = (options: TestOptions) => {
  describe('For determining HTTP 409 response message,', () => {
    const ops = { allowUnmocked: true };
    const catalog_id = process.env.DEFAULT_CATALOG;
    const schemaName = 'error_schema';
    const document_table = 'parent_document_table';
    const tableNameWithoutDisplayName = 'parent_document_table_for_without_displayname';
    const agreement_table = 'child_agreement_table';
    const document_table_for_fromname = 'parent_document_table_for_fromname';
    const duplicate_key_table = 'duplicate_key_conflict';
    const duplicate_composite_key_table = 'duplicate_composite_key_conflict';

    const integrityErrorServerResponse =
      '409 Conflict\nThe request conflicts with the state of the server. ' +
      'The request conflicts with the state of the server. update or delete on table "dataset" violates foreign key constraint "dataset_human_age_dataset_id_fkey" on table "dataset_human_age" DETAIL:  Key (id)=(269) is still referenced from table "dataset_human_age".';
    const integrityErrorServerResponseArb =
      '409 Conflict\nThe request conflicts with the state of the server. ' +
      'The request conflicts with the state of the server. update or delete on table "1dataset" violates foreign key constraint "1dataset_human_age_dataset_id_fkey" on table "1dataset_human_age" DETAIL:  Key (id)=(269) is still referenced from table "1dataset_human_age".';
    /* postgres 18+ wording for ON DELETE RESTRICT fkeys: mentions the RESTRICT setting and drops "still" from the detail */
    const integrityErrorServerResponseArbRestrict =
      '409 Conflict\nThe request conflicts with the state of the server. ' +
      'The request conflicts with the state of the server. update or delete on table "1dataset" violates RESTRICT setting of foreign key constraint "1dataset_human_age_dataset_id_fkey" on table "1dataset_human_age" DETAIL:  Key (id)=(269) is referenced from table "1dataset_human_age".';
    const generalConflictServerResponse =
      '409 Conflict\nThe request conflicts with the state of the server. ' +
      'ERROR: the provided site_name is not consistent with your login profile. Please enter an appropriate site CONTEXT: PL/pgSQL function experiments.userid_update() line 25 at RAISE';
    const integrityErrorMappedMessage =
        'This entry cannot be deleted as it is still referenced from the <code>Agreement</code> table. \n All dependent entries must be removed before this item can be deleted.',
      integrityErrorMappedMessageWithoutDisplay =
        'This entry cannot be deleted as it is still referenced from the <code>child_agreement_table_without_displayname</code> table. \n All dependent entries must be removed before this item can be deleted.',
      integrityErrorMappedPureBinaryMessage =
        'This entry cannot be deleted as it is still referenced from the <code>to_name_value</code> table. \n All dependent entries must be removed before this item can be deleted.',
      integrityErrorMappedFromnameMessage =
        'This entry cannot be deleted as it is still referenced from the <code>from_name_value</code> table. \n All dependent entries must be removed before this item can be deleted.',
      integrityErrorMappedSiteAdminMessage =
        'This entry cannot be deleted as it is still referenced from the <code>1dataset_human_age</code> table. \n All dependent entries must be removed before this item can be deleted.\nIf you have trouble removing dependencies please contact the site administrator.',
      duplicateErrorMappedMessage = 'The entry cannot be created/updated. Please use a different duplicate id for this record.',
      duplicateCompositeKeyErrorMappedMessage =
        'The entry cannot be created/updated. Please use a different combination of another_id, duplicate_id for this record.',
      generalConflictMappedMessage = 'ERROR: the provided site_name is not consistent with your login profile. Please enter an appropriate site',
      integrityErrorWithoutDelMessage =
        'The request conflicts with the state of the server. update or delete on table "dataset" violates foreign key constraint "dataset_human_age_dataset_id_fkey" on table "dataset_human_age" DETAIL:  Key (id)=(269) is still referenced from table "dataset_human_age".';

    const entityUri = (table: string) => `${options.url}/catalog/${catalog_id}/entity/${schemaName}:${table}`;

    let server: any;
    let url: string;
    let reference1: Reference, reference2: Reference, reference3: Reference, reference4: Reference;
    let duplicateReference: Reference, duplicateReferenceUpdate: Reference, duplicateCompositeKeyReference: Reference;

    beforeAll(async () => {
      options.ermRest.appLinkFn(appLinkFn);
      server = options.server;
      url = options.url.replace('ermrest', '');
      server.http.max_retries = 0;

      const resolve = (uri: string) => options.ermRest.resolve(uri, { cid: 'test' });
      reference1 = await resolve(entityUri(document_table));
      reference2 = await resolve(entityUri(tableNameWithoutDisplayName));
      reference3 = await resolve(entityUri(agreement_table));
      reference4 = await resolve(entityUri(document_table_for_fromname));
      duplicateReference = (await resolve(entityUri(duplicate_key_table))).contextualize.entryCreate;
      duplicateReferenceUpdate = (await resolve(entityUri(duplicate_key_table) + '/duplicate%20id=1')).contextualize.entryEdit;
      duplicateCompositeKeyReference = (await resolve(entityUri(duplicate_composite_key_table))).contextualize.entryCreate;
    });

    afterAll(() => {
      nock.cleanAll();
      nock.enableNetConnect();
    });

    it("if it's an integrity error, we should generate a more readable message.", async () => {
      const err = await getRejection(reference1.delete());
      expect(err.status, 'invalid error status message').toBe('Conflict');
      expect(err.message, 'invalid error message').toBe(integrityErrorMappedMessage);
    });

    it("if it's an integrity error and no displayName was found then use table name passed by ermrest", async () => {
      const err = await getRejection(reference2.delete());
      expect(err.status, 'invalid error status message').toBe('Conflict');
      expect(err.message, 'invalid error message').toBe(integrityErrorMappedMessageWithoutDisplay);
    });

    it("if it's an integrity error and pure and binary association then to_name should be displayed", async () => {
      const err = await getRejection(reference3.delete());
      expect(err.status, 'invalid error status message').toBe('Conflict');
      expect(err.message, 'invalid error message').toBe(integrityErrorMappedPureBinaryMessage);
    });

    it("if it's an integrity error and related table then from_name should be displayed", async () => {
      const err = await getRejection(reference4.delete());
      expect(err.status, 'invalid error status message').toBe('Conflict');
      expect(err.message, 'invalid error message').toBe(integrityErrorMappedFromnameMessage);
    });

    /* both wordings must map to the same message, since the server's postgres version dictates which one we get */
    [
      { desc: 'pre-18 postgres message', response: integrityErrorServerResponseArb },
      { desc: 'postgres 18+ RESTRICT message', response: integrityErrorServerResponseArbRestrict },
    ].forEach(({ desc, response }) => {
      it(`if it's an integrity error and no displayName was found then use table name passed by ermrest (${desc})`, async () => {
        const mockUri = `/ermrest/catalog/${catalog_id}/entity/M:=${schemaName}:${tableNameWithoutDisplayName}`;
        nock.cleanAll();
        nock(url, ops).delete(mockUri).reply(409, response).persist();

        const err = await getRejection(reference2.delete());
        expect(err.status, 'invalid error status message').toBe('Conflict');
        expect(err.message, 'invalid error message').toBe(integrityErrorMappedSiteAdminMessage);
      });
    });

    it("if it's an integrity error without deletion flag passed then we should allow the ermrest error to the client.", async () => {
      nock(url, ops).get('/ermrest/catalog/1234').reply(409, integrityErrorServerResponse).persist();

      const err = await getRejection(server.catalogs.get('1234'));
      expect(err.code, 'invalid error code').toBe(409);
      expect(err.status, 'invalid error status message').toBe('Conflict');
      expect(err.message, 'invalid error message').toBe(integrityErrorWithoutDelMessage);
    });

    it("on create, if it's a duplicate key error, we should generate a more readable message.", async () => {
      const err = await getRejection(duplicateReference.create([{ 'duplicate id': 1 }]));
      expect(err.code, 'invalid error code').toBe(409);
      expect(err.status, 'invalid error status message').toBe('Conflict');
      expect(err.message, 'invalid error message').toBe(duplicateErrorMappedMessage);

      const referencePath = schemaName + ':' + duplicate_key_table + '/duplicate%20id=1';
      expect(err.duplicateReference).toBeDefined();
      expect(err.duplicateReference.location.compactPath, 'path for duplicate reference is incorrect').toBe(referencePath);
    });

    it("on update, if it's a duplicate key error, we should generate a more readable message.", async () => {
      const page = await duplicateReferenceUpdate.read(1);
      page.tuples[0].data['duplicate id'] = 2;

      const err = await getRejection(duplicateReferenceUpdate.update(page.tuples));
      expect(err.code, 'invalid error code').toBe(409);
      expect(err.status, 'invalid error status message').toBe('Conflict');
      expect(err.message, 'invalid error message').toBe(duplicateErrorMappedMessage);

      const referencePath = schemaName + ':' + duplicate_key_table + '/duplicate%20id=2';
      expect(err.duplicateReference).toBeDefined();
      expect(err.duplicateReference.location.compactPath, 'path for duplicate reference is incorrect').toBe(referencePath);
    });

    it("on create, if it's a duplicate composite key error, we should generate a more readable message.", async () => {
      const err = await getRejection(duplicateCompositeKeyReference.create([{ duplicate_id: 1, another_id: 2 }]));
      expect(err.code, 'invalid error code').toBe(409);
      expect(err.status, 'invalid error status message').toBe('Conflict');
      expect(err.message, 'invalid error message').toBe(duplicateCompositeKeyErrorMappedMessage);

      const referencePath = schemaName + ':' + duplicate_composite_key_table + '/another_id=2&duplicate_id=1';
      expect(err.duplicateReference).toBeDefined();
      expect(err.duplicateReference.location.compactPath, 'path for duplicate reference is incorrect').toBe(referencePath);
    });

    it('otherwise it should just show the error message without the prefix and suffix.', async () => {
      nock(url, ops).get('/ermrest/catalog/1236').reply(409, generalConflictServerResponse).persist();

      const err = await getRejection(server.catalogs.get('1236'));
      expect(err.code, 'invalid error code').toBe(409);
      expect(err.status, 'invalid error status message').toBe('Conflict');
      expect(err.message, 'invalid error message').toBe(generalConflictMappedMessage);
    });
  });
};
