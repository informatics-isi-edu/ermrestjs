import * as utils from '@isrd-isi-edu/ermrestjs/test/utils/utilities';

// implicit globals before the vitest migration, declared so this file also runs in strict mode
var p;
export const execute = (options) => {

    var setCatalogAcls = function (done, uri, catalogId, acls, cb, userCookie) {
        utils.setCatalogAcls(options.ermRest, done, uri, catalogId, acls, cb, userCookie);
    };

    var removeCachedCatalog = function (catalogId) {
        utils.removeCachedCatalog(options.ermRest, catalogId)
    };

    var checkReferenceACLs = function (ref, canRead, canCreate, canCreateReason, canUpdate, canUpdateReason, canDelete) {
        expect(ref.canRead, "canRead missmatch.").toBe(canRead);
        expect(ref.canCreate, "canCreate missmatch.").toBe(canCreate);
        if (canCreateReason) {
            expect(ref.canCreateReason, "canCreateReason missmatch.").toEqual(canCreateReason);
        }
        expect(ref.canUpdate, "canUpdate missmatch.").toBe(canUpdate);
        if (canUpdateReason) {
            expect(ref.canUpdateReason, "canCreateReason missmatch.").toEqual(canUpdateReason);
        }
        expect(ref.canDelete, "canDelete missmatch.").toBe(canDelete);
    };

    var checkTupleACLs = function (ref, canUpdate, canUpdateReason, canDelete, done) {
        ref.read(1).then(function (page) {
            expect(page.tuples.length, "tuple length missmatch.").toBe(1);
            var t = page.tuples[0];
            expect(t.canUpdate, "canUpdate missmatch.").toBe(canUpdate);
            if (canUpdateReason) {
                expect(ref.canUpdateReason, "canCreateReason missmatch.").toEqual(canUpdateReason);
            }
            expect(t.canDelete, "canDelete missmatch.").toBe(canDelete);
            done();
        }).catch(function (err) {
            done.fail(err);
        })
    };

    var chaiseURL = "https://example.org/chaise";
    var recordURL = chaiseURL + "/record";
    var record2URL = chaiseURL + "/record-two";
    var viewerURL = chaiseURL + "/viewer";
    var searchURL = chaiseURL + "/search";
    var recordsetURL = chaiseURL + "/recordset";

    var appLinkFn = function (tag, location) {
        var url;
        switch (tag) {
            case "tag:isrd.isi.edu,2016:chaise:record":
                url = recordURL;
                break;
            case "tag:isrd.isi.edu,2016:chaise:record-two":
                url = record2URL;
                break;
            case "tag:isrd.isi.edu,2016:chaise:viewer":
                url = viewerURL;
                break;
            case "tag:isrd.isi.edu,2016:chaise:search":
                url = searchURL;
                break;
            case "tag:isrd.isi.edu,2016:chaise:recordset":
                url = recordsetURL;
                break;
            default:
                url = recordURL;
                break;
        }

        url = url + "/" + location.path;

        return url;
    };

    describe("For ACL support, ", () => {

        /**
         * RESTRICTED_AUTH_COOKIE_ID is something that the test framework generates on basis of RESTRICTED_AUTH_COOKIE
         * by fetching the userinfo from webauthn using RESTRICTED_AUTH_COOKIE
         **/
        var restrictedUserId = process.env.RESTRICTED_AUTH_COOKIE_ID,
            restrictedUserCookie = process.env.RESTRICTED_AUTH_COOKIE;

        var catalogId = process.env.DEFAULT_CATALOG,
            schemaName = "reference_schema",
            tableName = "reference_table",
            schemaName2 = "generated_schema",
            tableName2 = "table_1",                    // table from a generated schema
            schemaName3 = "permission_schema",
            tableName3= "perm_table",
            entityId = 9000;

        var singleEnitityUri = options.url + "/catalog/" + catalogId + "/entity/"
            + schemaName + ':' + tableName + "/id=" + entityId;

        var genSchemaTableUri = options.url + "/catalog/" + catalogId + "/entity/"
            + schemaName2 + ':' + tableName2 + "/id=" + entityId;

        var tablePermSingleUri = options.url + "/catalog/" + catalogId + "/entity/"
            + schemaName3 + ':' + tableName3 + "/key=" + entityId;

        var tablePermUri = options.url + "/catalog/" + catalogId + "/entity/"
            + schemaName3 + ':' + tableName3;

        beforeAll( () => {
            options.ermRest.appLinkFn(appLinkFn);
        });

        describe("regarding static ACLs, ", function () {
            describe("for a user with permission to write to ERMrest,", () => {
                var reference;

                beforeAll((done) => {
                    setCatalogAcls(done, singleEnitityUri, catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "enumerate": ["*"],
                                "write": [restrictedUserId] // everybody can write!
                            }
                        }
                    }, (response) => reference = response, restrictedUserCookie);
                });

                it ("Reference should return correct permissions.", function () {
                    checkReferenceACLs(reference, true, true, null, true, null, true);
                });

                it ("tuple should return correct permissions.", function (done) {
                    checkTupleACLs(reference, true, null, true, done);
                });

                afterAll((done) => {
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "write": [] // nobody apart from owner can write!
                            }
                        }
                    });
                });
            });

            describe("for anonymous user without permission to write to ERMrest,", () => {
                var reference;

                beforeAll((done) => {
                    setCatalogAcls(done, genSchemaTableUri, catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "enumerate": ["*"], // everybody can introspect!
                                "select": ["*"] // everybody can read
                            }
                        }
                    }, (response) => reference = response);
                });

                it ("Reference should return true for canRead and false for other permissions.", function () {
                    checkReferenceACLs(reference, true, false, "Table is generated.", false, "Table is generated.", false);
                });

                it ("tuple should return correct permissions.", function (done) {
                    checkTupleACLs(reference, false, "Table is generated.", false, done);
                });

                afterAll((done) => {
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "select": [] // nobody apart from owner can write!
                            }
                        }
                    });
                });
            });

            describe("check permissions when table is accessed anonymously and as allowed user with insert only permission,", () => {
                var reference;

                beforeAll((done) => {
                    setCatalogAcls(done, tablePermSingleUri, catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "enumerate": ["*"]
                            },
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "insert" : [restrictedUserId],
                                                "select": [restrictedUserId],
                                                "update": [restrictedUserId],
                                                "delete": [restrictedUserId]
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }, (response) => reference = response, restrictedUserCookie);
                });

                describe("Table with allowed user context should return true for insert, select, update and delete,", () => {
                    it ("Reference should return correct permissions.", function () {
                        checkReferenceACLs(reference, true, true, null, true, null, true);
                    });

                    it ("tuple should return correct permissions.", function (done) {
                        checkTupleACLs(reference, true, null, true, done);
                    });
                });

                describe("Table with anonymous context should return false for select, insert, update and delete.,", () => {

                    beforeAll((done) => {
                        removeCachedCatalog(catalogId);
                        options.ermRest.resetUserCookie();
                        options.ermRest.resolve(tablePermSingleUri, { cid: "test" }).then((response) => {
                            reference = response;
                            done();
                        }, (err) => {
                            console.log(err);
                            done.fail();
                        });
                    });

                    it ("Reference should return correct permissions.", function () {
                        checkReferenceACLs(reference, false, false, "No permissions to create.", false, "No permissions to update.", false);
                    });
                });

                afterAll((done) => {
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "insert" : [],
                                                "select": [],
                                                "update": [],
                                                "delete": []
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    });
                });
            });

            describe("check permissions when table is accessed anonymously and as allowed user with only select permissions,", () => {
                var reference;

                beforeAll((done) => {
                    setCatalogAcls(done, tablePermSingleUri, catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "enumerate": ["*"]
                            },
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "insert" : [restrictedUserId],
                                                "select": ["*"],
                                                "update": [restrictedUserId],
                                                "delete": []
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }, (response) => reference = response, restrictedUserCookie);
                });

                describe("Table with allowed user context should return true for insert, select, update and false for delete,", () => {

                    it ("Reference should return correct permissions.", function () {
                        checkReferenceACLs(reference, true, true, null, true, null, false);
                    });

                    it ("tuple should return correct permissions.", function (done) {
                        checkTupleACLs(reference, true, null, false, done);
                    });

                });

                describe("Table with anonymous context should return true for select and update, and false for insert and delete,", () => {

                    beforeAll((done) => {
                        removeCachedCatalog(catalogId);
                        options.ermRest.resetUserCookie();
                        options.ermRest.resolve(tablePermSingleUri, { cid: "test" }).then((response) => {
                            reference = response;
                            done();
                        }, (err) => {
                            console.log(err);
                            done.fail();
                        });
                    });

                    it ("Reference should return correct permissions.", function () {
                        checkReferenceACLs(reference, true, false, "No permissions to create.", false, "No permissions to update.", false);
                    });

                    it ("tuple should return correct permissions.", function (done) {
                        checkTupleACLs(reference, false, "No permissions to update.", false, done);
                    });

                });

                afterAll((done) => {
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "insert" : [],
                                                "select": [],
                                                "update": [],
                                                "delete": []
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    });
                });
            });

            describe("check permissions when column is accessed as allowed user,", () => {
                var reference, nameColumn, termColumn;

                beforeAll((done) => {
                    setCatalogAcls(done, tablePermSingleUri, catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "enumerate": ["*"]
                            },
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select" : ["*"],
                                                "update": [restrictedUserId],
                                                "insert": [restrictedUserId]
                                            },
                                            "columns": {
                                                "name": {
                                                    "acls": {
                                                        "insert" : [restrictedUserId],
                                                        "select": [restrictedUserId],
                                                        "update": []
                                                    }
                                                },
                                                "term": {
                                                    "acls": {
                                                        "insert" : [],
                                                        "select": ["*"],
                                                        "update": [restrictedUserId]
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }, (response) => reference = response, restrictedUserCookie);
                });

                describe("Column name with allowed user context for insert and select, ", () => {

                    beforeAll(() => {
                        nameColumn = reference.columns.find((c) => c.name === 'name');
                    });

                    it(".isGeneratedPerACLs should be false.", () => {
                        expect(nameColumn.baseColumns[0].isGeneratedPerACLs).toBe(false);
                    });

                    it(".isImmutablePerACLs should be true", () => {
                        expect(nameColumn.baseColumns[0].isImmutablePerACLs).toBe(true);
                    });

                    it(".isHiddenPerACLs should be false.", () => {
                        expect(nameColumn.baseColumns[0].isHiddenPerACLs).toBe(false);
                    });

                });

                describe("Column term with allowed user context for update and select, ", () => {

                    beforeAll(() => {
                        termColumn = reference.columns.find((c) => c.name === 'term');
                    });

                    it(".isGeneratedPerACLs should be true.", () => {
                        expect(termColumn.baseColumns[0].isGeneratedPerACLs).toBe(true);
                    });

                    it(".isImmutablePerACLs should be false", () => {
                        expect(termColumn.baseColumns[0].isImmutablePerACLs).toBe(false);
                    });

                    it(".isHiddenPerACLs should be false.", () => {
                        expect(termColumn.baseColumns[0].isHiddenPerACLs).toBe(false);
                    });

                });

                afterAll((done) => {
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "enumerate": ["*"]
                            },
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select" : [],
                                                "update": [],
                                                "insert": []
                                            },
                                            "columns": {
                                                "name": {
                                                    "acls": {
                                                        "insert" : [],
                                                        "select": ["*"],
                                                        "update": []
                                                    }
                                                },
                                                "term": {
                                                    "acls": {
                                                        "insert" : [],
                                                        "select": ["*"],
                                                        "update": []
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    });
                });
            });

            describe("check permissions when column is accessed anonymously, ", () => {
                var reference, termColumn;

                beforeAll((done) => {
                    setCatalogAcls(done, tablePermSingleUri, catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "enumerate": ["*"]
                            },
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select" : ["*"],
                                                "update": [restrictedUserId],
                                                "insert": [restrictedUserId]
                                            },
                                            "columns": {
                                                "name": {
                                                    "acls": {
                                                        "insert" : [restrictedUserId],
                                                        "select": [restrictedUserId],
                                                        "update": []
                                                    }
                                                },
                                                "term": {
                                                    "acls": {
                                                        "insert": [],
                                                        "select": ["*"],
                                                        "update": [restrictedUserId]
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }, (response) => reference = response);
                });

                describe("Column 'name' with anonymous user context, ", () => {

                    it("name column shouldn't be available in the context", () => {
                        var nameColumn = reference.columns.find((c) => c.name === 'name');
                        expect(nameColumn).toBeUndefined();
                    });

                });

                describe("Column 'term' with anonymous user context, ", () => {

                    beforeAll(() => {
                        termColumn = reference.columns.find((c) => c.name === 'term');
                    });

                    it(".isGeneratedPerACLs should be true.", () => {
                        expect(termColumn.baseColumns[0].isGeneratedPerACLs).toBe(true);
                    });

                    it(".isImmutablePerACLs should be false", () => {
                        expect(termColumn.baseColumns[0].isImmutablePerACLs).toBe(true);
                    });

                    it(".isHiddenPerACLs should be false.", () => {
                        expect(termColumn.baseColumns[0].isHiddenPerACLs).toBe(false);
                    });

                });

                afterAll((done) => {
                    options.ermRest.setUserCookie(process.env.AUTH_COOKIE);
                    removeCachedCatalog(catalogId);
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "acls": {
                                "enumerate": ["*"]
                            },
                            "schemas" : {
                            "permission_schema": {
                                "tables" : {
                                    "perm_table": {
                                        "acls": {
                                            "select" : [],
                                            "update": [],
                                            "insert": []
                                        },
                                        "columns": {
                                            "name": {
                                                "acls": {
                                                    "insert" : [],
                                                    "select": ["*"],
                                                    "update": []
                                                }
                                            },
                                            "term": {
                                                "acls": {
                                                    "insert" : [],
                                                    "select": ["*"],
                                                    "update": []
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                        }
                    });
                });
            });
        });

        describe("regarding dynamic ACLs, ", function () {

            describe ("when delete is only allowed for certain rows, ", function () {
                var reference;

                beforeAll((done) => {
                    setCatalogAcls(done, tablePermUri, catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select": ["*"]
                                            },
                                            "acl_bindings": {
                                                "can_delete_row": {
                                                    "types": ["delete"],
                                                    "projection": [
                                                        {"filter": "key", "operand": 9001}, "key"
                                                    ],
                                                    "projection_type": "nonnull"
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }, (response) => reference = response, restrictedUserCookie);
                });

                it ("Tuple should should return static ACLs by default", function (done) {
                    reference.read(3).then(function (page) {
                        expect(page.length, "page length missmatch").toBe(3);

                        expect(page.tuples.map(function (t) {
                            return t.canDelete;
                        }), "canDelete missmatch").toEqual([true, true, true]);

                        done();
                    }).catch(function (err) {
                        done.fail(err);
                    });
                });

                it ("Tuple should should return proper canDelete values when asked to use TRS", function (done) {
                    reference.read(3, null, false, false, true).then(function (page) {
                        expect(page.length, "page length missmatch").toBe(3);

                        expect(page.tuples.map(function (t) {
                            return t.canDelete;
                        }), "canDelete missmatch").toEqual([false, true, false]);

                        done();
                    }).catch(function (err) {
                        done.fail(err);
                    });
                });

                afterAll((done) => {
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select": []
                                            },
                                            "acl_bindings": {}
                                        }
                                    }
                                }
                            }
                        }
                    });
                });
            });

            describe("when delete is only allowed for certain rows in related entities, ", function () {
                var reference;

                beforeAll((done) => {
                    // the tables are readable
                    // perm_related_table is deletable
                    // only row with id_2=2 is deletable for assoc
                    setCatalogAcls(done, tablePermUri + "/key=9000", catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select": [restrictedUserId]
                                            }
                                        },
                                        "perm_related_table": {
                                            "acls": {
                                                "select": [restrictedUserId],
                                                "delete": [restrictedUserId]
                                            }
                                        },
                                        "perm_association_table": {
                                            "acls": {
                                                "select": [restrictedUserId]
                                            },
                                            "acl_bindings": {
                                                "can_delete_row": {
                                                    "types": ["delete"],
                                                    "projection": [
                                                        {"filter": "id_2", "operand": "2"}, "id_2"
                                                    ],
                                                    "projection_type": "nonnull"
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }, (response) => reference = response.contextualize.detailed, restrictedUserCookie);
                });

                it ("should Tuple should return proper canUnlink values", function (done) {
                    reference.read(1).then(function (page) {
                        expect(page.length, "main page length missmatch").toBe(1);

                        // will generate the related reference
                        var activeList = reference.generateRelatedList(page.tuples[0]);

                        expect(reference.related.length, "related length missmatch").toBe(1);

                        return reference.related[0].read(2, null, false, false, true, false, true);
                    }).then(function (page) {
                        expect(page.length, "page length missmatch").toBe(2);

                        expect(page.tuples.map(function (t) {
                            return t.canUnlink;
                        }), "canUnlink missmatch").toEqual([false, true]);

                        done();
                    }).catch(function (err) {
                        done.fail(err);
                    });
                });

                afterAll((done) => {
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select": []
                                            }
                                        },
                                        "perm_related_table": {
                                            "acls": {
                                                "select": [],
                                                "delete": []
                                            }
                                        },
                                        "perm_association_table": {
                                            "acls": {
                                                "select": []
                                            },
                                            "acl_bindings": {}
                                        }
                                    }
                                }
                            }
                        }
                    });
                });
            });

            describe ("when update is only allowed for certain rows, ", function () {
                var reference;

                beforeAll((done) => {
                    setCatalogAcls(done, tablePermUri, catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select": ["*"]
                                            },
                                            "acl_bindings": {
                                                "can_update_row": {
                                                    "types": ["update"],
                                                    "projection": [
                                                        {"filter": "key", "operand": 9002}, "key"
                                                    ],
                                                    "projection_type": "nonnull"
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }, (response) => reference = response, restrictedUserCookie);
                });

                it ("Tuple should return static ACLs by default", function (done) {
                    reference.read(3).then(function (page) {
                        expect(page.length, "path length missmatch").toBe(3);
                        expect(page.tuples.map(function (t) {
                            return t.canUpdate;
                        }), "canUpdate missmatch").toEqual([true, true, true]);

                        done();
                    }).catch(function (err) {
                        done.fail(err);
                    });
                });

                it ("Tuple should return proper canUpdate values when asked to use TRS", function (done) {
                    reference.read(3, {}, false, false, true).then(function (page) {
                        expect(page.length, "page length missmatch").toBe(3);

                        expect(page.tuples.map(function (t) {
                            return t.canUpdate;
                        }), "canUpdate missmatch").toEqual([false, false, true]);

                        done();
                    }).catch(function (err) {
                        done.fail(err);
                    });
                });

                afterAll((done) => {
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select": []
                                            },
                                            "acl_bindings": {}
                                        }
                                    }
                                }
                            }
                        }
                    });
                });
            });

            describe ("when update is only allowed for certain columns, ", function () {
                var reference, tuples;

                beforeAll((done) => {
                    // all the rows can be updated
                    // the table dynamic acl are not used for columns
                    // all the columns can update row with key=9001
                    // some columns of key=9002 can be updated
                    // therefore:
                    //  9000: none of the columns can be updated
                    //  9001: all the columns can be updated
                    //  9002: some columns can be updated (term, fk_col_2)
                    setCatalogAcls(done, tablePermUri, catalogId, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": {
                                                "select": ["*"]
                                            },
                                            "acl_bindings": {
                                                "can_update_any_valid_rows": {
                                                    "types": ["update"],
                                                    "projection": [
                                                        {"filter": "key", "operand": -9999, "negate": true}, "key"
                                                    ],
                                                    "projection_type": "nonnull"
                                                }
                                            },
                                            "columns": {
                                                "key": {
                                                    "acls": {
                                                        "select": ["*"]
                                                    },
                                                    "acl_bindings": {
                                                        "can_update_any_valid_rows": false,
                                                        "can_update_col_for_9001": {
                                                            "types": ["update"],
                                                            "projection": [
                                                                {"filter": "key", "operand": 9001}, "key"
                                                            ],
                                                            "projection_type": "nonnull"
                                                        }
                                                    }
                                                },
                                                "name": {
                                                    "acls": {
                                                        "select": ["*"]
                                                    },
                                                    "acl_bindings": {
                                                        "can_update_any_valid_rows": false,
                                                        "can_update_col_for_9001": {
                                                            "types": ["update"],
                                                            "projection": [
                                                                {"filter": "key", "operand": 9001}, "key"
                                                            ],
                                                            "projection_type": "nonnull"
                                                        }
                                                },
                                                },
                                                "term": {
                                                    "acls": {
                                                        "select": ["*"]
                                                    },
                                                    "acl_bindings": {
                                                        "can_update_any_valid_rows": false,
                                                        "can_update_col_for_9001": {
                                                            "types": ["update"],
                                                            "projection": [
                                                                {"filter": "key", "operand": 9001}, "key"
                                                            ],
                                                            "projection_type": "nonnull"
                                                        },
                                                        "can_update_col_for_9002": {
                                                            "types": ["update"],
                                                            "projection": [
                                                                {"filter": "key", "operand": 9002}, "key"
                                                            ],
                                                            "projection_type": "nonnull"
                                                        }
                                                    }
                                                },
                                                "fk_col_1": {
                                                    "acls": {
                                                        "select": ["*"]
                                                    },
                                                    "acl_bindings": {
                                                        "can_update_any_valid_rows": false,
                                                        "can_update_col_for_9001": {
                                                            "types": ["update"],
                                                            "projection": [
                                                                {"filter": "key", "operand": 9001}, "key"
                                                            ],
                                                            "projection_type": "nonnull"
                                                        }
                                                    }
                                                },
                                                "fk_col_2": {
                                                    "acls": {
                                                        "select": ["*"]
                                                    },
                                                    "acl_bindings": {
                                                        "can_update_any_valid_rows": false,
                                                        "can_update_col_for_9001": {
                                                            "types": ["update"],
                                                            "projection": [
                                                                {"filter": "key", "operand": 9001}, "key"
                                                            ],
                                                            "projection_type": "nonnull"
                                                        },
                                                        // this column allows for 9002,
                                                        // but since fk_col_1 doesn't the whole fk doesn't
                                                        "can_update_col_for_9002": {
                                                            "types": ["update"],
                                                            "projection": [
                                                                {"filter": "key", "operand": 9002}, "key"
                                                            ],
                                                            "projection_type": "nonnull"
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }, (response) => reference = response.contextualize.entryEdit, restrictedUserCookie);
                });

                it ("Tuple should return proper canUpdate based on table and column level acls when using TCRS, ", function (done) {
                    // NOTE passing the getTCRS=true option
                    reference.read(3, null, false, false, false, true).then(function (page) {
                        expect(page.length, "page length missmatch").toBe(3);

                        tuples = page.tuples;

                        expect(tuples[0].data['key'], "tuple index=0 missmatch").toBe(9000);
                        expect(tuples[0].canUpdate, "none of the columns can be udpated").toBe(false);

                        expect(tuples[1].data['key'], "tuple index=1 missmatch").toBe(9001);
                        expect(tuples[1].canUpdate, "all columns can be updated").toBe(true);

                        expect(tuples[2].data['key'], "tuple index=2 missmatch").toBe(9002);
                        expect(tuples[2].canUpdate, "some of the columns can be udpated").toBe(true);

                        done();
                    }).catch(function (err) {
                        done.fail(err);
                    });
                });

                it ("Tuple should return proper canUpdateValues based on table and column level acls, ", function () {
                    // none of the columns can be updated
                    tuples[0].canUpdateValues.forEach(function (cuv, i) {
                        expect(cuv, "missmatch for row index=0, col index="+ i).toBe(false);
                    });

                    // all of the columns can be updated
                    tuples[1].canUpdateValues.forEach(function (cuv, i) {
                        expect(cuv, "missmatch for row index=1, col index="+ i).toBe(true);
                    });

                    // only term can be updated:
                    tuples[2].canUpdateValues.forEach(function (cuv, i) {
                        // term is the third visible column list
                        expect(cuv, "missmatch for row index=2, col index="+ i).toBe(i == 2);
                    });
                });

                it ("update should ignore the rows and columns that cannot be updated", function (done) {
                    tuples.forEach(function (t) {
                        t.data["name"] = "new name";
                        t.data["term"] = "new term";
                    })

                    reference.update([tuples[0], tuples[1]]).then(function (res) {
                        var p = res.disabled;
                        expect(p.length, "disabled length missmatch").toBe(1);
                        expect(p.tuples[0].values[0], "disabled first row key missmatch").toBe("9000");

                        p = res.successful;
                        expect(p.length, "result length missmatch").toBe(1);
                        expect(p.tuples[0].values[0], "successful key missmatch").toBe("9001");
                        expect(p.tuples[0].values[1], "successful name missmatch").toBe("new name");
                        expect(p.tuples[0].values[2], "successful term missmatch").toBe("new term");

                        // NOTE we cannot support multi-edit for this case,
                        // if we attempt multi-edit, it will throw an error
                        return reference.update([tuples[2]]);
                    }).then(function (res) {
                        p = res.successful;
                        expect(p.length, "successful 9002 length missmatch").toBe(1);
                        expect(p.tuples[0].values[0], "successful 9002 key missmatch").toBe("9002");
                        // name cannot be updated and therefore ignored
                        expect(p.tuples[0].values[1], "successful 9002 name missmatch").toBe("one");
                        expect(p.tuples[0].values[2], "successful 9002 term missmatch").toBe("new term");
                        return reference.read(3);
                    }).then (function (res) {
                        expect(res.length, "after update: page length missmatch").toBe(3);

                        var values = [
                            {"key": 9000, "name": "one", "term": "term one"},
                            {"key": 9001, "name": "new name", "term": "new term"},
                            {"key": 9002, "name": "one", "term": "new term"}
                        ]
                        values.forEach(function (v, i) {
                            for (var k in v) {
                                expect(res.tuples[i].data[k], "after update: tuple index=" + i  + ", col="+ k +" value missmatch").toEqual(v[k]);
                            }
                        })

                        done();
                    }).catch(function (err) {
                        console.log(err);
                        done.fail(err);
                    });
                });

                afterAll((done) => {
                    options.ermRest.setUserCookie(process.env.AUTH_COOKIE);
                    removeCachedCatalog(catalogId);
                    utils.resetCatalogAcls(done, {
                        "catalog": {
                            "id": catalogId,
                            "schemas" : {
                                "permission_schema": {
                                    "tables" : {
                                        "perm_table": {
                                            "acls": { "select": [] },
                                            "acl_bindings": {},
                                            "columns": {
                                                "key": { "acl_bindings": {} },
                                                "name": { "acl_bindings": {} },
                                                "term": { "acl_bindings": {} },
                                                "fk_col_1": { "acl_bindings": {} },
                                                "fk_col_2": { "acl_bindings": {} }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    });
                });
            })

            describe("regarding canUseTCRS, ", function () {

                // Table is statically updatable; only the `name` column has a row-dependent
                // (dynamic) update ACL. So table.rights['update'] is decidable (true) while
                // the column's update right is null -- this is the new canUseTCRS branch.
                describe("when only a column (not the table) has a dynamic update ACL, ", function () {
                    var reference;

                    beforeAll((done) => {
                        setCatalogAcls(done, tablePermUri, catalogId, {
                            "catalog": {
                                "id": catalogId,
                                "schemas": {
                                    "permission_schema": {
                                        "tables": {
                                            "perm_table": {
                                                "acls": { "select": ["*"], "update": [restrictedUserId] },
                                                "acl_bindings": {},
                                                "columns": {
                                                    "name": {
                                                        "acls": { "select": ["*"] },
                                                        "acl_bindings": {
                                                            "can_update_name_for_9001": {
                                                                "types": ["update"],
                                                                "projection": [
                                                                    {"filter": "key", "operand": 9001}, "key"
                                                                ],
                                                                "projection_type": "nonnull"
                                                            }
                                                        }
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }, (response) => reference = response.contextualize.entryEdit, restrictedUserCookie);
                    });

                    it("table-level update right should be static (sanity check for this case)", function () {
                        // confirms we are exercising the new branch, not the old table-dynamic one
                        expect(reference.table.rights["update"], "table update right should be static true").toBe(true);
                    });

                    it("canUseTCRS should be true because a column has a dynamic update ACL", function () {
                        expect(reference.canUseTCRS, "canUseTCRS should be true").toBe(true);
                    });

                    afterAll((done) => {
                        removeCachedCatalog(catalogId);
                        utils.resetCatalogAcls(done, {
                            "catalog": { "id": catalogId, "schemas": { "permission_schema": { "tables": { "perm_table": {
                                "acls": { "select": [] },
                                "acl_bindings": {},
                                "columns": { "name": { "acl_bindings": {} } }
                            }}}}}
                        });
                    });
                });

                // Nothing dynamic anywhere -> TCRS must NOT be enabled (locks the contract).
                describe("when neither the table nor any column has a dynamic update ACL, ", function () {
                    var reference;

                    beforeAll((done) => {
                        setCatalogAcls(done, tablePermUri, catalogId, {
                            "catalog": { "id": catalogId, "schemas": { "permission_schema": { "tables": { "perm_table": {
                                "acls": { "select": ["*"], "update": [restrictedUserId] },
                                "acl_bindings": {}
                            }}}}}
                        }, (response) => reference = response.contextualize.entryEdit, restrictedUserCookie);
                    });

                    it("canUseTCRS should be false when all update rights are statically decidable", function () {
                        expect(reference.canUseTCRS, "canUseTCRS should be false").toBe(false);
                    });

                    afterAll((done) => {
                        removeCachedCatalog(catalogId);
                        utils.resetCatalogAcls(done, {
                            "catalog": { "id": catalogId, "schemas": { "permission_schema": { "tables": { "perm_table": {
                                "acls": { "select": [] }, "acl_bindings": {}
                            }}}}}
                        });
                    });
                });
            });

        });

    });
};
