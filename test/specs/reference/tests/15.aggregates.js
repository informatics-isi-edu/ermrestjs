import moment from 'moment-timezone';

// implicit globals before the vitest migration, declared so this file also runs in strict mode
var decodedID, facetColumns, submission, maxAfter;
export const execute = function (options) {
  // Test Cases:
  describe('for testing aggregate functions on tables and columns,', function () {
    function formatTimestampReturn(value) {
      return moment(value).format('YYYY-MM-DDTHH:mm:ssZ');
    }

    function formatTimestampSubmission(value) {
      return moment(value).format('YYYY-MM-DDTHH:mm:ss.SSSZ');
    }

    var reference;
    var catalog_id = process.env.DEFAULT_CATALOG,
      schemaName = 'aggregate_schema',
      tableName = 'aggregate_table',
      tableNameWithCompKey = 'table_w_only_composite_key',
      tableNameWithSimpleKey = 'table_w_simple_key',
      tableNameHistogramAnnotation = 'histogram_annotation';

    var encodedMain = 'u%E1%B4%89%C9%90%C9%AF',
      decodedMain = 'uᴉɐɯ',
      encodedCol = 'lo%C9%94',
      decodedCol = 'loɔ',
      encodedID = 'p%E1%B4%89';
    decodedID = 'pᴉ';

    // Columns in aggregate table are as follows:
    // [id, int_agg, float_agg, text_agg, date_agg, timestamp_agg]

    var baseUri = options.url + '/catalog/' + catalog_id + '/entity/' + schemaName + ':' + tableName;

    var attrGroupUri = options.url + '/catalog/' + catalog_id + '/attributegroup/M:=' + schemaName + ':' + tableName;

    var compositeTableWithJoinUri =
      options.url +
      '/catalog/' +
      catalog_id +
      '/entity/' +
      schemaName +
      ':' +
      tableNameWithCompKey +
      '/(col)=(' +
      schemaName +
      ':' +
      tableName +
      ':id)';

    var tableWithJoinUri =
      options.url +
      '/catalog/' +
      catalog_id +
      '/entity/' +
      schemaName +
      ':' +
      tableName +
      '/(id)=(' +
      schemaName +
      ':' +
      tableNameWithSimpleKey +
      ':simple_id)';

    var tableWithJoinAttrGroupUri =
      options.url +
      '/catalog/' +
      catalog_id +
      '/attributegroup/T:=' +
      schemaName +
      ':' +
      tableName +
      '/M:=(id)=(' +
      schemaName +
      ':' +
      tableNameWithSimpleKey +
      ':simple_id)';

    var tableWithUnicode =
      options.url +
      '/catalog/' +
      catalog_id +
      '/entity/' +
      schemaName +
      ':' +
      tableName +
      '/(id)=(' +
      schemaName +
      ':' +
      encodedMain +
      ':' +
      encodedID +
      ')';

    var tableWithUnicodeAttrGroupUri =
      options.url +
      '/catalog/' +
      catalog_id +
      '/attributegroup/T:=' +
      schemaName +
      ':' +
      tableName +
      '/M:=(id)=(' +
      schemaName +
      ':' +
      encodedMain +
      ':' +
      encodedID +
      ')';

    var histogramAnnotationUri = options.url + '/catalog/' + catalog_id + '/entity/' + schemaName + ':' + tableNameHistogramAnnotation;

    beforeAll(function (done) {
      options.ermRest
        .resolve(baseUri, { cid: 'test' })
        .then(function (response) {
          reference = response;

          done();
        })
        .catch(function (error) {
          console.dir(error);
          done.fail();
        });
    });

    describe('regarding aggregate APIs, ', function () {
      it('if adding even one aggregate column would make the url to go over limit, should return error', function (done) {
        var filter = [],
          col_name = 'column_that_has_a_very_long_name_and_long_values_to_test_limit';
        for (var i = 0; i < 45; i++) {
          filter.push(col_name + '=00000000000000000000000000000000000000000000000000' + i);
        }
        var baseUriLengthy = options.url + '/catalog/' + catalog_id + '/entity/' + schemaName + ':' + tableName + '/' + filter.join(';');

        options.ermRest.resolve(baseUriLengthy, { cid: 'test' }).then(function (ref) {
          ref
            .getAggregates([ref.aggregate.countAgg])
            .then(function (response) {
              done.fail('expected function to fail.');
            })
            .catch(function (err) {
              expect(err.message).toBe('Cannot send the request because of URL length limit.');
              done();
            });
        });
      });

      it('should get the aggregate count for the aggregate_table table.', function (done) {
        var aggregateList = [reference.aggregate.countAgg];

        reference
          .getAggregates(aggregateList)
          .then(function (response) {
            expect(response[0], 'Table count is incorrect').toBe(5);

            done();
          })
          .catch(function (error) {
            console.dir(error);
            done.fail();
          });
      });

      it('should get aggregates for int_agg column.', function (done) {
        var intColumnAggs = reference.columns[1].aggregate;
        var aggregateList = [intColumnAggs.countNotNullAgg, intColumnAggs.countDistinctAgg, intColumnAggs.minAgg, intColumnAggs.maxAgg];

        reference
          .getAggregates(aggregateList)
          .then(function (response) {
            expect(response[0], 'Int count not null is incorrect').toBe(5);
            expect(response[1], 'Int unique count is incorrect').toBe(4);
            expect(response[2], 'Int min value is incorrect').toBe(2);
            expect(response[3], 'Int max value is incorrect').toBe(215);

            done();
          })
          .catch(function (error) {
            console.dir(error);
            done.fail();
          });
      });

      it('should get aggregates for float_agg column.', function (done) {
        var floatColumnAggs = reference.columns[2].aggregate;
        var aggregateList = [floatColumnAggs.countNotNullAgg, floatColumnAggs.countDistinctAgg, floatColumnAggs.minAgg, floatColumnAggs.maxAgg];

        reference
          .getAggregates(aggregateList)
          .then(function (response) {
            expect(response[0], 'Float count not null is incorrect').toBe(4);
            expect(response[1], 'Float unique count is incorrect').toBe(4);
            expect(response[2], 'Float min value is incorrect').toBe(0.4221);
            expect(response[3], 'Float max value is incorrect').toBe(36.9201);

            done();
          })
          .catch(function (error) {
            console.dir(error);
            done.fail();
          });
      });

      it('should get aggregates for text_agg column.', function (done) {
        var textColumnAggs = reference.columns[3].aggregate;
        var aggregateList = [textColumnAggs.countNotNullAgg, textColumnAggs.countDistinctAgg, textColumnAggs.minAgg, textColumnAggs.maxAgg];

        reference
          .getAggregates(aggregateList)
          .then(function (response) {
            expect(response[0], 'Text count not null is incorrect').toBe(4);
            expect(response[1], 'Text unique count is incorrect').toBe(3);
            expect(response[2], 'Text min value is incorrect').toBe('bread');
            expect(response[3], 'Text max value is incorrect').toBe('sandwich');

            done();
          })
          .catch(function (error) {
            console.dir(error);
            done.fail();
          });
      });

      it('should get aggregates for date_agg column.', function (done) {
        var dateColumnAggs = reference.columns[4].aggregate;
        var aggregateList = [dateColumnAggs.countNotNullAgg, dateColumnAggs.countDistinctAgg, dateColumnAggs.minAgg, dateColumnAggs.maxAgg];

        reference
          .getAggregates(aggregateList)
          .then(function (response) {
            expect(response[0], 'Date count not null is incorrect').toBe(3);
            expect(response[1], 'Date unique count is incorrect').toBe(3);
            expect(response[2], 'Date min value is incorrect').toBe('2015-01-11');
            expect(response[3], 'Date max value is incorrect').toBe('2017-07-17');

            done();
          })
          .catch(function (error) {
            console.dir(error);
            done.fail();
          });
      });

      it('should get aggregates for timestamp_agg column.', function (done) {
        var timestampColumnAggs = reference.columns[5].aggregate;
        var aggregateList = [
          timestampColumnAggs.countNotNullAgg,
          timestampColumnAggs.countDistinctAgg,
          timestampColumnAggs.minAgg,
          timestampColumnAggs.maxAgg,
        ];

        reference
          .getAggregates(aggregateList)
          .then(function (response) {
            expect(response[0], 'Timestamp count not null is incorrect').toBe(5);
            expect(response[1], 'Timestamp unique count is incorrect').toBe(5);
            expect(formatTimestampReturn(response[2]), 'Timestamp min value is incorrect').toBe(formatTimestampReturn('2010-05-22T17:44:00-07:00'));
            expect(formatTimestampReturn(response[3]), 'Timestamp max value is incorrect').toBe(formatTimestampReturn('2017-04-13T14:10:00-07:00'));

            done();
          })
          .catch(function (error) {
            console.dir(error);
            done.fail();
          });
      });
    });

    describe('regarding group aggregate APIs, ', function () {
      describe('column.groupAggregate, ', function () {
        it('should return null if is being called on a pseudo-column', function () {
          expect(reference.columns[0].groupAggregate).toBe(null);
        });

        it('otherwise should return an object.', function () {
          expect(reference.columns[1].groupAggregate).toBeDefined();
        });
      });

      describe('entityCounts, ', function () {
        var expectAttrGroupRef = function (ag_ref, uri, colDisplaynames) {
          expect(ag_ref, 'attributegroup reference is not an object.').toEqual(expect.anyNonNullObject());

          expect(ag_ref.isAttributeGroup, "It's not an attributegroup reference").toBe(true);
          expect(ag_ref.uri, 'invalid URI').toBe(uri);
          expect(
            ag_ref.columns.map(function (c) {
              return c.displayname.value;
            }), 'column names missmatch.',
          ).toEqual(colDisplaynames);
        };

        it("if there's a join in the path should return an attributegroup reference, using cnt_d(T:shortestKey) for count.", function (done) {
          options.ermRest
            .resolve(tableWithJoinUri, { cid: 'test' })
            .then(function (reference) {
              expectAttrGroupRef(
                reference.columns[0].groupAggregate.entityCounts(),
                tableWithJoinAttrGroupUri + '/0:=col;count:=cnt_d(T:RID)@sort(count::desc::,0)',
                ['col', 'Number of Occurrences'],
              );
              done();
            })
            .catch(function (error) {
              console.dir(error);
              done.fail();
            });
        });

        it('should be able to handle table and columns with unicode characters.', function (done) {
          options.ermRest
            .resolve(tableWithUnicode, { cid: 'test' })
            .then(function (reference) {
              expectAttrGroupRef(
                reference.columns[1].groupAggregate.entityCounts(),
                tableWithUnicodeAttrGroupUri + '/0:=' + encodedCol + ';count:=cnt_d(T:RID)@sort(count::desc::,0)',
                [decodedCol, 'Number of Occurrences'],
              );
              done();
            })
            .catch(function (error) {
              console.dir(error);
              done.fail();
            });
        });

        it('for int_agg should return an attributegroup reference, using cnt(*) for count.', function () {
          expectAttrGroupRef(reference.columns[1].groupAggregate.entityCounts(), attrGroupUri + '/0:=int_agg;count:=cnt(*)@sort(count::desc::,0)', [
            'int_agg',
            'Number of Occurrences',
          ]);
        });

        it('for float_agg should return an attributegroup reference, using cnt(*) for count.', function () {
          expectAttrGroupRef(reference.columns[2].groupAggregate.entityCounts(), attrGroupUri + '/0:=float_agg;count:=cnt(*)@sort(count::desc::,0)', [
            'float_agg',
            'Number of Occurrences',
          ]);
        });

        it('for text_agg should return an attributegroup reference, using cnt(*) for count.', function () {
          expectAttrGroupRef(reference.columns[3].groupAggregate.entityCounts(), attrGroupUri + '/0:=text_agg;count:=cnt(*)@sort(count::desc::,0)', [
            'text_agg',
            'Number of Occurrences',
          ]);
        });

        it('for date_agg should return an attributegroup reference, using cnt(*) for count.', function () {
          expectAttrGroupRef(reference.columns[4].groupAggregate.entityCounts(), attrGroupUri + '/0:=date_agg;count:=cnt(*)@sort(count::desc::,0)', [
            'date_agg',
            'Number of Occurrences',
          ]);
        });

        it('for timestamp_agg should return an attributegroup reference, using cnt(*) for count.', function () {
          expectAttrGroupRef(
            reference.columns[5].groupAggregate.entityCounts(),
            attrGroupUri + '/0:=timestamp_agg;count:=cnt(*)@sort(count::desc::,0)',
            ['timestamp_agg', 'Number of Occurrences'],
          );
        });

        // NOTE we are testing the custom options of entityCounts in faceting spec
      });

      describe('histograms, ', function () {
        var bucketAgRef,
          min,
          max,
          calculatedMax,
          calculatedWidth,
          maxBucketIndex,
          bucketCount = 30,
          errorThreshold = 0.01; // 1%

        function calulatePrecision(currVal, nextVal, type) {
          var marginOfError;
          if (type == 'date') {
            marginOfError = moment.duration(moment(nextVal).diff(moment(currVal))).asDays();
          } else if (type == 'timestamp') {
            marginOfError = moment.duration(moment(nextVal).diff(moment(currVal))).asSeconds();
          } else {
            marginOfError = nextVal - currVal;
          }
          return marginOfError / calculatedWidth - 1;
        }

        function testHistogramRead(graphData, precisionMarginOfError, type) {
          var labels = graphData.labels;

          expect(graphData.x[0], 'First x axis label is incorrect').toBe(min);
          expect(graphData.x[graphData.x.length - 1], 'Last x axis label is incorrect').toBe(calculatedMax);
          expect(graphData.x, "X and label.min arrays don't match").toEqual(graphData.labels.min);

          expect(graphData.y[0], 'No values in the bucket representing the min group').toBeGreaterThan(0);
          // the max being adjusted to 'calculated max', the actual max value falls into a different bucket than the very last one.
          expect(graphData.y[maxBucketIndex], 'No values in the bucket representing the max group').toBeGreaterThan(0);

          expect(labels.min[0], 'First label is incorrect in labels').toBe(min);
          expect(labels.min[labels.min.length - 1], 'Last label is incorrect in labels').toBe(calculatedMax);
          expect(labels.min, 'X axis values and labels array are not the same').toEqual(graphData.x);

          for (var i = 0; i < labels.min.length; i++) {
            if (i != labels.min.length - 1) {
              // verify that each x value is lessthan the next one
              expect(graphData.x[i], 'X value at index ' + i + ' ').toBeLessThan(graphData.x[i + 1]);

              // verify each range is within a percentage of the expected width value
              var precisionPercent = calulatePrecision(graphData.x[i], graphData.x[i + 1], type);
              var errorMess = 'Bucket range for indices: (' + i + ',' + (i + 1) + ') is not within the margin of error';
              if (type === 'integer') {
                expect(precisionPercent, errorMess).toBe(precisionMarginOfError);
              } else {
                expect(precisionPercent, errorMess).toBeLessThan(precisionMarginOfError);
              }

              // verify that each max is the next min label
              expect(labels.max[i], 'max label is not consistent with the next min label').toBe(labels.min[i + 1]);
            }
          }
        }

        it('should set properties properly based on anotation value.', function (done) {
          options.ermRest
            .resolve(histogramAnnotationUri, { cid: 'test' })
            .then(function (response) {
              facetColumns = response.facetColumns;
              // no_histogram_int column
              expect(facetColumns[0].barPlot, 'no_histogram_int column shows a histogram').toBeFalsy();
              expect(facetColumns[0].histogramBucketCount, 'no_histogram_int column bucket count is not the default').toBe(30);
              // dif_num_buckets_float column
              expect(facetColumns[1].barPlot, 'dif_num_buckets_float column does not show a histogram').toBeTruthy();
              expect(facetColumns[1].histogramBucketCount, 'dif_num_buckets_float column bucket count is not the same as what is defined in the annotation').toBe(
                50
              );
              // default_date column
              expect(facetColumns[2].barPlot, 'default_date column does not show a histogram').toBeTruthy();
              expect(facetColumns[2].histogramBucketCount, 'default_date column bucket count is not the default').toBe(30);

              done();
            })
            .catch(function (error) {
              console.dir(error);
              done.fail();
            });
        });

        describe('for an integer column,', function () {
          beforeAll(function () {
            min = 2;
            max = 215;
            calculatedMax = 242;
            calculatedWidth = 8;
            maxBucketIndex = Math.floor((max - min) / calculatedWidth);
          });

          it('the histogram function should return a proper bucket AG reference.', function () {
            bucketAgRef = reference.columns[1].groupAggregate.histogram(bucketCount, min, max);

            expect(bucketAgRef instanceof options.ermRest.BucketAttributeGroupReference, 'Reference returned by histogram is not an instance of BucketAttributeGroupReference').toBeTruthy(
              
            );
            expect(bucketAgRef.isAttributeGroup, 'Reference is not of type attribute group').toBeTruthy();

            // verify histoggram required properties
            expect(bucketAgRef._min, 'Histogram min was not set properly on reference').toBe(min);
            expect(bucketAgRef._max, 'Histogram max was not set properly on reference').toBe(calculatedMax);
            expect(bucketAgRef._numberOfBuckets, 'Histogram bucket count was not set properly on reference').toBe(bucketCount);
            expect(bucketAgRef._bucketWidth, 'Histogram bucket width was not set properly on reference').toBe(calculatedWidth);
          });

          it('should read the histogram data and return it in a proper format for plotly.', function (done) {
            bucketAgRef
              .read()
              .then(function (response) {
                testHistogramRead(response, 0, 'integer');

                done();
              })
              .catch(function (error) {
                console.dir(error);
                done.fail();
              });
          });

          it('should work even with min and max the same.', function () {
            bucketAgRef = reference.columns[1].groupAggregate.histogram(bucketCount, 1, 1);

            expect(bucketAgRef._min, 'Histogram min was not set properly on reference').toBe(1);
            expect(bucketAgRef._max, 'Histogram max was not set properly on reference').toBe(31);
            expect(bucketAgRef._numberOfBuckets, 'Histogram bucket count was not set properly on reference').toBe(bucketCount);
            expect(bucketAgRef._bucketWidth, 'Histogram bucket width was not set properly on reference').toBe(1);
          });
        });

        describe('for a float column,', function () {
          beforeAll(function () {
            min = 0.4221;
            max = 36.9201;
            calculatedMax = max;
            calculatedWidth = 1.2166;
            maxBucketIndex = Math.floor((max - min) / calculatedWidth);
          });

          it('the histogram function should return a proper bucket AG reference.', function () {
            bucketAgRef = reference.columns[2].groupAggregate.histogram(bucketCount, min, max);

            expect(bucketAgRef instanceof options.ermRest.BucketAttributeGroupReference, 'Reference returned by histogram is not an instance of BucketAttributeGroupReference').toBeTruthy(
              
            );
            expect(bucketAgRef.isAttributeGroup, 'Reference is not of type attribute group').toBeTruthy();

            // verify histoggram required properties
            expect(bucketAgRef._min, 'Histogram min was not set properly on reference').toBe(min);
            expect(bucketAgRef._max, 'Histogram max was not set properly on reference').toBe(max);
            expect(bucketAgRef._numberOfBuckets, 'Histogram bucket count was not set properly on reference').toBe(bucketCount);
            expect(bucketAgRef._bucketWidth, 'Histogram bucket width was not set properly on reference').toBe(calculatedWidth);
          });

          it('should read the histogram data and return it in a proper format for plotly.', function (done) {
            bucketAgRef
              .read()
              .then(function (response) {
                testHistogramRead(response, errorThreshold, 'float');

                done();
              })
              .catch(function (error) {
                console.dir(error);
                done.fail();
              });
          });

          it('should work even with min and max the same.', function () {
            bucketAgRef = reference.columns[2].groupAggregate.histogram(bucketCount, 1.1, 1.1);

            expect(bucketAgRef._min, 'Histogram min was not set properly on reference').toBe(1.1);
            expect(bucketAgRef._max, 'Histogram max was not set properly on reference').toBe(2.1);
            expect(bucketAgRef._numberOfBuckets, 'Histogram bucket count was not set properly on reference').toBe(bucketCount);
            expect(bucketAgRef._bucketWidth.toFixed(4), 'Histogram bucket width was not set properly on reference').toBe('0.0333');
          });
        });

        describe('for a date column,', function () {
          beforeAll(function () {
            min = '2015-01-11';
            max = '2017-07-17';
            calculatedMax = '2017-07-29';
            calculatedWidth = 31;
            var dayDiff = moment.duration(moment(max).diff(moment(min))).asDays();
            maxBucketIndex = Math.floor(dayDiff / calculatedWidth);
          });

          it('the histogram function should return a proper bucket AG reference.', function () {
            bucketAgRef = reference.columns[4].groupAggregate.histogram(bucketCount, min, max);

            expect(bucketAgRef instanceof options.ermRest.BucketAttributeGroupReference, 'Reference returned by histogram is not an instance of BucketAttributeGroupReference').toBeTruthy(
              
            );
            expect(bucketAgRef.isAttributeGroup, 'Reference is not of type attribute group').toBeTruthy();

            // verify histoggram required properties
            expect(bucketAgRef._min, 'Histogram min was not set properly on reference').toBe(min);
            expect(bucketAgRef._max, 'Histogram max was not set properly on reference').toBe(calculatedMax);
            expect(bucketAgRef._numberOfBuckets, 'Histogram bucket count was not set properly on reference').toBe(bucketCount);
            expect(bucketAgRef._bucketWidth, 'Histogram bucket width was not set properly on reference').toBe(calculatedWidth);
          });

          it('should read the histogram data and return it in a proper format for plotly.', function (done) {
            bucketAgRef
              .read()
              .then(function (response) {
                testHistogramRead(response, errorThreshold, 'date');

                done();
              })
              .catch(function (error) {
                console.dir(error);
                done.fail();
              });
          });

          it('should work even with min and max the same.', function () {
            bucketAgRef = reference.columns[4].groupAggregate.histogram(bucketCount, '2011-11-11', '2011-11-11');

            expect(bucketAgRef._min, 'Histogram min was not set properly on reference').toBe('2011-11-11');
            expect(bucketAgRef._max, 'Histogram max was not set properly on reference').toBe('2011-12-11');
            expect(bucketAgRef._numberOfBuckets, 'Histogram bucket count was not set properly on reference').toBe(bucketCount);
            expect(bucketAgRef._bucketWidth, 'Histogram bucket width was not set properly on reference').toBe(1);
          });
        });

        describe('for a timestamp column,', function () {
          var submissionMin, submissionMax;

          beforeAll(function () {
            submissionMin = formatTimestampSubmission('2010-05-22T17:44:00-07:00');
            submissionMax = formatTimestampSubmission('2017-04-13T14:10:00-07:00');

            min = formatTimestampReturn(submissionMin);
            max = formatTimestampReturn(submissionMax);
            calculatedMax = max;
            calculatedWidth = 7251412;
            var secondsDiff = moment.duration(moment(max).diff(moment(min))).asSeconds();
            maxBucketIndex = Math.floor(secondsDiff / calculatedWidth);
          });

          it('the histogram function should return a proper bucket AG reference.', function () {
            // different submission values because they are formatted differently
            bucketAgRef = reference.columns[5].groupAggregate.histogram(bucketCount, submissionMin, submissionMax);

            expect(bucketAgRef instanceof options.ermRest.BucketAttributeGroupReference, 'Reference returned by histogram is not an instance of BucketAttributeGroupReference').toBeTruthy(
              
            );
            expect(bucketAgRef.isAttributeGroup, 'Reference is not of type attribute group').toBeTruthy();

            // verify histoggram required properties
            expect(formatTimestampSubmission(bucketAgRef._min), 'Histogram min was not set properly on reference').toBe(submissionMin);
            expect(formatTimestampSubmission(bucketAgRef._max), 'Histogram max was not set properly on reference').toBe(submissionMax);
            expect(bucketAgRef._numberOfBuckets, 'Histogram bucket count was not set properly on reference').toBe(bucketCount);
            expect(bucketAgRef._bucketWidth, 'Histogram bucket width was not set properly on reference').toBe(calculatedWidth);
          });

          it('should read the histogram data and return it in a proper format for plotly.', function (done) {
            bucketAgRef
              .read()
              .then(function (response) {
                testHistogramRead(response, errorThreshold, 'timestamp');

                done();
              })
              .catch(function (error) {
                console.dir(error);
                done.fail();
              });
          });

          it('should work even with min and max the same.', function () {
            submission = formatTimestampSubmission('2011-11-11T11:11:00-07:00');
            // with width of 10 seconds and 30 buckets, max should be adjusted to +5 minutes
            maxAfter = formatTimestampSubmission('2011-11-11T11:16:00-07:00');

            bucketAgRef = reference.columns[5].groupAggregate.histogram(bucketCount, submission, submission);

            expect(formatTimestampSubmission(bucketAgRef._min), 'Histogram min was not set properly on reference').toBe(submission);
            expect(formatTimestampSubmission(bucketAgRef._max), 'Histogram max was not set properly on reference').toBe(maxAfter);
            expect(bucketAgRef._numberOfBuckets, 'Histogram bucket count was not set properly on reference').toBe(bucketCount);
            expect(bucketAgRef._bucketWidth, 'Histogram bucket width was not set properly on reference').toBe(10);
          });
        });
      });
    });
  });
};
