import type { TestOptions } from '@isrd-isi-edu/ermrestjs/test/utils/run-spec';
import type { Schema } from '@isrd-isi-edu/ermrestjs/src/models/schema';

const hasOwn = (obj: object, key: string) => Object.prototype.hasOwnProperty.call(obj, key);

export const execute = (options: TestOptions) => {
  describe('For checking the .comment on models, ', () => {
    const schemaName = 'schema_with_comment';
    let schema: Schema;

    beforeAll(() => {
      schema = options.catalog.schemas.get(schemaName);
    });

    it('schema_with_comment should have a non-null .comment property.', () => {
      expect(hasOwn(schema, 'comment')).toBe(true);
      expect(schema.comment && schema.comment.unformatted).toBe('schema with a comment');
    });

    describe('table, ', () => {
      it('table_with_comment should have a non-null .comment property.', () => {
        const table = schema.tables.get('table_with_comment');
        expect(hasOwn(table, 'comment')).toBe(true);
        expect(table.comment && table.comment.unformatted).toBe('table with a comment');
      });

      it('table_with_null_comment should have a null .comment property.', () => {
        const table = schema.tables.get('table_with_null_comment');
        expect(hasOwn(table, 'comment')).toBe(true);
        expect(table.comment).toBe(null);
      });

      it('table_w_display_comment should use the display comment.', () => {
        const table = schema.tables.get('table_w_display_comment');
        const expectedComment = { isHTML: true, value: '', unformatted: '', displayMode: 'tooltip' };
        // comment should be the same when fetched with getDisplay function
        expect(table.getDisplay('detailed').comment, 'comment from getDisplay is incorrect').toEqual(expectedComment);
        // should use the default comment display value
        expect(table.getDisplay('detailed').columnCommentDisplayMode, 'default column comment display is incorrect').toBe('tooltip');
        expect(table.getDisplay('detailed').tableCommentDisplayMode, 'default table comment display is incorrect').toBe('tooltip');
      });

      it('table_w_contextualized_display_comment should use the contextualized display comment.', () => {
        const table = schema.tables.get('table_w_contextualized_display_comment');
        // should use the default values since this context is not defined
        expect(table.getDisplay('*').columnCommentDisplayMode, '* context, column comment display is incorrect').toBe('tooltip');
        expect(table.getDisplay('*').tableCommentDisplayMode, '* context, table comment display is incorrect').toBe('tooltip');

        expect(table.getDisplay('detailed').comment, 'detailed context, comment is incorrect').toEqual({
          isHTML: true,
          value: '<p>detailed comment</p>\n',
          unformatted: 'detailed comment',
          displayMode: 'inline',
        });
        // should use the comment display values from annotation
        expect(table.getDisplay('detailed').columnCommentDisplayMode, 'detailed context, column comment display is incorrect').toBe('tooltip');
        expect(table.getDisplay('detailed').tableCommentDisplayMode, 'detailed context, table comment display is incorrect').toBe('inline');
      });
    });

    describe('column, ', () => {
      it('column_with_display_comment should have a non-null .comment property.', () => {
        const column = schema.tables.get('table_with_comment').columns.get('column_with_display_comment');
        expect(column.getDisplay('*').comment).toEqual({
          isHTML: true,
          value: '<p>display comment</p>\n',
          unformatted: 'display comment',
          displayMode: 'tooltip',
        });
      });

      it('column_with_null_display_comment should use the model .comment property.', () => {
        const column = schema.tables.get('table_with_comment').columns.get('column_with_null_display_comment');
        expect(column.getDisplay('*').comment).toEqual({
          isHTML: true,
          value: '<p>column with a comment</p>\n',
          unformatted: 'column with a comment',
          displayMode: 'tooltip',
        });
      });

      it('column_with_empty_display_comment should have an empty .comment property.', () => {
        const column = schema.tables.get('table_with_comment').columns.get('column_with_empty_display_comment');
        expect(column.getDisplay('*').comment).toEqual({ isHTML: true, value: '', unformatted: '', displayMode: 'tooltip' });
      });
    });

    // skipped: fails since system columns were added, and running it needs a change in ermrest-data-utils
    it.skip('this key with a comment should have a non-null .comment property.', () => {
      const key = schema.tables.get('table_with_comment').keys.all()[0];
      expect(hasOwn(key, 'comment')).toBe(true);
      expect(key.comment).toEqual({
        isHTML: true,
        value: '<p>key with a comment</p>\n',
        unformatted: 'key with a comment',
        displayMode: 'tooltip',
      });
    });

    it('this key in table_with_comment should have a null .comment property.', () => {
      const key = schema.tables.get('table_with_null_comment').keys.all()[0];
      expect(hasOwn(key, 'comment')).toBe(true);
      expect(key.comment).toBe(null);
    });

    it('there should be 1 foreign key with a non-null .comment property and 1 foreign key with a null .comment property.', () => {
      const fkeys = schema.tables.get('table_with_comment').foreignKeys.all();
      const withNullComment = fkeys.filter((fk) => fk.comment === null).length;
      const withSpecifiedComment = fkeys.filter((fk) => fk.comment && fk.comment.unformatted === 'foreign key with a comment').length;
      expect(withNullComment).toBe(1);
      expect(withSpecifiedComment).toBe(1);
    });
  });
};
