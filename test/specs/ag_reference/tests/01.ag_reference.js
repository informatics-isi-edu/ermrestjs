// implicit globals before the vitest migration, declared so this file also runs in strict mode
var decodedID;
export const execute = function (options) {

    describe("Regarding Attributegroup Reference APIs, ", function () {
        var catID = process.env.DEFAULT_CATALOG,
            schemaName = "agref_schema",
            mainTable = "main",
            unicodeTable = "uᴉɐɯ",
            unicodeTableEncoded = "u%E1%B4%89%C9%90%C9%AF",
            relatedTable = "related_table";

        var encodedMain = "u%E1%B4%89%C9%90%C9%AF",
            decodedMain = "uᴉɐɯ",
            encodedCol = "lo%C9%94",
            decodedCol = "loɔ",
            encodedID = "p%E1%B4%89";
            decodedID = "pᴉ";

        var schema;
        var mainTableBasePath = schemaName + ":" + mainTable;

        var mainTableBaseUri = [
            options.url, "catalog", catID, "attributegroup",
            mainTableBasePath
        ].join("/");

        var unicodeTableBaseUri = [
            options.url, "catalog", catID, "attributegroup",
            schemaName + ":" + unicodeTableEncoded
        ].join("/");

        var ref, refWithModifiers, refColumnOrder, refColumnOrderSorted, unicodeRef;
        var loc, locWithModifiers, unicodeLoc;
        var keyColVisible, keyColVisible2, keyColInvisible, keyColOrder, keyColOrder2, aggColVisible, aggColInvisible, aggColNoSort, unicodeID, unicodeCol;
        var mdComment = { isHTML: true, value: '<p><strong>comment</strong></p>\n', unformatted: '**comment**', displayMode: 'tooltip' };

        var checkLocation = function (objName, obj, path) {
            expect(obj, objName + " was not defined.").toBeDefined();
            expect(obj.service, objName + " service missmatch.").toBe(options.url);
            expect(obj.catalog.id, objName + " catalog missmatch.").toBe(catID);
            expect(obj.path, objName + " path missmatch.").toBe(path);
        };

        var checkColumn = function (objName, obj, term, displayname, typeName, comment, sortable) {
            expect(obj, objName + " column was undefined.").toBeDefined();
            expect(obj.term, objName + " term missmatch").toBe(term);
            expect(obj.displayname.value, objName + " displayname missmatch").toBe(displayname);
            expect(obj.type.name, objName + " type missmatch").toBe(typeName);
            if (typeof comment === 'string') {
                comment = {
                    isHTML: false,
                    value: comment,
                    unformatted: comment,
                    displayMode: 'tooltip'
                }
            }
            expect(obj.comment, objName + " comment missmatch").toEqual(comment);
            expect(obj.sortable, objName + " sortable missmatch").toBe(sortable);
        };

        var checkReference = function (objName, obj, location) {
            expect(obj, objName + " is not defined.").toBeDefined();
            expect(obj.location, objName + " location missmatch.").toBe(location);
        };

        beforeAll(function () {
            schema = options.catalog.schemas.get(schemaName);
        });

        describe("AttributeGroupLocation, ", function () {
            beforeAll(function () {
                loc = new options.ermRest.AttributeGroupLocation(options.url, options.catalog, schemaName + ":" + mainTable);
                locWithModifiers = new options.ermRest.AttributeGroupLocation(
                    options.url,
                    options.catalog,
                    schemaName + ":" + mainTable,
                    {"column": "col", "term": "test"}, // search
                    [{"column": "alias"}], // sort
                    null, //after
                    ["20"] // before
                );
            });

            it ("can create a location object passing the values.", function () {
                checkLocation("loc", loc, schemaName + ":" + mainTable);

                checkLocation("locWithModifiers", locWithModifiers, schemaName + ":" + mainTable);
            });

            it ("search related attributes are correct.", function () {
                expect(loc.searchObject, "searchObject was defined.").toBeUndefined();
                expect(loc.searchTerm, "searchTerm was defined.").toBeUndefined();
                expect(loc.searchColumn, "searchColumn was defined.").toBeUndefined();
                expect(loc.searchFilter, "searchFilter was defined.").toBeUndefined();

                expect(locWithModifiers.searchTerm, "searchTerm missmatch.").toBe("test");
                expect(locWithModifiers.searchColumn, "searchColumn missmatch.").toBe("col");
                expect(locWithModifiers.searchFilter, "searchFilter missmatch.").toBe("col::ciregexp::test");
            });

            it ("sorting related attributes are correct.", function () {
                expect(loc.sortObject, "sortObject was defined.").toBeUndefined();

                expect(locWithModifiers.sortObject[0], "sortObject undefined for locWithModifiers").toEqual({"column": "alias"});
            });

            it ("paging related attributes are correct.", function () {
                expect(loc.beforeObject, "beforeObject was defined.").toBeUndefined();
                expect(loc.afterObject, "afterObject was defined.").toBeUndefined();
                expect(loc.paging, "sort was defined.").toBeUndefined();

                expect(locWithModifiers.paging).toBe("@before(20)");
            });

            it ("changeSearchTerm returns a new object with new search attributes.", function () {
                var newLoc = loc.changeSearchTerm("newTerm");
                expect(loc, "Didn't return a new object.").not.toBe(newLoc);
                expect(loc.searchObject, "changed original object.").toBeUndefined();
                expect(newLoc.searchTerm, "searchTerm missmatch").toBe("newTerm");
                expect(newLoc.searchColumn, "searchColumn missmatch").toBe(loc.searchColumn);
            });

            describe ("changeSort, ", function () {
                it ("returns a new object with new sorting attributes.", function () {
                    var newLoc = loc.changeSort([{"column": "col", "descending": true}]);
                    expect(loc, "Didn't return a new object.").not.toBe(newLoc);
                    expect(loc.sortObject, "changed original object.").toBeUndefined();
                    expect(newLoc.sortObject[0], "sortObject missmatch").toEqual({"column": "col", "descending": true});
                });

                it ("should remove all the pagings.", function () {
                    var newLoc = locWithModifiers.changeSort([{"column": "col", "descending": true}]);
                    expect(locWithModifiers, "Didn't return a new object.").not.toBe(newLoc);
                    expect(locWithModifiers.sortObject[0], "changed original object.").toEqual({"column": "alias"});
                    expect(locWithModifiers.beforeObject, "changed original before.").toBeDefined();
                    expect(locWithModifiers.afterObject, "changed original after.").toBeDefined();
                    expect(newLoc.sortObject[0], "sortObject missmatch.").toEqual({"column": "col", "descending": true});
                    expect(newLoc.beforeObject, "didn't remove before.").toBeUndefined();
                    expect(newLoc.afterObject, "didn't remove after.").toBeUndefined();
                });
            });

            it ("changePage returns a new object with new paging attributes.", function () {
                var newLoc = loc.changePage(["1"], null);
                expect(loc, "Didn't return a new object.").not.toBe(newLoc);
                expect(loc.afterObject, "changed oridingal object sort.").toBeUndefined();
                expect(newLoc.paging, "paging missmatch.").toBe("@after(1)");
                expect(newLoc.afterObject, "afterObject missmatch.").toEqual(["1"]);
            });
        });

        describe("AttributeGroupColumn, ", function () {

            beforeAll(function () {
                keyColVisible = new options.ermRest.AttributeGroupColumn(
                    null, "col", null, "column", "markdown", "comment", true, true
                );

                var col = schema.tables.get(mainTable).columns.get("col_w_pre_format");
                keyColVisible2 = new options.ermRest.AttributeGroupColumn(
                    null, "col_w_pre_format", col, null, null, null, true, true
                );

                keyColInvisible = new options.ermRest.AttributeGroupColumn(
                    "alias", "invis_col", null, "invisible column", "text", mdComment, true, false
                );


                col = schema.tables.get(mainTable).columns.get("col_w_column_order");
                keyColOrder = new options.ermRest.AttributeGroupColumn(
                    "0", col.name, col, null, null, null, true, true
                );

                col = schema.tables.get(mainTable).columns.get("col_w_column_order_false");
                keyColOrder2 = new options.ermRest.AttributeGroupColumn(
                    "1", col.name, col, null, null, null, true, true
                );

                aggColNoSort = new options.ermRest.AttributeGroupColumn(
                    "2", "cnt(*)", null, "count", "int4", "", false, false
                );

                aggColVisible = new options.ermRest.AttributeGroupColumn(
                    "c2", "cnt(*)", null, "count", "int4", "", true, true
                );

                aggColInvisible = new options.ermRest.AttributeGroupColumn(
                    "c3", "cnt_d(col)", null, "count col", "int4", "", true, false
                );
            });

            it ("can create column objects.", function () {
                checkColumn("keyColVisible", keyColVisible, "col", "column", "markdown", "comment", true);

                checkColumn("keyColVisible with base column", keyColVisible2, "col_w_pre_format", "col_w_pre_format", "boolean", null, true);

                checkColumn("keyColInvisible", keyColInvisible, "invis_col", "invisible column", "text", mdComment, true);

                checkColumn("aggColVisible", aggColVisible, "cnt(*)", "count", "int4", "", true);

                checkColumn("aggColInvisible", aggColInvisible, "cnt_d(col)", "count col", "int4", "", true);
            });

            describe ("toString, ", function () {
                it ("if column has an alias, should return alias:=term.", function () {
                    expect(keyColInvisible.toString(), "keyColInvisible toString missmatch.").toBe("alias:=invis_col");
                    expect(aggColVisible.toString(), "aggColVisible toString missmatch.").toBe("c2:=cnt(*)");
                    expect(aggColInvisible.toString(), "aggColInvisible toString missmatch.").toBe("c3:=cnt_d(col)");
                });

                it ("otherwise should return the term.", function() {
                    expect(keyColVisible.toString()).toBe("col");
                });
            });

            describe ("name, ", function () {
                it ("if column has an alias, should return the alias.", function () {
                    expect(keyColInvisible.name, "keyColInvisible name missmatch.").toBe("alias");
                    expect(aggColVisible.name, "aggColVisible name missmatch.").toBe("c2");
                    expect(aggColInvisible.name, "aggColInvisible name missmatch.").toBe("c3");
                });

                it ("otherwise should return the term.", function () {
                    expect(keyColVisible.name).toBe("col");
                });
            });

            describe ("formatvalue, ", function () {
                var val;
                it ("if data is null or undefined should return `null`.", function () {
                    expect(keyColVisible.formatvalue(undefined), "undefined missmatch.").toBe(null);
                    expect(keyColVisible.formatvalue(null), "null missmatch.").toBe(null);
                });

                it ("if baseColumn is defined, should honor the annotation defined on it.", function () {
                    expect(keyColVisible2.formatvalue(true, "compact"), "missmatch for compact").toBe("YES");
                    expect(keyColVisible2.formatvalue(true, "detailed"), "missmatch for detailed").toBe("true");
                });

                it ("otherwise should format the value.", function () {
                    expect(keyColVisible.formatvalue("*markdown*"), "keyColVisible missmatch.").toBe("*markdown*");
                    expect(keyColInvisible.formatvalue("some text"), "keyColInvisible missmatch.").toBe("some text");
                    expect(aggColVisible.formatvalue(1231), "aggColVisible missmatch.").toBe("1,231");
                });
            });

            describe ("formatPresentation, ", function () {
                it ("if column type is markdown should return render it.", function () {
                    expect(keyColVisible.formatPresentation({"col": "*markdown*"}).value, "keyColVisible missmatch.").toBe("<em>markdown</em>");
                });

                it ("otherwise return the formatted data.", function () {
                    expect(keyColVisible2.formatPresentation({"col_w_pre_format": false}, "compact/select").value, "keyColVisible2 missmatch.").toBe("NO");
                    expect(keyColInvisible.formatPresentation({"alias": "some text"}).value, "keyColInvisible missmatch.").toBe("some text");
                });
            });
        });

        describe("AttributeGroupReference, ", function () {
            var table;

            beforeAll(function () {
                table = schema.tables.get(mainTable);

                ref = new options.ermRest.AttributeGroupReference(
                    [keyColVisible, keyColInvisible, keyColVisible2],
                    [aggColVisible, aggColInvisible],
                    loc,
                    options.catalog
                );

                refWithModifiers = new options.ermRest.AttributeGroupReference(
                    [keyColVisible, keyColInvisible, keyColVisible2],
                    [aggColVisible, aggColInvisible],
                    locWithModifiers,
                    options.catalog,
                    table,
                    "compact/select"
                );

                refColumnOrder = new options.ermRest.AttributeGroupReference(
                    [keyColOrder, keyColOrder2],
                    [aggColNoSort],
                    loc,
                    options.catalog,
                    null,
                    "compact/select"
                );
            });

            it ('can create reference objects.', function () {
                checkReference("ref", ref, loc);
                checkReference("refWithModifiers", refWithModifiers, locWithModifiers);
            });

            it ("table should be the source table.", function () {
                expect(ref.table, ".table property when not present should be undefined").toBeUndefined();
                expect(refWithModifiers.table, ".table is not the expected table").toBe(table);
                expect(refColumnOrder.table, ".table property when set as 'null' is not 'null'").toBeNull();
            });

            it ("columns should return visible columns.", function () {
                expect(ref.columns.map(function (col) {
                    return col.name;
                })).toEqual(["col", "col_w_pre_format", "c2"]);
            });

            it ("shortestKey should return an array of visible key columns.", function () {
                expect(ref.shortestKey.map(function (col) {
                    return col.name;
                })).toEqual(["col", "col_w_pre_format"]);
            });

            // since these are context based APIs, so they should be this way.
            describe("Column _sortColumns and sortable", function () {
                it.todo("sortable should return false if column is not sortable.");

                it.todo("should return the same column if it's sortable and has no baseColumn.");

                it.todo("should return the base column's column_order if it's defined.");
            });

            it ("uri should return a complete uri to the data.", function () {
                expect(ref.uri, "ref uri missmatch.").toBe(
                    mainTableBaseUri + "/col,alias:=invis_col,col_w_pre_format;c2:=cnt(*),c3:=cnt_d(col)"
                );

                expect(refWithModifiers.uri, "refWithModifiers uri missmatch.").toBe(
                    mainTableBaseUri + "/col::ciregexp::test/col,alias:=invis_col,col_w_pre_format;c2:=cnt(*),c3:=cnt_d(col)@sort(alias)@before(20)"
                );
            });

            it ("unfilteredReference should return an error when a table is not defined as part of the constructor.", function () {
                try {
                    var errorRef = ref.unfilteredReference;
                } catch (err) {
                    expect(err.message).toBe("table is not defined for current reference");
                }
            });

            it ("unfilteredReference should be defined when a table is defined as part of the constructor.", function () {
                var unfilteredRef = refWithModifiers.unfilteredReference;
                var unfilteredUri = mainTableBaseUri + "/col,alias:=invis_col,col_w_pre_format;c2:=cnt(*),c3:=cnt_d(col)";
                var unfilteredPath = mainTableBasePath + "/col,alias:=invis_col,col_w_pre_format;c2:=cnt(*),c3:=cnt_d(col)";

                expect(unfilteredRef.location, "unfilteredRef location mismatch.").toEqual(loc);
                expect(unfilteredRef._catalog, "unfilteredRef catalog mismatch.").toBe(options.catalog);
                expect(unfilteredRef.table, "unfilteredRef table missmatch.").toBe(table);

                // uri and ermrestPath should not have modifiers on it
                expect(unfilteredRef.uri, "unfilteredRef uri mismatch.").toBe(unfilteredUri);
                expect(unfilteredRef.ermrestPath, "unfilteredRef ermrestPath mismatch.").toBe(unfilteredPath);

                // sort object should be empty
                expect(unfilteredRef.ermrestSortObject, "unfilteredRef sortObject mismatch").toEqual([]);
            });

            it("ermrestPath should return the path.", function () {
                expect(ref.ermrestPath, "ref uri missmatch.").toBe(
                    mainTableBasePath + "/col,alias:=invis_col,col_w_pre_format;c2:=cnt(*),c3:=cnt_d(col)"
                );

                expect(refWithModifiers.ermrestPath, "refWithModifiers uri missmatch.").toBe(
                    mainTableBasePath + "/col::ciregexp::test/col,alias:=invis_col,col_w_pre_format;c2:=cnt(*),c3:=cnt_d(col)@sort(alias)@before(20)"
                );
            });

            it ("ermrestSortObject should return the sort object that will be used for ermest.", function () {
                expect(ref.ermrestSortObject, "sortObject missmatch for ref").toEqual([]);
                expect(refWithModifiers.ermrestSortObject, "sortObject missmatch for ref with modifiers").toEqual([{ column: 'alias', descending: false, term: 'invis_col' }]);
            });

            describe("sort, ", function () {
                it ("should verify the input", function () {
                    expect(function () {
                        var r = refWithModifiers.sort({"column": "c1"});
                    }).toThrow("input should be an array");

                    expect(function () {
                        var r = refWithModifiers.sort([{"col": "c1"}]);
                    }).toThrow("invalid arguments in array");
                });

                it ("should throw an error when trying to sort based on a column that is not sortable.", function () {
                    expect(function () {
                        var r = refColumnOrder.sort([{"column": "2", "descending": true}]);
                    }).toThrow("column '2' is not sortable (Attributegroup)");

                    expect(function () {
                        var r = refColumnOrder.sort([{"column": "1", "descending": true}]);
                    }).toThrow("column '1' is not sortable (Attributegroup)");
                });

                it ("should return a new reference with new sort.", function () {
                    var newRef = refWithModifiers.sort([{"column": "alias", "descending": true}]);
                    expect(newRef.location.sortObject[0]).toEqual({"column": "alias", "descending": true});
                });

                describe("based on a column that has baseColumn, ", function () {
                    it ('should return a new reference.', function () {
                        refColumnOrderSorted = refColumnOrder.sort([{"column": "0", "descending": true}]);
                        expect(refColumnOrderSorted.location.sortObject[0]).toEqual({"column": "0", "descending": true});
                    });

                    it ("ermrestSortObject should return the actual sort object.", function () {
                        expect(refColumnOrderSorted.ermrestSortObject).toEqual([
                            { column: '3', descending: false, term: 'order_col' },
                            { column: '4', descending: true, term: 'col' }
                        ]);
                    });

                    it ("ermrestPath should return the correct path.", function () {
                        expect(refColumnOrderSorted.ermrestPath).toEqual("agref_schema:main/0:=col_w_column_order,1:=col_w_column_order_false,3:=order_col,4:=col;2:=cnt(*)@sort(3,4::desc::)");
                    });
                });
            });

            describe("search, ", function () {
                it ('should verify the input', function () {
                    expect(function () {
                        var r = refWithModifiers.search(22);
                    }).toThrow("Invalid argument");
                });

                it ("should throw an error if the reference's location doesn't have any search columns.", function () {
                    expect(function () {
                        var r = ref.search("new");
                    }).toThrow("Location object doesnt have search column.");
                });

                it ("should return a new reference with new searchTerm.", function () {
                    var newRef = refWithModifiers.search("new search");
                    expect(newRef, "reference didn't change").not.toBe(refWithModifiers);
                    expect(refWithModifiers.location.searchTerm, "main reference changed.").toBe("test");
                    expect(newRef.location.searchTerm, "searchTerm didn't change.").toBe("new search");
                });
            });

            describe("getAggregates, ", function () {
                it ("should throw an error if reference has composite key.", function () {
                    expect(function () {
                        var aggList = [refWithModifiers.aggregate.countAgg];
                    }).toThrow("Cannot use count function, attribute group has more than one key column.");
                });

                it ("countAgg should return the count.", function (done) {
                    var newRef = new options.ermRest.AttributeGroupReference(
                        [keyColVisible], [aggColVisible], loc, options.catalog
                    );
                    var aggList = [newRef.aggregate.countAgg];
                    newRef.getAggregates(aggList).then(function (response) {
                        expect(response[0]).toBe(14);
                        done();
                    }).catch(function (err) {
                        console.log(err);
                        done.fail();
                    });
                });
            });

            describe("read, ", function () {
                var page, tuples, pageColumnOrder, nextReferenceColumnOrder;

                it ("should return a page object.", function (done) {
                    refWithModifiers.read(2).then(function (response) {
                        page = response;
                        expect(page, "page was not defined.").toBeDefined();
                        return refColumnOrderSorted.read(2);
                    }).then(function (response2) {
                        pageColumnOrder = response2;
                        expect(pageColumnOrder, "page with order was not defined.").toBeDefined();
                        done();
                    }).catch(function (err) {
                        console.log(err);
                        done.fail();
                    });
                });

                describe("page, ", function () {
                    describe("next, ", function () {
                        it ("should return a new reference with paging options.", function () {
                            var newRef = page.next;
                            expect(newRef, "reference was not defined").toBeDefined();
                            expect(newRef.location.paging, "paging missmatch.").toBe("@after(19)");
                        });

                        it ("should handle when sort is based on a column with column-order.", function (done) {
                            var newRef = pageColumnOrder.next;
                            expect(newRef, "reference was not defined").toBeDefined();
                            expect(newRef.ermrestPath, "ermrestPath missmatch for page.next.").toEqual("agref_schema:main/0:=col_w_column_order,1:=col_w_column_order_false,3:=order_col,4:=col;2:=cnt(*)@sort(3,4::desc::)@after(02,%2A%2Atwo%2A%2A)");

                            newRef.read(2).then(function (p) {
                                nextReferenceColumnOrder = p.next;
                                expect(nextReferenceColumnOrder, "reference.next was not defined").toBeDefined();
                                expect(nextReferenceColumnOrder.ermrestPath, "ermrestPath missmatch for page.next.next.").toEqual("agref_schema:main/0:=col_w_column_order,1:=col_w_column_order_false,3:=order_col,4:=col;2:=cnt(*)@sort(3,4::desc::)@after(04,%2A%2Afour%2A%2A)");
                                done();
                            }).catch(function (err) {
                                done.fail(err);
                            });
                        });
                    });

                    describe("previous, ", function () {

                        it ("should return a new reference with paging options.", function () {
                            var newRef = page.previous;
                            expect(newRef, "reference was not defined").toBeDefined();
                            expect(newRef.location.paging, "paging missmatch.").toBe("@before(18)");
                        });

                        it ("should handle when sort is based on a column with column-order.", function (done) {
                            nextReferenceColumnOrder.read(2).then(function (p) {
                                var newRef = p.previous;
                                expect(newRef, "reference was not defined").toBeDefined();
                                expect(newRef.ermrestPath, "paging missmatch.").toBe("agref_schema:main/0:=col_w_column_order,1:=col_w_column_order_false,3:=order_col,4:=col;2:=cnt(*)@sort(3,4::desc::)@before(05,%2A%2Afive%2A%2A)");
                                done();
                            }).catch(function (err) {
                                done.fail(err);
                            });
                        });
                    });

                    it ("tuples should return an array of tuples.", function () {
                        tuples = page.tuples;
                        expect(tuples, "tupels was not defined").toBeDefined();
                        expect(tuples.length, "length missmatch.").toBe(2);
                    });

                    describe("tuple, ", function () {
                        it ("values should return an array of values.", function () {
                            var values = tuples[0].values;
                            expect(values).toEqual([
                                '<strong>test2</strong>', 'YES', '2'
                            ]);
                        });

                        it ("isHTML should return an array of valeus.", function () {
                            var isHTML = tuples[0].isHTML;
                            expect(isHTML).toEqual([
                                true, false, false
                            ]);
                        });

                        it ("data should return the raw data.", function () {
                            var data = tuples[0].data;
                            expect(data.col, "col data missmatch.").toEqual("**test2**");
                            expect(data.alias, "alias data missmatch.").toEqual("18");
                            expect(data.col_w_pre_format, "col_w_pre_format data missmatch.").toEqual(true);
                            expect(data.c2, "c2 data missmatch.").toEqual(2);
                            expect(data.c3, "c3 data missmatch.").toEqual(1);
                        });

                        it ("displayname should return rowname based on visible key columns.", function () {
                            var disp = tuples[0].displayname;
                            expect(disp.value, "value missmatch.").toBe("<strong>test2</strong>:YES");
                            expect(disp.unformatted, "unformatted missmatch.").toBe("**test2**:YES");
                            expect(disp.isHTML, "isHTML missmatch.").toBe(true);
                        });

                        describe("uniqueId, ", function () {
                            it ("should return a string based on raw values of shortest key.", function () {
                                expect(tuples[0].uniqueId).toBe("**test2**_true");
                            });

                            it ("should return null if any of the key columns are null.", function (done) {
                                refWithModifiers.sort([{"column": "alias", "descending": false}]).read(7).then(function (page) {
                                    expect(page, "page was not defined.").toBeDefined();
                                    expect(page.length, "page length missmatch").toBe(7);
                                    expect(page.tuples[6].uniqueId, "uniqueId missmatch.").toBe(null);
                                    done();
                                }).catch(function (err) {
                                    console.log(err);
                                    done.fail();
                                });
                            });
                        });
                    });
                });
            });
        });

        describe ("regarding table and columns with unicode characters, ", function () {
            it ("Location should handle it.", function () {
                unicodeLoc = new options.ermRest.AttributeGroupLocation(
                    options.url,
                    options.catalog,
                    schemaName + ":" + unicodeTableEncoded,
                    {"column": decodedCol, "term": "test"}, // search
                    [{"column": decodedCol}], // sort
                    ["c"], //after
                    ["z"] // before
                );

                checkLocation("Location: ", unicodeLoc, schemaName + ":" + unicodeTableEncoded);
            });

            it ("Column should handle it.", function () {
                unicodeID = new options.ermRest.AttributeGroupColumn(
                    null, encodedID, null, decodedID, "serial4", "comment", true, true
                );

                unicodeCol = new options.ermRest.AttributeGroupColumn(
                    null, encodedCol, null, decodedCol, "text", "comment", true, true
                );


                checkColumn("Column: id", unicodeID, encodedID, decodedID, "serial4", "comment", true);

                checkColumn("Column: col", unicodeCol, encodedCol, decodedCol, "text", "comment", true);

                expect(unicodeID.name, "unicodeID name missmatch.").toBe(decodedID);
                expect(unicodeCol.name, "unicodeCol name missmatch.").toBe(decodedCol);
            });

            describe ("Reference, ", function () {
                beforeAll(function () {
                    unicodeRef = new options.ermRest.AttributeGroupReference(
                        [unicodeID],
                        [unicodeCol],
                        unicodeLoc,
                        options.catalog
                    );
                });

                it ("reference should have the correct attributes.", function () {
                    checkReference("Reference: ", unicodeRef, unicodeLoc);
                });

                it ("uri should be correct.", function () {
                    expect(unicodeRef.uri).toBe(
                        unicodeTableBaseUri + "/" + encodedCol + "::ciregexp::test/" + encodedID + ";" + encodedCol + "@sort(" + encodedCol + ")@after(c)@before(z)"
                    );
                });

                it ("search, should return a new reference with new searchTerm.", function () {
                    var newRef = unicodeRef.search("new search");
                    expect(newRef, "reference didn't change").not.toBe(unicodeRef);
                    expect(unicodeRef.location.searchTerm, "main reference changed.").toBe("test");
                    expect(newRef.location.searchTerm, "searchTerm didn't change.").toBe("new search");
                });

                it ("read should return the correct values.", function (done) {
                    unicodeRef.read(1).then(function (page) {
                        expect(page, "page was not defined.").toBeDefined();
                        expect(page.length, "page length missmatch").toBe(1);
                        expect(page.tuples[0].values, "value missmatch.").toEqual(["4", "val test 4"]);
                        done();
                    }).catch(function (err) {
                        console.log(err);
                        done.fail();
                    });
                });

                describe("getAggregates, ", function () {
                    it ("countAgg should return the count and not any errors.", function (done) {
                        var aggList = [unicodeRef.aggregate.countAgg];
                        unicodeRef.getAggregates(aggList).then(function (response) {
                            expect(response[0]).toBe(2);
                            done();
                        }).catch(function (err) {
                            console.log(err);
                            done.fail();
                        });
                    });
                });
            });
        });
    });

};
