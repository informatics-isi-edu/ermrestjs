import * as utils from '@isrd-isi-edu/ermrestjs/test/utils/utilities';

export const execute = function (options) {

    describe('For determining catalog annotation, ', function () {

        beforeAll((done) => {
            utils.setCatalogAnnotations(options, {
                "tag:isrd.isi.edu,2019:chaise-config": {
                    "navbarBrandText": "override test123",
                    "navbarBrandImage": "../images/logo.png"
                }
            }).then(() => {
                done();
            }).catch((err) => done.fail(err));
        });

        // Test Cases:
        it("should have chaise config defined based on annotation in config.json document", function (done) {
            const catalog = options.catalog;
            expect(catalog.chaiseConfig, "chaiseConfig undefiend").toBeDefined();
            expect(catalog.chaiseConfig, "chaise config is not an object").toEqual(expect.anyNonNullObject());
            expect(catalog.chaiseConfig.navbarBrandText, "navbarBrandText is not set properly").toBe("override test123");
            expect(catalog.chaiseConfig.navbarBrandImage, "navbarBrandImage is not set properly").toBe("../images/logo.png");
            done();
        });

        afterAll((done) => {
            // remove the catalog annotation
            utils.setCatalogAnnotations(options, {}).then(() => {
                done();
            }).catch((err) => done.fail(err));
        });
    });
};
