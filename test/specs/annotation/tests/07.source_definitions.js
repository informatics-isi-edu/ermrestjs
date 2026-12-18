import moment from 'moment-timezone';

export const execute = function (options) {
  var catalog_id = process.env.DEFAULT_CATALOG,
    schemaName = 'source_definitions_schema',
    tableNameMain = 'main',
    tableNameMainNoAnnot = 'main_no_annot',
    tableNameMainTrue = 'main_true_col_true_fkeys',
    tableNameMainNoColNoFk = 'main_no_col_no_fkeys',
    tableMain,
    tableMainNoAnnot,
    tableMainNoColNoFk,
    tableMainTrue,
    tableMainSources;

  var testColumns = function (cols, expectedNames) {
    expect(cols.length, 'length missmatch').toBe(expectedNames.length);
    for (var i = 0; i < cols.length; i++) {
      expect(cols[i].name, 'element index=' + i + ' missmatch').toEqual(expectedNames[i]);
    }
  };

  var testForeignKeys = function (fkeys, expectedNames) {
    expect(fkeys.length, 'fkeys length missmatch.').toBe(expectedNames.length);
    expect(
      fkeys.map(function (fk) {
        return fk.constraint_names[0];
      }), 'fkeys elements missmatch.',
    ).toEqual(expect.strictArrayContaining(expectedNames));
  };

  var testSourceWrapperAPIs = function (obj, reverse, isLeft, outAlias, expectedString, expectedRawSource, message) {
    var addedMessage = message ? message : '';
    expect(obj.toString(reverse, isLeft, outAlias), 'toString missmatch ' + addedMessage).toEqual(expectedString);

    if (expectedRawSource) {
      var src = obj.getRawSourcePath(reverse, outAlias);
      expect(JSON.stringify(src), 'rawSource missmatch' + addedMessage).toEqual(JSON.stringify(expectedRawSource));
    }
  };

  beforeAll(function (done) {
    var schema = options.catalog.schemas.get(schemaName);
    tableMain = schema.tables.get(tableNameMain);
    tableMainNoAnnot = schema.tables.get(tableNameMainNoAnnot);
    tableMainNoColNoFk = schema.tables.get(tableNameMainNoColNoFk);
    tableMainTrue = schema.tables.get(tableNameMainTrue);
    done();
  });

  describe('source definitions', function () {
    describe('columns, ', function () {
      it('when annotation is missing, should return all the columns.', function () {
        testColumns(tableMainNoAnnot.sourceDefinitions.columns, ['id', 'col', 'RID', 'RCT', 'RMT', 'RCB', 'RMB']);
      });

      it('when annotation is defined and columns is true, shoruld return all the columns.', function () {
        testColumns(tableMainTrue.sourceDefinitions.columns, ['id', 'col', 'RID', 'RCT', 'RMT', 'RCB', 'RMB']);
      });

      it('when annotation is defined but columns is not a defined array, should return empty.', function () {
        testColumns(tableMainNoColNoFk.sourceDefinitions.columns, []);
      });

      it('should validate the defined columns.', function () {
        testColumns(tableMain.sourceDefinitions.columns, ['col']);
      });
    });

    describe('fkeys', function () {
      it('when annotation is missing, should return all the foreignKeys.', function () {
        testForeignKeys(tableMainNoAnnot.sourceDefinitions.fkeys, [
          ['source_definitions_schema', 'main_no_annot_fk1'],
          ['source_definitions_schema', 'main_no_annot_fk2'],
        ]);
      });

      it('when annotation is defined and fkeys is true, shoruld return all the foreignKeys.', function () {
        testForeignKeys(tableMainTrue.sourceDefinitions.fkeys, [
          ['source_definitions_schema', 'main_true_col_true_fkeys_fk1'],
          ['source_definitions_schema', 'main_true_col_true_fkeys_fk2'],
        ]);
      });

      it('when annotation is defined but fkeys is not a defined array, should return empty.', function () {
        testForeignKeys(tableMainNoColNoFk.sourceDefinitions.fkeys, []);
      });

      it('should validate the defined foreignKeys.', function () {
        testForeignKeys(tableMain.sourceDefinitions.fkeys, [['source_definitions_schema', 'main_fk2']]);
      });
    });

    describe('sources and sourceMapping, ', function () {
      it('when annotation is missing should return empty array.', function () {
        expect(tableMainNoAnnot.sourceDefinitions.getSources()).toEqual({});
      });

      describe('when annotation is defined, ', function () {
        it('should validate the sources and allow all different column types.', function () {
          tableMainSources = tableMain.sourceDefinitions.getSources();
          var expectedSources = {
            new_col: {
              name: 'col',
              columnName: 'col',
              tableName: 'main',
              isHash: false,
              hasPath: false,
              hasInbound: false,
              isEntityMode: false,
              foreignKeyPathLength: 0,
              isFiltered: false,
            },
            new_col_2: {
              name: 'col',
              columnName: 'col',
              tableName: 'main',
              isHash: false,
              hasPath: false,
              hasInbound: false,
              isEntityMode: false,
              isFiltered: false,
            },
            fk1_col_entity: {
              name: 'DfGbmoqMIfSqDHRJasrtnQ',
              columnName: 'RID',
              tableName: 'main',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              isFiltered: false,
            },
            fk1_col_entity_column_mapping: {
              name: 'DfGbmoqMIfSqDHRJasrtnQ',
              columnName: 'RID',
              tableName: 'main',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              isFiltered: false,
            },
            fk1_col_entity_remote_columns: {
              name: 'DfGbmoqMIfSqDHRJasrtnQ',
              columnName: 'RID',
              tableName: 'main',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              isFiltered: false,
            },
            fk1_col_scalar: {
              name: 'KAR6cMQDIO5pmnfhz5d4fw',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: false,
              isFiltered: false,
            },
            fk1_col_entity_duplicate: {
              name: 'DfGbmoqMIfSqDHRJasrtnQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              isFiltered: false,
            },
            fk1_col_scalar_duplicate: {
              name: 'KAR6cMQDIO5pmnfhz5d4fw',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: false,
              isFiltered: false,
            },
            all_outbound_col: {
              name: 'TCvUzQfnU6gwYiBVTtE7jQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              isFiltered: false,
            },
            inbound1_col: {
              name: 'gYt7pa2yjoSRQ4pgF9KEWQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              isFiltered: false,
            },
            inbound1_col_2: {
              name: 'gYt7pa2yjoSRQ4pgF9KEWQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              isFiltered: false,
            },
            agg1_cnt: {
              name: 'hVBgA7x0-AB8fNuiQ0uGYA',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              isFiltered: false,
            },
            agg1_cnt_d: {
              name: 'Ym148G91WOlKt5GWzpq7lQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              isFiltered: false,
            },
            agg1_min: {
              name: 'ii9Jz3vgiw-G00TDffG4ZQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              isFiltered: false,
            },
            agg1_max: {
              name: 'raE5u8lqi8fLPc9SpChLtQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              isFiltered: false,
            },
            agg1_array: {
              name: 'W-TwpGoWV0qkZnBXm2O97w',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              isFiltered: false,
            },
            agg1_array_d_entity: {
              name: '5KvRCbKSwkHPj74dunY-Xw',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              isFiltered: false,
            },
            agg1_array_d: {
              name: 'Jb0K5FtG2b6SgdvH0Yud1w',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: false,
              isFiltered: false,
            },
            agg1_array_d_duplicate: {
              name: 'Jb0K5FtG2b6SgdvH0Yud1w',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: false,
              isFiltered: false,
            },
            path_to_outbound2_outbound1: {
              name: 'f3s1MZ913ANjVbDks5Xseg',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 2,
              isFiltered: false,
            },
            path_to_outbound2_outbound1_add_filter: {
              name: 'ZjYUxIhtQqUXe0A2mvR3oA',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 2,
              isFiltered: true,
            },
            path_to_outbound2_outbound1_w_prefix_diff_col: {
              name: 'SGGQr0A4TrMNZ3M-Z0l3pw',
              columnName: 'id',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 2,
              isFiltered: false,
            },
            path_to_outbound2_outbound1_w_prefix_diff_col_recursive: {
              name: 'AEszVrBpBVwTwm2a2kOqEA',
              columnName: 'col',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: false,
              foreignKeyPathLength: 2,
              isFiltered: false,
            },
            path_to_outbound2_outbound1_outbound1_w_prefix: {
              name: '4MWPsDupi31uxzRz7WpHhQ',
              columnName: 'RID',
              tableName: 'outbound2_outbound1_outbound1',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 3,
              isFiltered: false,
            },
            path_to_outbound2_outbound1_outbound1_wo_prefix: {
              name: 'W5dDGANuLo2PFmh44iiKFQ',
              columnName: 'RID',
              tableName: 'outbound2_outbound1_outbound1',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 3,
              isFiltered: false,
            },
            path_to_outbound2_outbound1_inbound1_w_prefix: {
              name: 'cDnLsfhz-uUPCwYSYAaoog',
              columnName: 'RID',
              tableName: 'outbound2_outbound1_inbound1',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              foreignKeyPathLength: 3,
              isFiltered: false,
            },
            path_to_outbound2_outbound1_inbound1_inbound1_w_recursive_prefix: {
              name: '_RRNJV5A9U_SyqSVbjDyIA',
              columnName: 'RID',
              tableName: 'outbound2_outbound1_inbound1_inbound1',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              foreignKeyPathLength: 4,
              isFiltered: false,
            },
            path_to_outbound2_outbound1_inbound1_inbound1_wo_prefix: {
              name: 'MeXAc4r6YsX7jA5uTcUzOg',
              columnName: 'RID',
              tableName: 'outbound2_outbound1_inbound1_inbound1',
              isHash: true,
              hasPath: true,
              hasInbound: true,
              isEntityMode: true,
              foreignKeyPathLength: 4,
              isFiltered: false,
            },
            col_w_filter: {
              name: '5uyQhvQzuNEIo1OAhJuHzg',
              columnName: 'id',
              isHash: true,
              hasPath: false,
              hasInbound: false,
              isEntityMode: false,
              foreignKeyPathLength: 0,
              isFiltered: true,
            },
            fk1_col_entity_w_filter_1: {
              name: 'Wcv9DsKtYwVpGSMAnSlCvw',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 1,
              isFiltered: true,
            },
            fk1_col_entity_w_filter_2: {
              name: 'agJ6hGYbIa1FzQwScpQcoA',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 1,
              isFiltered: true,
            },
            fk1_col_entity_w_filter_3: {
              name: 'csGT5JMaMLp77iWXs6mWgQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 1,
              isFiltered: true,
            },
            fk1_col_entity_w_filter_3_second_name: {
              name: 'csGT5JMaMLp77iWXs6mWgQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 1,
              isFiltered: true,
            },
            fk1_col_entity_w_filter_3_third_name: {
              name: 'csGT5JMaMLp77iWXs6mWgQ',
              columnName: 'RID',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 1,
              isFiltered: true,
            },
            path_to_outbound2_outbound1_w_filter_1: {
              name: 'zfchwF3DOkHZ_PDPQhu4VA',
              columnName: 'RID',
              tableName: 'main',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 2,
              isFiltered: true,
            },
            path_to_outbound2_outbound1_w_filter_2: {
              name: 'cbQKEIV_BqzKdUvA1OQiyA',
              columnName: 'RID',
              tableName: 'main',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 2,
              isFiltered: true,
            },
            path_to_outbound2_outbound1_w_filter_2_diff_col: {
              name: 'XnjW7-cTPW1vu71_89uYCg',
              columnName: 'col',
              tableName: 'main',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: false,
              foreignKeyPathLength: 2,
              isFiltered: true,
            },
            path_to_outbound2_outbound1_w_filter_2_outbound1_w_prefix: {
              name: 'pOnmB3D_I1JfNdTsPxaV7g',
              columnName: 'RID',
              tableName: 'main',
              isHash: true,
              hasPath: true,
              hasInbound: false,
              isEntityMode: true,
              foreignKeyPathLength: 3,
              isFiltered: true,
            },
          };
          for (var key in expectedSources) {
            if (!expectedSources.hasOwnProperty(key)) continue;

            const s = tableMain.sourceDefinitions.getSource(key);
            expect(s, 'key `' + key + '`: missing from sources').toBeDefined();
            var expectedS = expectedSources[key];
            expect(s.column.name, 'key `' + key + '`: columnName missmatch.').toBe(expectedS.columnName);
            // expect(s.column.table.name).toBe(expectedS.tableName, "key `" + key + "`: tableName missmatch.")
            // eslint-disable-next-line no-loop-func -- the callback runs right away, inside this iteration
            ['name', 'isHash', 'hasPath', 'hasInbound', 'isEntityMode', 'foreignKeyPathLength', 'isFiltered'].forEach(function (attr) {
              if (!(attr in expectedS)) return;
              expect(s[attr], 'key `' + key + '`: ' + attr + ' missmatch.').toBe(expectedS[attr]);
            });
          }
          expect(Object.keys(tableMainSources).length, 'keys length missmatch.').toBe(Object.keys(expectedSources).length);
        });

        it('sourceMapping should be defined properly.', function () {
          var tableMainMapping = tableMain.sourceDefinitions.sourceMapping;
          var expectedSourceMapping = {
            col: ['new_col', 'new_col_2'],
            KAR6cMQDIO5pmnfhz5d4fw: ['fk1_col_scalar', 'fk1_col_scalar_duplicate'],
            DfGbmoqMIfSqDHRJasrtnQ: ['fk1_col_entity', 'fk1_col_entity_column_mapping', 'fk1_col_entity_remote_columns', 'fk1_col_entity_duplicate'],
            TCvUzQfnU6gwYiBVTtE7jQ: ['all_outbound_col'],
            gYt7pa2yjoSRQ4pgF9KEWQ: ['inbound1_col', 'inbound1_col_2'],
            'hVBgA7x0-AB8fNuiQ0uGYA': ['agg1_cnt'],
            Ym148G91WOlKt5GWzpq7lQ: ['agg1_cnt_d'],
            raE5u8lqi8fLPc9SpChLtQ: ['agg1_max'],
            'ii9Jz3vgiw-G00TDffG4ZQ': ['agg1_min'],
            'W-TwpGoWV0qkZnBXm2O97w': ['agg1_array'],
            '5KvRCbKSwkHPj74dunY-Xw': ['agg1_array_d_entity'],
            Jb0K5FtG2b6SgdvH0Yud1w: ['agg1_array_d', 'agg1_array_d_duplicate'],
            f3s1MZ913ANjVbDks5Xseg: ['path_to_outbound2_outbound1'],
            'SGGQr0A4TrMNZ3M-Z0l3pw': ['path_to_outbound2_outbound1_w_prefix_diff_col'],
            AEszVrBpBVwTwm2a2kOqEA: ['path_to_outbound2_outbound1_w_prefix_diff_col_recursive'],
            W5dDGANuLo2PFmh44iiKFQ: ['path_to_outbound2_outbound1_outbound1_wo_prefix'],
            '4MWPsDupi31uxzRz7WpHhQ': ['path_to_outbound2_outbound1_outbound1_w_prefix'],
            'cDnLsfhz-uUPCwYSYAaoog': ['path_to_outbound2_outbound1_inbound1_w_prefix'],
            MeXAc4r6YsX7jA5uTcUzOg: ['path_to_outbound2_outbound1_inbound1_inbound1_wo_prefix'],
            _RRNJV5A9U_SyqSVbjDyIA: ['path_to_outbound2_outbound1_inbound1_inbound1_w_recursive_prefix'],
            ZjYUxIhtQqUXe0A2mvR3oA: ['path_to_outbound2_outbound1_add_filter'],
            '5uyQhvQzuNEIo1OAhJuHzg': ['col_w_filter'],
            Wcv9DsKtYwVpGSMAnSlCvw: ['fk1_col_entity_w_filter_1'],
            agJ6hGYbIa1FzQwScpQcoA: ['fk1_col_entity_w_filter_2'],
            csGT5JMaMLp77iWXs6mWgQ: ['fk1_col_entity_w_filter_3', 'fk1_col_entity_w_filter_3_second_name', 'fk1_col_entity_w_filter_3_third_name'],
            zfchwF3DOkHZ_PDPQhu4VA: ['path_to_outbound2_outbound1_w_filter_1'],
            cbQKEIV_BqzKdUvA1OQiyA: ['path_to_outbound2_outbound1_w_filter_2'],
            'XnjW7-cTPW1vu71_89uYCg': ['path_to_outbound2_outbound1_w_filter_2_diff_col'],
            pOnmB3D_I1JfNdTsPxaV7g: ['path_to_outbound2_outbound1_w_filter_2_outbound1_w_prefix'],
          };

          for (var key in expectedSourceMapping) {
            if (!expectedSourceMapping.hasOwnProperty(key)) continue;
            expect(key in tableMainMapping, 'key `' + key + '`: missing from source mapping.').toBe(true);
            expect(tableMainMapping[key].length, 'key `' + key + '`: length missmatch.').toBe(expectedSourceMapping[key].length);

            // eslint-disable-next-line no-loop-func -- the callback runs right away, inside this iteration
            expectedSourceMapping[key].forEach(function (val, index) {
              expect(tableMainMapping[key].indexOf(val), 'key `' + key + '`: name `' + val + "` doesn't exist.").not.toBe(-1);
            });
          }
        });

        describe('regarding SourceObjectWrapper.toString and SourceObjectWrapper.getRawSourcePath', function () {
          describe('when reverse=false is passed', function () {
            it('should handle sources without any path', function () {
              testSourceWrapperAPIs(tableMainSources['new_col'], false, true, 'alias', '', []);
            });

            it('should handle sources with path', function () {
              testSourceWrapperAPIs(
                tableMainSources['path_to_outbound2_outbound1_inbound1_inbound1_wo_prefix'],
                false,
                true,
                'alias',
                [
                  'left(id)=(source_definitions_schema:outbound2:id)',
                  'left(id)=(source_definitions_schema:outbound2_outbound1:id)',
                  'left(id)=(source_definitions_schema:outbound2_outbound1_inbound1:id)',
                  'alias:=left(id)=(source_definitions_schema:outbound2_outbound1_inbound1_inbound1:id)',
                ].join('/'),
                [
                  { outbound: ['source_definitions_schema', 'main_fk2'] },
                  { outbound: ['source_definitions_schema', 'outbound2_fk1'] },
                  { inbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_fk1'] },
                  { inbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_inbound1_fk1'], alias: 'alias' },
                ],
              );
            });

            describe('related to path prefix, ', function () {
              it('should handle sources with path prefix', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_inbound1_w_prefix'],
                  false,
                  true,
                  'alias',
                  [
                    'left(id)=(source_definitions_schema:outbound2:id)',
                    'left(id)=(source_definitions_schema:outbound2_outbound1:id)',
                    'alias:=left(id)=(source_definitions_schema:outbound2_outbound1_inbound1:id)',
                  ].join('/'),
                  [
                    { outbound: ['source_definitions_schema', 'main_fk2'] },
                    { outbound: ['source_definitions_schema', 'outbound2_fk1'] },
                    { inbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_fk1'], alias: 'alias' },
                  ],
                  'case 1',
                );

                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_filter_2_outbound1_w_prefix'],
                  false,
                  true,
                  'alias',
                  [
                    'left(id)=(source_definitions_schema:outbound2:id)',
                    'left(id)=(source_definitions_schema:outbound2_outbound1:id)',
                    'col::ts::sample%20val',
                    'alias:=left(id)=(source_definitions_schema:outbound2_outbound1_outbound1:id)',
                  ].join('/'),
                  [
                    { outbound: ['source_definitions_schema', 'main_fk2'] },
                    { outbound: ['source_definitions_schema', 'outbound2_fk1'] },
                    { filter: 'col', operator: '::ts::', operand_pattern: 'sample val', operand_pattern_processed: true },
                    { outbound: ['source_definitions_schema', 'outbound2_outbound1_fk1'], alias: 'alias' },
                  ],
                  'case 2',
                );
              });

              it('should handle sources with path prefix that just add filter', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_add_filter'],
                  false,
                  true,
                  'alias',
                  [
                    'left(id)=(source_definitions_schema:outbound2:id)',
                    'alias:=left(id)=(source_definitions_schema:outbound2_outbound1:id)',
                    'col%20w%20space::ciregexp::some%20val',
                  ].join('/'),
                  [
                    { outbound: ['source_definitions_schema', 'main_fk2'] },
                    { outbound: ['source_definitions_schema', 'outbound2_fk1'], alias: 'alias' },
                    { filter: 'col w space', operator: '::ciregexp::', operand_pattern: 'some val', operand_pattern_processed: true },
                  ],
                );
              });

              it('should handle sources with path prefix that just change end column', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_prefix_diff_col'],
                  false,
                  true,
                  'alias',
                  ['left(id)=(source_definitions_schema:outbound2:id)', 'alias:=left(id)=(source_definitions_schema:outbound2_outbound1:id)'].join(
                    '/',
                  ),
                  [
                    { outbound: ['source_definitions_schema', 'main_fk2'] },
                    { outbound: ['source_definitions_schema', 'outbound2_fk1'], alias: 'alias' },
                  ],
                  'case 1',
                );

                // the prefix ends with filter
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_filter_2_diff_col'],
                  false,
                  true,
                  'alias',
                  [
                    'left(id)=(source_definitions_schema:outbound2:id)',
                    'alias:=left(id)=(source_definitions_schema:outbound2_outbound1:id)',
                    'col::ts::sample%20val',
                  ].join('/'),
                  [
                    { outbound: ['source_definitions_schema', 'main_fk2'] },
                    { outbound: ['source_definitions_schema', 'outbound2_fk1'], alias: 'alias' },
                    { filter: 'col', operator: '::ts::', operand_pattern: 'sample val', operand_pattern_processed: true },
                  ],
                  'case 2',
                );
              });

              it('should handle sources with path prefix that just change end column (recursive)', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_prefix_diff_col_recursive'],
                  false,
                  true,
                  'alias',
                  ['left(id)=(source_definitions_schema:outbound2:id)', 'alias:=left(id)=(source_definitions_schema:outbound2_outbound1:id)'].join(
                    '/',
                  ),
                  [
                    { outbound: ['source_definitions_schema', 'main_fk2'] },
                    { outbound: ['source_definitions_schema', 'outbound2_fk1'], alias: 'alias' },
                  ],
                );
              });

              it('should handle sources with recursive path prefix', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_inbound1_inbound1_w_recursive_prefix'],
                  false,
                  true,
                  'alias',
                  [
                    'left(id)=(source_definitions_schema:outbound2:id)',
                    'left(id)=(source_definitions_schema:outbound2_outbound1:id)',
                    'left(id)=(source_definitions_schema:outbound2_outbound1_inbound1:id)',
                    'alias:=left(id)=(source_definitions_schema:outbound2_outbound1_inbound1_inbound1:id)',
                  ].join('/'),
                  [
                    { outbound: ['source_definitions_schema', 'main_fk2'] },
                    { outbound: ['source_definitions_schema', 'outbound2_fk1'] },
                    { inbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_fk1'] },
                    { inbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_inbound1_fk1'], alias: 'alias' },
                  ],
                );
              });
            });

            describe('related to filter in source,', function () {
              it('should handle source without path with filter', function () {
                testSourceWrapperAPIs(
                  tableMainSources['col_w_filter'],
                  false,
                  false,
                  'alias',
                  ['col%20w%20space::ciregexp::val%20w%20space'].join('/'),
                  [{ filter: 'col w space', operator: '::ciregexp::', operand_pattern: 'val w space', operand_pattern_processed: true }],
                );
              });

              it('should handle source with path and filter on main table', function () {
                testSourceWrapperAPIs(
                  tableMainSources['fk1_col_entity_w_filter_1'],
                  false,
                  true,
                  'alias',
                  ['id::gt::1', 'alias:=left(id)=(source_definitions_schema:outbound1:id)'].join('/'),
                  [
                    { filter: 'id', operator: '::gt::', operand_pattern: '1', operand_pattern_processed: true },
                    { outbound: ['source_definitions_schema', 'main_fk1'], alias: 'alias' },
                  ],
                  'case 1',
                );

                testSourceWrapperAPIs(
                  tableMainSources['fk1_col_entity_w_filter_2'],
                  false,
                  true,
                  'alias',
                  ['!(RID=1)', 'alias:=left(id)=(source_definitions_schema:outbound1:id)'].join('/'),
                  [
                    { filter: 'RID', negate: true, operand_pattern: '1', operand_pattern_processed: true },
                    { outbound: ['source_definitions_schema', 'main_fk1'], alias: 'alias' },
                  ],
                  'case 2',
                );

                testSourceWrapperAPIs(
                  tableMainSources['fk1_col_entity_w_filter_3'],
                  false,
                  true,
                  'alias',
                  [
                    '((id=' + moment().format('YYYY') + '&!(col%20w%20space::null::));col::ts::some%20val;!(RMB::null::;id::null::))',
                    'alias:=left(id)=(source_definitions_schema:outbound1:id)',
                  ].join('/'),
                  '',
                  null, // it's a big object that we cannot easily test and there's no point in testing as well
                  'case 3',
                );
              });

              it('should handle source with path and filter in the middle', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_filter_1'],
                  false,
                  true,
                  'alias',
                  [
                    'left(id)=(source_definitions_schema:outbound2:id)',
                    'id::ts::1',
                    'alias:=left(id)=(source_definitions_schema:outbound2_outbound1:id)',
                  ].join('/'),
                  [
                    { outbound: ['source_definitions_schema', 'main_fk2'] },
                    { filter: 'id', operator: '::ts::', operand_pattern: '1', operand_pattern_processed: true },
                    { outbound: ['source_definitions_schema', 'outbound2_fk1'], alias: 'alias' },
                  ],
                );
              });

              it('should handle source with path and filter on leaf table', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_filter_2'],
                  false,
                  true,
                  'alias',
                  [
                    'left(id)=(source_definitions_schema:outbound2:id)',
                    'alias:=left(id)=(source_definitions_schema:outbound2_outbound1:id)',
                    'col::ts::sample%20val',
                  ].join('/'),
                  [
                    { outbound: ['source_definitions_schema', 'main_fk2'] },
                    { outbound: ['source_definitions_schema', 'outbound2_fk1'], alias: 'alias' },
                    { filter: 'col', operator: '::ts::', operand_pattern: 'sample val', operand_pattern_processed: true },
                  ],
                );
              });
            });
          });

          describe('when reverse=true is passed', function () {
            it('should handle sources without any path', function () {
              testSourceWrapperAPIs(tableMainSources['new_col'], true, false, '', '', []);
            });

            it('should handle sources with path', function () {
              testSourceWrapperAPIs(
                tableMainSources['path_to_outbound2_outbound1_inbound1_inbound1_wo_prefix'],
                true,
                false,
                '',
                [
                  '(id)=(source_definitions_schema:outbound2_outbound1_inbound1:id)',
                  '(id)=(source_definitions_schema:outbound2_outbound1:id)',
                  '(id)=(source_definitions_schema:outbound2:id)',
                  '(id)=(source_definitions_schema:main:id)',
                ].join('/'),
                [
                  { outbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_inbound1_fk1'] },
                  { outbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_fk1'] },
                  { inbound: ['source_definitions_schema', 'outbound2_fk1'] },
                  { inbound: ['source_definitions_schema', 'main_fk2'] },
                ],
              );
            });

            describe('related to path prefix, ', function () {
              it('should handle sources with path prefix', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_inbound1_w_prefix'],
                  true,
                  false,
                  '',
                  [
                    '(id)=(source_definitions_schema:outbound2_outbound1:id)',
                    '(id)=(source_definitions_schema:outbound2:id)',
                    '(id)=(source_definitions_schema:main:id)',
                  ].join('/'),
                  [
                    { outbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_fk1'] },
                    { inbound: ['source_definitions_schema', 'outbound2_fk1'] },
                    { inbound: ['source_definitions_schema', 'main_fk2'] },
                  ],
                  'case 1',
                );

                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_filter_2_outbound1_w_prefix'],
                  true,
                  false,
                  '',
                  [
                    '(id)=(source_definitions_schema:outbound2_outbound1:id)',
                    'col::ts::sample%20val',
                    '(id)=(source_definitions_schema:outbound2:id)',
                    '(id)=(source_definitions_schema:main:id)',
                  ].join('/'),
                  [
                    { inbound: ['source_definitions_schema', 'outbound2_outbound1_fk1'] },
                    { filter: 'col', operator: '::ts::', operand_pattern: 'sample val', operand_pattern_processed: true },
                    { inbound: ['source_definitions_schema', 'outbound2_fk1'] },
                    { inbound: ['source_definitions_schema', 'main_fk2'] },
                  ],
                  'case 2',
                );
              });

              it('should handle sources with path prefix that just add filter', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_add_filter'],
                  true,
                  false,
                  '',
                  [
                    'col%20w%20space::ciregexp::some%20val',
                    '(id)=(source_definitions_schema:outbound2:id)',
                    '(id)=(source_definitions_schema:main:id)',
                  ].join('/'),
                  [
                    { filter: 'col w space', operator: '::ciregexp::', operand_pattern: 'some val', operand_pattern_processed: true },
                    { inbound: ['source_definitions_schema', 'outbound2_fk1'] },
                    { inbound: ['source_definitions_schema', 'main_fk2'] },
                  ],
                );
              });

              it('should handle sources with path prefix that just change end column', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_prefix_diff_col'],
                  true,
                  false,
                  '',
                  ['(id)=(source_definitions_schema:outbound2:id)', '(id)=(source_definitions_schema:main:id)'].join('/'),
                  [{ inbound: ['source_definitions_schema', 'outbound2_fk1'] }, { inbound: ['source_definitions_schema', 'main_fk2'] }],
                  'case 1',
                );

                // the prefix ends with filter
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_filter_2_diff_col'],
                  true,
                  false,
                  '',
                  ['col::ts::sample%20val', '(id)=(source_definitions_schema:outbound2:id)', '(id)=(source_definitions_schema:main:id)'].join('/'),
                  [
                    { filter: 'col', operator: '::ts::', operand_pattern: 'sample val', operand_pattern_processed: true },
                    { inbound: ['source_definitions_schema', 'outbound2_fk1'] },
                    { inbound: ['source_definitions_schema', 'main_fk2'] },
                  ],
                  'case 2',
                );
              });

              it('should handle sources with path prefix that just change end column (recursive)', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_w_prefix_diff_col_recursive'],
                  true,
                  false,
                  '',
                  ['(id)=(source_definitions_schema:outbound2:id)', '(id)=(source_definitions_schema:main:id)'].join('/'),
                  [{ inbound: ['source_definitions_schema', 'outbound2_fk1'] }, { inbound: ['source_definitions_schema', 'main_fk2'] }],
                );
              });

              it('should handle sources with recursive path prefix', function () {
                testSourceWrapperAPIs(
                  tableMainSources['path_to_outbound2_outbound1_inbound1_inbound1_w_recursive_prefix'],
                  true,
                  false,
                  '',
                  [
                    '(id)=(source_definitions_schema:outbound2_outbound1_inbound1:id)/' +
                      '(id)=(source_definitions_schema:outbound2_outbound1:id)/' +
                      '(id)=(source_definitions_schema:outbound2:id)/' +
                      '(id)=(source_definitions_schema:main:id)',
                  ].join('/'),
                  [
                    { outbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_inbound1_fk1'] },
                    { outbound: ['source_definitions_schema', 'outbound2_outbound1_inbound1_fk1'] },
                    { inbound: ['source_definitions_schema', 'outbound2_fk1'] },
                    { inbound: ['source_definitions_schema', 'main_fk2'] },
                  ],
                );
              });
            });
          });
        });
      });
    });

    describe('conditions, ', function () {
      it('when annotation is missing should return undefined for any key.', function () {
        expect(tableMainNoAnnot.sourceDefinitions.getCondition('cond_local_col')).toBeUndefined();
      });

      describe('when annotation is defined, ', function () {
        var sds;
        beforeAll(function () {
          sds = tableMain.sourceDefinitions;
        });

        describe('valid conditions across source shapes, ', function () {
          // Each test verifies the condition is parsed (preserved as-is) AND that the
          // sourcekey resolves to a parsed source — confirming the linkage that the
          // parser enforces in core.js:1750-1753.
          var assertSourcekeyCondition = function (key, expectedSourcekey) {
            var c = sds.getCondition(key);
            expect(c, 'condition `' + key + '` not parsed').toBeDefined();
            expect(c.sourcekey, 'sourcekey mismatch for `' + key + '`').toBe(expectedSourcekey);
            expect(sds.getSource(expectedSourcekey), 'sourcekey `' + expectedSourcekey + '` does not resolve').toBeDefined();
          };

          it('should accept sourcekey to a local column source.', function () {
            assertSourcekeyCondition('cond_local_col', 'new_col');
          });

          it('should accept sourcekey to an outbound entity source.', function () {
            assertSourcekeyCondition('cond_outbound_entity', 'fk1_col_entity');
          });

          it('should accept sourcekey to an outbound scalar source.', function () {
            assertSourcekeyCondition('cond_outbound_scalar', 'fk1_col_scalar');
          });

          it('should accept sourcekey to a multi-step all-outbound source.', function () {
            assertSourcekeyCondition('cond_all_outbound', 'all_outbound_col');
          });

          it('should accept sourcekey to an inbound entityset source.', function () {
            assertSourcekeyCondition('cond_inbound_entity', 'inbound1_col');
          });

          it('should accept sourcekey to inbound aggregate sources.', function () {
            // exercises every aggregate flavor in one test
            [
              ['cond_agg_cnt', 'agg1_cnt'],
              ['cond_agg_cnt_d', 'agg1_cnt_d'],
              ['cond_agg_min', 'agg1_min'],
              ['cond_agg_max', 'agg1_max'],
              ['cond_agg_array', 'agg1_array'],
              ['cond_agg_array_d', 'agg1_array_d'],
            ].forEach(function (pair) {
              assertSourcekeyCondition(pair[0], pair[1]);
            });
          });

          it('should accept sourcekey to a path-with-prefix source.', function () {
            assertSourcekeyCondition('cond_path_w_prefix', 'path_to_outbound2_outbound1_inbound1_w_prefix');
          });
        });

        describe('inline source (no sourcekey), ', function () {
          it('should accept inline source as a bare column name.', function () {
            var c = sds.getCondition('cond_inline_col');
            expect(c).toBeDefined();
            expect(c.source).toBe('col');
            expect(c.sourcekey, 'inline condition should not have sourcekey').toBeUndefined();
          });

          it('should accept inline source as a path array (entity mode).', function () {
            var c = sds.getCondition('cond_inline_path');
            expect(c).toBeDefined();
            expect(Array.isArray(c.source)).toBe(true);
            expect(c.source.length).toBe(2);
            expect(c.entity).toBe(true);
          });

          it('should accept inline source with aggregate.', function () {
            var c = sds.getCondition('cond_inline_aggregate');
            expect(c).toBeDefined();
            expect(Array.isArray(c.source)).toBe(true);
            expect(c.aggregate).toBe('cnt');
            expect(c.entity).toBe(true);
          });
        });

        describe('on_empty handling, ', function () {
          it('should preserve on_empty when explicitly "hide".', function () {
            expect(sds.getCondition('cond_on_empty_hide').on_empty).toBe('hide');
          });

          it('should preserve on_empty when explicitly "show".', function () {
            expect(sds.getCondition('cond_on_empty_show').on_empty).toBe('show');
          });

          it('should leave on_empty undefined when omitted (callers default to "hide").', function () {
            expect(sds.getCondition('cond_default_on_empty').on_empty).toBeUndefined();
          });
        });

        describe('condition_pattern, ', function () {
          it('should preserve condition_pattern as a string.', function () {
            var c = sds.getCondition('cond_pattern_default');
            expect(c.condition_pattern).toBe('{{#if $self}}show{{/if}}');
            expect(c.template_engine, 'template_engine should default to undefined').toBeUndefined();
          });

          it('should preserve template_engine when specified.', function () {
            var c = sds.getCondition('cond_pattern_handlebars');
            expect(c.condition_pattern).toBe('{{#if $self}}show{{/if}}');
            expect(c.template_engine).toBe('handlebars');
          });
        });

        describe('wait_for, ', function () {
          it('should preserve an empty wait_for array.', function () {
            var c = sds.getCondition('cond_wait_for_empty');
            expect(Array.isArray(c.wait_for)).toBe(true);
            expect(c.wait_for.length).toBe(0);
          });

          it('should preserve wait_for with a single entry.', function () {
            var c = sds.getCondition('cond_wait_for_single');
            expect(c.wait_for).toEqual(['agg1_cnt_d']);
          });

          it('should preserve wait_for with multiple entries.', function () {
            var c = sds.getCondition('cond_wait_for_multiple');
            expect(c.wait_for).toEqual(['agg1_cnt_d', 'agg1_min']);
          });
        });

        describe('mixed source and sourcekey, ', function () {
          it('should accept a definition with both source and sourcekey set.', function () {
            // parser keeps both keys; runtime resolves via sourcekey (ActiveListCondition
            // checks sourcekey first in active-list-condition.ts:57)
            var c = sds.getCondition('cond_both_source_and_sourcekey');
            expect(c).toBeDefined();
            expect(c.sourcekey).toBe('agg1_cnt');
            expect(c.source).toBe('col');
          });
        });

        describe('no-source condition (pattern-only), ', function () {
          it('should accept a condition with only `condition_pattern` (no source/sourcekey).', function () {
            var c = sds.getCondition('cond_no_source_pattern');
            expect(c, 'no-source condition with pattern should parse').toBeDefined();
            expect(c.source, 'source should be absent').toBeUndefined();
            expect(c.sourcekey, 'sourcekey should be absent').toBeUndefined();
            expect(c.condition_pattern).toBe('show');
          });

          it('should preserve template_engine on a no-source condition.', function () {
            var c = sds.getCondition('cond_no_source_pattern_with_engine');
            expect(c).toBeDefined();
            expect(c.template_engine).toBe('handlebars');
          });

          it('should preserve on_empty on a no-source condition.', function () {
            var c = sds.getCondition('cond_no_source_on_empty_show');
            expect(c).toBeDefined();
            expect(c.on_empty).toBe('show');
          });
        });

        describe('invalid conditions, ', function () {
          // each rejection branch in core.js:1735-1758 gets a dedicated case
          it('should reject when source, sourcekey, AND condition_pattern are all missing.', function () {
            expect(sds.getCondition('cond_invalid_neither')).toBeUndefined();
          });

          it('should reject when sourcekey points to a non-existent source.', function () {
            expect(sds.getCondition('cond_invalid_dangling_key')).toBeUndefined();
          });

          it('should reject when sourcekey is an empty string.', function () {
            expect(sds.getCondition('cond_invalid_empty_sourcekey')).toBeUndefined();
          });

          it('should reject when the condition value is null.', function () {
            expect(sds.getCondition('cond_invalid_null')).toBeUndefined();
          });

          it('should reject a no-source condition that also has `wait_for`.', function () {
            // wait_for needs a driving fetch; pattern-only conditions have none
            expect(sds.getCondition('cond_invalid_no_source_wait_for')).toBeUndefined();
          });

          it('should reject a no-source condition with an empty condition_pattern.', function () {
            expect(sds.getCondition('cond_invalid_no_source_empty_pattern')).toBeUndefined();
          });

          it('should return undefined for non-existent condition keys.', function () {
            expect(sds.getCondition('does_not_exist_at_all')).toBeUndefined();
          });
        });
      });
    });
  });
};
