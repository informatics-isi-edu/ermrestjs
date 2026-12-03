import moment from 'moment-timezone';
import { run } from 'node:test';

const ISRD_TESTERS_GROUP_ID = 'https://auth.globus.org/9d596ac6-22b9-11e6-b519-22000aef184d';

export function execute (options) {
  var module = options.includes.ermRest;
  var formatUtils = module._formatUtils;
  describe("Print utils, For pretty printing values based on a value's type, ", function () {
    // Test Cases:
    it('printFloat() should format floats correctly.', function () {
      var printFloat = formatUtils.printFloat;
      var options = { numFracDigits: 4 };
      expect(printFloat(null)).toBe('');
      expect(printFloat(1234.0, options)).toBe('1,234.0000');
      expect(printFloat(23.0)).toBe('23.0000');
      expect(printFloat(0.0)).toBe('0.0000');

      // scientific notation tests
      expect(printFloat(100000000000)).toBe('100,000,000,000.0000');
      expect(printFloat(1000000000000)).toBe('1.0000e+12');
      expect(printFloat(0.000001)).toBe('0.0000');
      expect(printFloat(0.0000001)).toBe('1.0000e-7');

      expect(printFloat(1e11)).toBe('100,000,000,000.0000');
      expect(printFloat(1e12)).toBe('1.0000e+12');
      expect(printFloat(1e-6)).toBe('0.0000');
      expect(printFloat(1e-7)).toBe('1.0000e-7');
    });

    it('printBoolean() should format booleans correctly.', function () {
      var printBoolean = formatUtils.printBoolean;
      expect(printBoolean(null)).toBe('');
      expect(printBoolean(true)).toBe('true');
      expect(printBoolean(false)).toBe('false');
    });

    it('printInteger() should format integers correctly.', function () {
      var printInteger = formatUtils.printInteger;
      expect(printInteger(null)).toBe('');
      expect(printInteger(12341234)).toBe('12,341,234');
      expect(printInteger('0001')).toBe('1');
      expect(printInteger(233)).toBe('233');
      expect(printInteger(23)).toBe('23');
      expect(printInteger(23.0)).toBe('23');
      expect(printInteger(0.0)).toBe('0');
      expect(printInteger(23.101)).toBe('23');
      expect(printInteger(0.1)).toBe('0');
      expect(printInteger(0.5)).toBe('1');
      expect(printInteger(-435.0)).toBe('-435');
      expect(printInteger(-1435.0)).toBe('-1,435');
    });

    it('printDate() should format dates correctly.', function () {
      var printDate = formatUtils.printDate;
      expect(printDate(null)).toBe('');
      expect(printDate('2012-04-25 13:00:00.00 PST')).toBe('2012-04-25');
      expect(printDate(123.45)).toBe('');
    });

    it('printTimestamp() should format timestamps correctly.', function () {
      var printTimestamp = formatUtils.printTimestamp;
      var testTime = '2011-05-06T13:25:25-07:00';
      expect(printTimestamp(null)).toBe('');
      expect(printTimestamp(testTime)).toBe(moment(testTime).format('YYYY-MM-DD HH:mm:ss'));
      expect(printTimestamp()).toBe('');
    });

    it('printText() should format text correctly.', function () {
      var printText = formatUtils.printText;
      expect(printText(null)).toBe('');
      expect(printText('<b>Some text! &amp;</b>')).toBe('<b>Some text! &amp;</b>');
      expect(printText({ key: 123 })).toBe('{"key":123}');
      expect(printText({ key: 123, subkey: { subsubkey: 456 } })).toBe('{"key":123,"subkey":{"subsubkey":456}}');
    });

    it('printJSON() should show stringified version of JSON value.', function () {
      var printJSON = formatUtils.printJSON;
      expect(printJSON(null)).toBe('null');
      expect(printJSON('')).toBe('null');
      expect(printJSON(true)).toBe('true');
      expect(printJSON(false)).toBe('false');
      expect(printJSON(2.9)).toBe('2.9');
      let valueToTest = { name: 'testing' };
      let expectedJSON = JSON.stringify(valueToTest, undefined, 2);
      expect(printJSON(valueToTest)).toBe(expectedJSON);
    });

    describe('printMarkdown(), ', function () {
      var printMarkdown = formatUtils.printMarkdown;
      var testPrintMarkdown = function (input, expected, inline, error) {
        expect(printMarkdown(input, { inline: inline })).toBe(expected, error);
      };

      it("should return the input if it's invalid format.", function () {
        expect(formatUtils.printMarkdown('[test](test\r.com){.download download}', { inline: true })).toBe('[test](test\r.com){.download download}');
      });

      it('should trap a markdown-it-attrs failure and fall back to the raw value without leaking its message or stack to the console.', function () {
        // A link with an empty URL followed by an attribute block makes markdown-it-attrs
        // throw inside a transform; the library only reports it via console.error (the
        // message followed by error.stack). renderMarkdown traps that signal to fall back,
        // and must not let either line leak to the real console.
        // the `&` makes sure the fallback is escaped (the result is used as HTML)
        var badInput = 'a & b [link]() {.classname}';
        var calls = [];
        var spy = function () { calls.push(Array.prototype.slice.call(arguments)); };
        var origError = console.error;
        console.error = spy;
        var out, restored;
        try {
          out = formatUtils.printMarkdown(badInput, { inline: true });
          restored = console.error; // renderMarkdown should put our spy back when it is done
        } finally {
          console.error = origError;
        }
        expect(out).toBe('a &amp; b [link]() {.classname}', 'should fall back to the escaped raw value');
        expect(restored).toBe(spy, 'renderMarkdown should restore console.error after it finishes');
        var leaked = calls.filter(function (args) {
          return typeof args[0] === 'string' && (args[0].indexOf('markdown-it-attrs:') === 0 || /\n\s+at\s/.test(args[0]));
        });
        expect(leaked.length).toBe(0, 'markdown-it-attrs message/stack leaked to console.error: ' + JSON.stringify(leaked));
      });

      describe('should support default markdown tags.', function () {
        var testMarkdown = function (markdown, expected, message) {
          if (message) {
            expect(printMarkdown(markdown)).toBe(expected, message);
          } else {
            expect(printMarkdown(markdown)).toBe(expected);
          }
        };

        it('paragraph', function () {
          testMarkdown('markdown', '<p>markdown</p>\n');
        });

        it('strong', function () {
          testMarkdown('*markdown*', '<p><em>markdown</em></p>\n', 'case 1');
          testMarkdown('_markdown_', '<p><em>markdown</em></p>\n', 'case 2');
        });

        it('emphasis', function () {
          testMarkdown('**markdown**', '<p><strong>markdown</strong></p>\n', 'case 1');
          testMarkdown('__markdown__', '<p><strong>markdown</strong></p>\n', 'case 2');
          testMarkdown('*foo**bar**baz*', '<p><em>foo<strong>bar</strong>baz</em></p>\n', 'case 3 (combination of strong and em)');
        });

        it('heading 1', function () {
          testMarkdown('# heading 1', '<h1>heading 1</h1>\n');
        });

        it('heading 2', function () {
          testMarkdown('## heading 2', '<h2>heading 2</h2>\n');
        });

        it('link', function () {
          testMarkdown('[NormalLink](https://example.org/chaise/search)', '<p><a href=\"https://example.org/chaise/search\">NormalLink</a></p>\n');
        });

        it('image', function () {
          testMarkdown('![a random image](random_image.com)', '<p><img src="random_image.com" alt="a random image" class="-chaise-post-load chaise-image-fallback"></p>\n');
        });

        it('block quote', function () {
          testMarkdown('> some quote', '<blockquote>\n<p>some quote</p>\n</blockquote>\n');
        });

        it('unordered list', function () {
          testMarkdown('- item 1\n- item 2\n- item 3', '<ul>\n<li>item 1</li>\n<li>item 2</li>\n<li>item 3</li>\n</ul>\n', 'case1');
          testMarkdown(
            '- item 1\n\n\n- item 2\n- item 3',
            '<ul>\n<li>\n<p>item 1</p>\n</li>\n<li>\n<p>item 2</p>\n</li>\n<li>\n<p>item 3</p>\n</li>\n</ul>\n',
            'case2 (with extra spacing)',
          );

          testMarkdown(
            '- item 1\n\n :span::/span:\n- item 2\n- item 3',
            '<ul>\n<li>item 1</li>\n</ul>\n<p>:span::/span:</p>\n<ul>\n<li>item 2</li>\n<li>item 3</li>\n</ul>\n',
            'case2 (with span)',
          );
        });

        it('ordered list', function () {
          testMarkdown('1. item 1\n2. item 2\n3. item 3', '<ol>\n<li>item 1</li>\n<li>item 2</li>\n<li>item 3</li>\n</ol>\n');
        });

        it('hr rule', function () {
          testMarkdown('Horizontal rule: \n\n---', '<p>Horizontal rule:</p>\n<hr>\n', 'case 1');
          testMarkdown('Horizontal rule: \n\n***', '<p>Horizontal rule:</p>\n<hr>\n', 'case 2');
        });

        it('inline code block', function () {
          testMarkdown('`inline code` with backticks', '<p><code>inline code</code> with backticks</p>\n');
        });

        it('code block', function () {
          testMarkdown(
            '```\n # code block\nprint `3 backticks or`\n[caption](example.com)\n```',
            '<pre><code> # code block\nprint `3 backticks or`\n[caption](example.com)\n</code></pre>\n',
          );
        });

        it('table', function () {
          var expected =
            '<table>\n<thead>\n<tr>\n<th>heading1</th>\n<th>heading 2</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>text1</td>\n<td>text2</td>\n</tr>\n</tbody>\n</table>\n';
          testMarkdown('|heading1|heading 2|\n|-|-|\n|text1|text2|\n', expected);
        });

        it('table and link after it', function () {
          var expected =
            '<table>\n<thead>\n<tr>\n<th>heading1</th>\n<th>heading 2</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>text1</td>\n<td>text2</td>\n</tr>\n</tbody>\n</table>\n<p><a href="https://example.com/a.2">caption</a></p>\n';
          testMarkdown('|heading1|heading 2|\n|-|-|\n|text1|text2|\n\n[caption](https://example.com/a.2)', expected);
        });
      });

      it('should return empty string for null.', function () {
        expect(printMarkdown(null)).toBe('');
      });

      it('should support elements with attributes.', function () {
        // Check for link tag with download attribute
        expect(printMarkdown('[Link With Download](https://code.jquery.com/jquery-3.1.0.js){download .btn .btn-primary}')).toBe(
          '<p><a href="https://code.jquery.com/jquery-3.1.0.js" download="" class="btn btn-primary">Link With Download</a></p>\n',
          'invalid link with tag',
        );

        // Check for image tag with size
        expect(
          printMarkdown(
            '**Image With Size** \n ![ImageWithSize](http://assets.barcroftmedia.com.s3-website-eu-west-1.amazonaws.com/assets/images/recent-images-11.jpg){width=800 height=300}',
          ),
        ).toBe(
          '<p><strong>Image With Size</strong><br>\n<img src="http://assets.barcroftmedia.com.s3-website-eu-west-1.amazonaws.com/assets/images/recent-images-11.jpg" alt="ImageWithSize" width="800" height="300" class="-chaise-post-load chaise-image-fallback"></p>\n',
          'invalid image with tag',
        );

        // Check for thumbnail with link to original image
        expect(
          printMarkdown(
            '[![Image](http://assets.barcroftmedia.com.s3-website-eu-west-1.amazonaws.com/assets/images/recent-images-11.jpg){width=500 height=400}](https://static.pexels.com/photos/2324/skyline-buildings-new-york-skyscrapers.jpg){target=_blank}',
          ),
        ).toBe(
          '<p><a href="https://static.pexels.com/photos/2324/skyline-buildings-new-york-skyscrapers.jpg" target="_blank"><img src="http://assets.barcroftmedia.com.s3-website-eu-west-1.amazonaws.com/assets/images/recent-images-11.jpg" alt="Image" width="500" height="400" class="-chaise-post-load chaise-image-fallback"></a></p>\n',
          'invalid thumbnail with tag',
        );
      });

      it('should support :::iframe.', function () {
        // 01: Check for iframe with height and width
        expect(printMarkdown('::: iframe [Chaise](https://example.org/chaise/search){width=800 height=300} \n:::')).toBe(
          '<figure class="embed-block -chaise-post-load"><div class="figcaption-wrapper" style="width: 800px;"><figcaption class="embed-caption">Chaise</figcaption><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div></div><iframe src="https://example.org/chaise/search" width="800" height="300"></iframe></figure>',
          'case 01',
        );

        // 02: Check for iframe tag with a link and caption
        var iframeMarkdown =
          '::: iframe [SOME LINK CAPTION](https://example.org/chaise/search){height=400 link=https://example.org/chaise/search} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load"><div class="figcaption-wrapper" style="width: 100%;"><figcaption class="embed-caption"><a href="https://example.org/chaise/search">SOME LINK CAPTION</a></figcaption><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div></div><iframe src="https://example.org/chaise/search" height="400"></iframe></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 02');

        // 03: Check for iframe tag with a link and caption at the bottom with no figure-style and figure-class
        var iframeMarkdown = '::: iframe [CAPTION](https://example.org/chaise/search){link="https://example.org/chaise/search" pos="bottom"} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load"><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div><iframe src="https://example.org/chaise/search"></iframe><figcaption class="embed-caption"><a href="https://example.org/chaise/search">CAPTION</a></figcaption></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 03');

        // 04: Check for iframe tag with a link and caption at the bottom with figure-style and figure-class
        var iframeMarkdown =
          '::: iframe [CAPTION](https://example.org/chaise/search){link="https://example.org/chaise/search" pos="bottom" figure-class="iclass" figure-style="border:1px solid;"} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load iclass" style="border:1px solid;"><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div><iframe src="https://example.org/chaise/search"></iframe><figcaption class="embed-caption"><a href="https://example.org/chaise/search">CAPTION</a></figcaption></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 04');

        // 05: Check for iframe tag with a caption at the bottom with caption-style and caption-class
        var iframeMarkdown =
          '::: iframe [CAPTION](https://example.org/chaise/search){pos="bottom" caption-class="cclass" caption-style="font-weight:500;"} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load"><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div><iframe src="https://example.org/chaise/search"></iframe><figcaption class="embed-caption cclass" style="font-weight:500;">CAPTION</figcaption></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 05');

        // 05.1: Check for iframe tag with min/max width applied to the iframe and the container for the caption and fullscreen button
        var iframeMarkdown = '::: iframe [CAPTION](https://example.org/chaise/search){style="min-width:400px; max-width:900px;"} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load"><div class="figcaption-wrapper" style="width: 100%;min-width:400px;max-width:900px"><figcaption class="embed-caption">CAPTION</figcaption><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div></div><iframe src="https://example.org/chaise/search" style="min-width:400px; max-width:900px;"></iframe></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 05.1');

        // 06: Check for iframe tag with a caption at the bottom with figure-style and caption-class
        var iframeMarkdown =
          '::: iframe [CAPTION](https://example.org/chaise/search){pos="bottom" caption-class="cclass" figure-style="font-weight:500;"} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load" style="font-weight:500;"><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div><iframe src="https://example.org/chaise/search"></iframe><figcaption class="embed-caption cclass">CAPTION</figcaption></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 06');

        // 07: iframe with caption-link
        var iframeMarkdown =
          '::: iframe [Value](https://example.org/chaise/search){caption-link="https://example.org/chaise/caption"} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load"><div class="figcaption-wrapper" style="width: 100%;"><figcaption class="embed-caption"><a href="https://example.org/chaise/caption">Value</a></figcaption><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div></div><iframe src="https://example.org/chaise/search"></iframe></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 07');

        // 08: iframe with caption-link and caption-link-attrs
        var iframeMarkdown =
          '::: iframe [Value](https://example.org/chaise/search){caption-link="https://example.org/chaise/caption2" caption-link-attrs=download} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load"><div class="figcaption-wrapper" style="width: 100%;"><figcaption class="embed-caption"><a href="https://example.org/chaise/caption2" download>Value</a></figcaption><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div></div><iframe src="https://example.org/chaise/search"></iframe></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 08');

        // 09: check for iframe tag with classes and target=_blank for fullscreen button
        var iframeMarkdown =
          '::: iframe [SOME LINK CAPTION](https://example.org/chaise/search){.class-one .class-two fullscreen-target=_blank} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load"><div class="figcaption-wrapper" style="width: 100%;"><figcaption class="embed-caption">SOME LINK CAPTION</figcaption><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.org/chaise/search" target="_blank"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div></div><iframe src="https://example.org/chaise/search" class="class-one class-two"></iframe></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 09');

        // 10: Testing for YouTube video with classes
        var iframeMarkdown = '::: iframe [SOME LINK CAPTION](https://www.youtube.com/embed/op1-Cw_l1Ow){.class-one .class-two} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load"><div class="figcaption-wrapper" style="width: 100%;"><figcaption class="embed-caption">SOME LINK CAPTION</figcaption><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://www.youtube.com/embed/op1-Cw_l1Ow"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div></div><span class="video-info-in-print" style="display:none;">Note: YouTube video ( https://www.youtube.com/embed/op1-Cw_l1Ow ) is hidden in print</span><iframe src="https://www.youtube.com/embed/op1-Cw_l1Ow" class="class-one class-two hide-in-print"></iframe></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 10');

        // 11: Testing for YouTube video
        var iframeMarkdown =
          '::: iframe [SOME LINK CAPTION](https://www.youtube.com/embed/op1-Cw_l1Ow){width=640 height=480 link=https://www.youtube.com/embed/op1-Cw_l1Ow} \n:::';
        var iframeHTML =
          '<figure class="embed-block -chaise-post-load"><div class="figcaption-wrapper" style="width: 640px;"><figcaption class="embed-caption"><a href="https://www.youtube.com/embed/op1-Cw_l1Ow">SOME LINK CAPTION</a></figcaption><div class="iframe-btn-container"><a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://www.youtube.com/embed/op1-Cw_l1Ow"><span class="chaise-btn-icon fullscreen-icon"></span><span>Full screen</span></a></div></div><span class="video-info-in-print" style="display:none;">Note: YouTube video ( https://www.youtube.com/embed/op1-Cw_l1Ow ) is hidden in print</span><iframe src="https://www.youtube.com/embed/op1-Cw_l1Ow" width="640" height="480" class="hide-in-print"></iframe></figure>';
        expect(printMarkdown(iframeMarkdown)).toBe(iframeHTML, 'case 11');

        // 12: Check for dropdown tag
        var dropdownMarkdown =
          '::: dropdown MYCAPTION{.btn-lg} [CAPTION1](https://example.org/chaise/search){.btn .btn-danger} [CAPTION2](https://example.org/chaise/search) [CAPTION3](https://example.org/chaise/search) \n:::';
        var dropdownHTML =
          '<div class="btn-group markdown-dropdown"><button type="button"  class="btn btn-primary btn-lg">MYCAPTION</button><button type="button" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false"  class="btn btn-primary dropdown-toggle btn-lg"><span class="caret"></span><span class="visually-hidden">Toggle Dropdown</span></button><ul class="dropdown-menu"><li><a href="https://example.org/chaise/search" class="btn btn-danger" >CAPTION1</a></li><li><a href="https://example.org/chaise/search" >CAPTION2</a></li><li><a href="https://example.org/chaise/search" >CAPTION3</a></li></ul></div>';
        expect(printMarkdown(dropdownMarkdown)).toBe(dropdownHTML, 'case 12');

        // 13: Check for iframe followed by a dropdown using markdown for both
        expect(printMarkdown(iframeMarkdown + '\n' + dropdownMarkdown)).toBe(iframeHTML + dropdownHTML, 'case 13');
      });

      describe('should support :::image.', function () {
        it('image with link and height', () => {
          // Check for thumbnail with link to original image and a caption
          expect(
            printMarkdown(
              ':::image [Skyscrapers](http://assets.barcroftmedia.com.s3-website-eu-west-1.amazonaws.com/assets/images/recent-images-11.jpg){height=200 link=https://static.pexels.com/photos/2324/skyline-buildings-new-york-skyscrapers.jpg} \n:::',
            ),
          ).toBe(
            '<figure class="embed-block -chaise-post-load" style="display:inline-block;"><a href="https://static.pexels.com/photos/2324/skyline-buildings-new-york-skyscrapers.jpg" target="_blank"><figcaption class="embed-caption">Skyscrapers</figcaption><img src="http://assets.barcroftmedia.com.s3-website-eu-west-1.amazonaws.com/assets/images/recent-images-11.jpg" height="200" class="chaise-image-fallback" /></a></figure>',
          );
        });

        it('image using chaise-image-preview', () => {
          expect(
            printMarkdown(':::image [](https://example.com/a.png){figure-class=chaise-image-preview image-preview-max-height="40vh"} \n:::'),
          ).toBe(
            '<figure class="embed-block -chaise-post-load chaise-image-preview" style="display:inline-block;"><figcaption class="embed-caption"></figcaption><img src="https://example.com/a.png" image-preview-max-height="40vh" class="chaise-image-fallback" /></figure>',
          );
        });

        it('image with figure-style', () => {
          expect(printMarkdown(':::image [](https://example.com/a.png){figure-style=max-width:400px} \n:::')).toBe(
            '<figure class="embed-block -chaise-post-load" style="max-width:400px"><figcaption class="embed-caption"></figcaption><img src="https://example.com/a.png" class="chaise-image-fallback" /></figure>',
          );
        });

        it('image with user-provided class appends the fallback class', () => {
          expect(printMarkdown(':::image [caption](https://example.com/a.png){.test} \n:::')).toBe(
            '<figure class="embed-block -chaise-post-load" style="display:inline-block;"><figcaption class="embed-caption">caption</figcaption><img src="https://example.com/a.png" class="chaise-image-fallback test" /></figure>',
          );
        });
      });

      it('should support :::video', function () {
        //01: Check for proper rendering of video tag with no attributes
        var videoMarkDown = '::: video [caption](http://techslides.com/demos/sample-videos/small.mp4){} \n:::';
        var videoHTML =
          '<figure><figcaption>caption</figcaption><span class="video-info-in-print" style="display:none;">Note: Video (http://techslides.com/demos/sample-videos/small.mp4) is hidden in print </span><video controls class="-chaise-post-load hide-in-print" ><source src="http://techslides.com/demos/sample-videos/small.mp4" type="video/mp4"></video></figure>';
        expect(printMarkdown(videoMarkDown)).toBe(videoHTML, '01');

        //02: Check for proper rendering of video tag with height and width attributes
        var videoMarkDown = '::: video [caption](http://techslides.com/demos/sample-videos/small.mp4){width=800 height=200} \n:::';
        var videoHTML =
          '<figure><figcaption>caption</figcaption><span class="video-info-in-print" style="display:none;">Note: Video (http://techslides.com/demos/sample-videos/small.mp4) is hidden in print </span><video controls class="-chaise-post-load hide-in-print" width="800" height="200" ><source src="http://techslides.com/demos/sample-videos/small.mp4" type="video/mp4"></video></figure>';
        expect(printMarkdown(videoMarkDown)).toBe(videoHTML, '02');

        //03: Check for proper rendering of video tag with height and width attributes and some boolean attributes like loop and muted
        var videoMarkDown = '::: video [caption](http://techslides.com/demos/sample-videos/small.mp4){width=800 height=200 loop muted} \n:::';
        var videoHTML =
          '<figure><figcaption>caption</figcaption><span class="video-info-in-print" style="display:none;">Note: Video (http://techslides.com/demos/sample-videos/small.mp4) is hidden in print </span><video controls class="-chaise-post-load hide-in-print" width="800" height="200" loop muted ><source src="http://techslides.com/demos/sample-videos/small.mp4" type="video/mp4"></video></figure>';
        expect(printMarkdown(videoMarkDown)).toBe(videoHTML, '03');

        //04: Check for proper rendering of video tag with some invalid attributes
        var videoMarkDown = '::: video [caption](http://techslides.com/demos/sample-videos/small.mp4){loop=5 width=800} \n:::';
        var videoHTML =
          '<figure><figcaption>caption</figcaption><span class="video-info-in-print" style="display:none;">Note: Video (http://techslides.com/demos/sample-videos/small.mp4) is hidden in print </span><video controls class="-chaise-post-load hide-in-print" width="800" ><source src="http://techslides.com/demos/sample-videos/small.mp4" type="video/mp4"></video></figure>';
        expect(printMarkdown(videoMarkDown)).toBe(videoHTML, '04');

        //05: check for proper rendering of video tag with class
        var videoMarkDown = '::: video [caption](http://techslides.com/demos/sample-videos/small.mp4){width=400 .class-one .class-two} \n:::';
        var videoHTML =
          '<figure><figcaption>caption</figcaption><span class="video-info-in-print" style="display:none;">Note: Video (http://techslides.com/demos/sample-videos/small.mp4) is hidden in print </span><video controls class="-chaise-post-load hide-in-print class-one class-two" width="400" ><source src="http://techslides.com/demos/sample-videos/small.mp4" type="video/mp4"></video></figure>';
        expect(printMarkdown(videoMarkDown)).toBe(videoHTML, '05');
      });

      describe('escaping untrusted values', function () {
        it('keeps null and undefined', function () {
          expect(module.renderMarkdown(null)).toBe(null, 'null');
          expect(module.renderMarkdown(undefined)).toBe(undefined, 'undefined');
        });

        it('ignores handler and URL attributes', function () {
          var out = printMarkdown('[link](https://example.com){onclick=x OnMouseOver=x href=https://example.org data-x=1 val=1 target=_blank}');
          expect(out).not.toContain('onclick', 'onclick');
          expect(out).not.toContain('OnMouseOver', 'mixed case handler');
          expect(out).toContain('href="https://example.com"', 'href must come from the link');
          expect(out).not.toContain('example.org', 'href override');
          expect(out).toContain('data-x="1"', 'data attribute');
          expect(out).toContain('val="1"', 'custom attribute');
          expect(out).toContain('target="_blank"', 'target');
        });

        it('escapes :::iframe URLs and attributes', function () {
          var out = printMarkdown('::: iframe [c](https://example.org/?a=1&b=2){fullscreen-target="x y"} \n:::');
          expect(out).toContain('<iframe src="https://example.org/?a=1&amp;b=2"', 'iframe src');
          expect(out).toContain('href="https://example.org/?a=1&amp;b=2" target="x y"', 'fullscreen button');
        });

        it('validates caption-link and caption-link-attrs', function () {
          var valid = printMarkdown('::: iframe [c](https://example.org){caption-link="https://example.org/cap" caption-link-attrs="download title=\'a b\' a/x=y"} \n:::');
          expect(valid).toContain('<a href="https://example.org/cap" download title="a b" a>c</a>', 'valid caption link');
          expect(valid).not.toContain('x=', 'stop at the malformed part');

          var invalid = printMarkdown('::: iframe [c](https://example.org){caption-link="javascript:void(0)"} \n:::');
          expect(invalid).toContain('<figcaption class="embed-caption">c</figcaption>', 'caption without the link');
          expect(invalid).not.toContain('javascript:', 'invalid caption link');

          var dataLink = printMarkdown('::: iframe [c](https://example.org){caption-link="data:image/png;base64,AAAA"} \n:::');
          expect(dataLink).not.toContain('data:', 'data caption link');
        });

        it('validates :::image link', function () {
          var out = printMarkdown('::: image [c](https://example.org/a.png){link="javascript:void(0)"} \n:::');
          expect(out).not.toContain('javascript:', 'invalid enlarge link');
          expect(out).toContain('<img src="https://example.org/a.png"', 'image');
        });

        it('quotes :::video width', function () {
          var out = printMarkdown('::: video [v](https://example.org/a.mp4){width="1 2"} \n:::');
          expect(out).toContain('width="1 2"', 'width');
        });

        it('escapes :::dropdown text', function () {
          var out = printMarkdown('::: dropdown a &lt;i&gt; b [&lt;b&gt;x](https://example.org/?a=1&b=2) \n:::');
          expect(out).toContain('>a &lt;i&gt; b</button>', 'caption');
          expect(out).toContain('<a href="https://example.org/?a=1&amp;b=2" >&lt;b&gt;x</a>', 'link');
        });

        it('escapes :::geneSequence text', function () {
          var out = printMarkdown('::: geneSequence ACGT&lt;b&gt; \n:::');
          expect(out).toContain('<span class="chaise-gene-sequence-chunk">ACGT&lt;b&gt;</span>', 'sequence');
        });

        it('escapes :::filePreview caption', function () {
          var out = printMarkdown('::: filePreview [a " b](https://example.org/f.txt?a=1&b=2) \n:::');
          expect(out).toContain('data-file-url="https://example.org/f.txt?a=1&amp;b=2"', 'file url');
          expect(out).toContain('data-download-btn-caption="a &quot; b"', 'caption');
        });
      });

      it('should support :::div', function () {
        // Single-line syntax with class
        testPrintMarkdown(':::div value \n:::', '<div>value</div>\n', false, 'single-line without attributes');
        testPrintMarkdown(':::div value{.class-name} \n:::', '<div class="class-name">value</div>\n', false, 'single-line with class');

        // Multi-line syntax with attributes
        testPrintMarkdown(':::div {.outer-class}\nContent here\n:::', '<div class="outer-class"><p>Content here</p>\n</div>\n', false, 'multi-line with class');
        testPrintMarkdown(':::div {#my-id .my-class}\nSome text\n:::', '<div id="my-id" class="my-class"><p>Some text</p>\n</div>\n', false, 'multi-line with id and class');
        testPrintMarkdown(':::div {.card data-value="test"}\nCard content\n:::', '<div class="card" data-value="test"><p>Card content</p>\n</div>\n', false, 'multi-line with multiple attributes');

        // Nested divs
        testPrintMarkdown(':::div {.outer}\n::::div {.inner}\nNested content\n::::\n:::', '<div class="outer"><div class="inner"><p>Nested content</p>\n</div>\n</div>\n', false, 'nested divs');
        testPrintMarkdown(':::div {.level1}\n::::div {.level2}\n:::::div {.level3}\nDeeply nested\n:::::\n::::\n:::', '<div class="level1"><div class="level2"><div class="level3"><p>Deeply nested</p>\n</div>\n</div>\n</div>\n', false, 'triple nested divs');

        // Div with markdown content (paragraph tags should be unwrapped for single elements)
        testPrintMarkdown(':::div {.container}\n![image](https://example.com/img.jpg){.img-fluid}\n:::', '<div class="container"><img src="https://example.com/img.jpg" alt="image" class="img-fluid -chaise-post-load chaise-image-fallback">\n</div>\n', false, 'div with image (p tag unwrapped)');
        testPrintMarkdown(':::div {.wrapper}\n# Heading\n:::', '<div class="wrapper"><h1>Heading</h1>\n</div>\n', false, 'div with heading (p tag unwrapped)');
        testPrintMarkdown(':::div {.link-container}\n[Link text](https://example.com){.btn}\n:::', '<div class="link-container"><a href="https://example.com" class="btn">Link text</a>\n</div>\n', false, 'div with single link (p tag unwrapped)');

        // Bootstrap card structure
        const cardMarkdown = ':::div {.card style="width:200px;"}\n![Card image](https://example.com/card.jpg){.card-img-top}\n::::div {.card-body}\n#### [Card Title](https://example.com){.card-title}\n[seqFISH](https://example.com/seqfish){.vocab}\n::::\n:::';
        const cardHTML = '<div class="card" style="width:200px;"><img src="https://example.com/card.jpg" alt="Card image" class="card-img-top -chaise-post-load chaise-image-fallback">\n<div class="card-body"><h4><a href="https://example.com" class="card-title">Card Title</a></h4>\n<a href="https://example.com/seqfish" class="vocab">seqFISH</a>\n</div>\n</div>\n';
        testPrintMarkdown(cardMarkdown, cardHTML, false, 'bootstrap card with image and nested body');

        // Card with just text in body
        const cardTextMarkdown = ':::div {.card}\n::::div {.card-body}\nSome quick example text to build on the card title and make up the bulk of the card content.\n::::\n:::';
        const cardTextHTML = '<div class="card"><div class="card-body"><p>Some quick example text to build on the card title and make up the bulk of the card content.</p>\n</div>\n</div>\n';
        testPrintMarkdown(cardTextMarkdown, cardTextHTML, false, 'card with text paragraph in body');

        // Div with iframe and image blocks
        const divWithIframeMarkdown = ':::div {.iframe-container}\n::::image [caption](http:://example.com/image.png){width=500 height=400} \n::::\n:::: iframe [View Map](https://example.com/map){width=800 height=600 .embed-responsive} \n::::\n:::';
        const divWithIframeHTML = [
          '<div class="iframe-container">',
          '<figure class="embed-block -chaise-post-load" style="display:inline-block;">',
          '<figcaption class="embed-caption">caption</figcaption>',
          '<img src="http:://example.com/image.png" width="500" height="400" class="chaise-image-fallback" />',
          '</figure>',
          '<figure class="embed-block -chaise-post-load">',
          '<div class="figcaption-wrapper" style="width: 800px;">',
          '<figcaption class="embed-caption">View Map</figcaption>',
          '<div class="iframe-btn-container">',
          '<a class="chaise-btn chaise-btn-secondary chaise-btn-iframe" href="https://example.com/map">',
          '<span class="chaise-btn-icon fullscreen-icon"></span>',
          '<span>Full screen</span>',
          '</a>',
          '</div>',
          '</div>',
          '<iframe src="https://example.com/map" width="800" height="600" class="embed-responsive"></iframe>',
          '</figure>',
          '</div>\n'
        ].join('');
        testPrintMarkdown(divWithIframeMarkdown, divWithIframeHTML, false, 'div containing iframe block');

        // Div with video block
        const divWithVideoMarkdown = ':::div {.video-wrapper}\n:::: video [Video Title](https://example.com/video.mp4){width=640 height=480}\n::::\n:::';
        const divWithVideoHTML = [
          '<div class="video-wrapper">',
          '<figure>',
          '<figcaption>Video Title</figcaption>',
          '<span class="video-info-in-print" style="display:none;">',
          'Note: Video (https://example.com/video.mp4) is hidden in print ',
          '</span>',
          '<video controls class="-chaise-post-load hide-in-print" >',
          '<source src="https://example.com/video.mp4" type="video/mp4">',
          '</video>',
          '</figure>',
          '</div>\n'
        ].join('');
        testPrintMarkdown(divWithVideoMarkdown, divWithVideoHTML, false, 'div containing video block');

        // Div with multiple elements
        const divMultiMarkdown = ':::div {.section}\n## Section Title\n\nThis is a paragraph.\n\n- List item 1\n- List item 2\n:::'
        const divMultiHTML = '<div class="section"><h2>Section Title</h2>\n<p>This is a paragraph.</p>\n<ul>\n<li>List item 1</li>\n<li>List item 2</li>\n</ul>\n</div>\n';
        testPrintMarkdown(divMultiMarkdown, divMultiHTML, false, 'div with multiple block elements');
      });

      it('should support [[rid]]', function () {
        expect(printMarkdown('[[1-HBO4]]')).toBe('<p><a href="/id/1-HBO4">1-HBO4</a></p>\n', 'invalid rid template');
        expect(printMarkdown('[[1-HBO4]]', { inline: true })).toBe('<a href="/id/1-HBO4">1-HBO4</a>', 'invalid rid template');
        expect(printMarkdown('[[1-HBO4]]()')).toBe('<p><a href="">[1-HBO4]</a></p>\n', 'link md syntax should take precedence');
      });

      it('should support superscript and subscript.', function () {
        expect(printMarkdown('H~2~0')).toBe('<p>H<sub>2</sub>0</p>\n', 'invalid sub');
        expect(printMarkdown('H~2~{.test}0')).toBe('<p>H<sub class="test">2</sub>0</p>\n', 'invalid sub with attrs');
        expect(printMarkdown('13^th^')).toBe('<p>13<sup>th</sup></p>\n', 'invalid sup');
      });

      it('should support :span:.', function () {
        expect(printMarkdown('This is :span: special case:/span:.')).toBe('<p>This is <span> special case</span>.</p>\n', 'invalid span');
        expect(printMarkdown('This is :span: special case:/span:.', { inline: true })).toBe(
          'This is <span> special case</span>.',
          'invalid inline span',
        );
        expect(printMarkdown(':span:special:/span:{.test}', { inline: true })).toBe(
          '<span class="test">special</span>',
          'invalid inline span with attrs',
        );
        expect(printMarkdown(':span::/span:{.glyph-icon .glyph-danger}', { inline: true })).toBe(
          '<span class="glyph-icon glyph-danger"></span>',
          'invalid empty inline span with attrs',
        );
      });

      it('should support :mdEscape:.', function () {
        expect(printMarkdown('This :mdEscape: [caption](example.com) should not be rendered :/mdEscape:.')).toBe(
          '<p>This <span> [caption](example.com) should not be rendered </span>.</p>\n',
          'invalid span',
        );
        expect(printMarkdown('This :mdEscape: [caption](example.com) should not be rendered :/mdEscape:.', { inline: true })).toBe(
          'This <span> [caption](example.com) should not be rendered </span>.',
          'invalid inline span',
        );

        expect(printMarkdown('JSON: :mdEscape:{"name": "a valid name"}:/mdEscape:', { inline: true })).toEqual(
          'JSON: <span>{“name”: “a valid name”}</span>',
        );
      });

      it('should support table with classname attribute.', function () {
        var mkString = '|heading|\n|-|\n|text|\n\n{.class-name}';
        expect(printMarkdown(mkString)).toBe(
          '<table class="class-name">\n<thead>\n<tr>\n<th>heading</th>\n</tr>\n</thead>\n<tbody>\n<tr>\n<td>text</td>\n</tr>\n</tbody>\n</table>\n',
        );
      });

      describe('regarding external links, ', function () {
        it('should not do anything extra if client-config is not set properly.', function () {
          testPrintMarkdown('[caption](http://external.com)', '<a href="http://external.com">caption</a>', true, 'test 01');
          testPrintMarkdown('[caption](http://internal.com){.test}', '<a href="http://internal.com" class="test">caption</a>', true, 'test 02');
        });

        it('should use the passed hosts to detect external link and add external-link-icon and external-link', function (done) {
          //add client config
          options.ermRest
            .setClientConfig({
              internalHosts: ['a.com', 'internal.com'],
            })
            .then(function () {
              testPrintMarkdown(
                '[caption](http://external.com)',
                '<a href="http://external.com" class="external-link-icon external-link">caption</a>',
                true,
                'test 01',
              );
              testPrintMarkdown(
                '[caption](http://external.com){.test}',
                '<a href="http://external.com" class="test external-link-icon external-link">caption</a>',
                true,
                'test 02',
              );
              testPrintMarkdown('[caption](http://internal.com){.test}', '<a href="http://internal.com" class="test">caption</a>', true, 'test 03');
              testPrintMarkdown('[caption](https://a.com?q=123)', '<a href="https://a.com?q=123">caption</a>', true, 'test 04');

              // remove the client config
              return options.ermRest.setClientConfig({});
            })
            .then(function () {
              done();
            });
        });

        it('should not add the external-link if the disableExternalLinkModal is true.', function (done) {
          //add client config
          options.ermRest
            .setClientConfig({
              internalHosts: ['a.com', 'internal.com'],
              disableExternalLinkModal: true,
            })
            .then(function () {
              testPrintMarkdown(
                '[caption](http://external.com)',
                '<a href="http://external.com" class="external-link-icon">caption</a>',
                true,
                'test 01',
              );
              testPrintMarkdown(
                '[caption](http://external.com){.test}',
                '<a href="http://external.com" class="test external-link-icon">caption</a>',
                true,
                'test 02',
              );
              testPrintMarkdown('[caption](http://internal.com){.test}', '<a href="http://internal.com" class="test">caption</a>', true, 'test 03');
              testPrintMarkdown('[caption](https://a.com?q=123)', '<a href="https://a.com?q=123">caption</a>', true, 'test 04');

              // remove the client config
              return options.ermRest.setClientConfig({});
            })
            .then(function () {
              done();
            });
        });
      });

      it('should support :::GeneSequence', () => {
        const seq1 = [
          'MPVKGGSKCIKYLLFGFNFIFWLAGIAVLAIGLWLRFDSQTKSIFEQENNHSSFYTGVYILIGAGALMMLVGFLGCCGAVQESQCMLGLFFGFLLVIF',
          'AIEIAAAVWGYTHKDEVIKELQEFYKDTYQKLRSKDEPQRETLKAIHMALDCCGIAGPLEQFISDTCPKKQLLESFQVKPCPEAISEVFNNKFHIIGA',
          'VGIGIAVVMIFGMIFSMILCCAIRRSREMV',
        ].join('');

        const seq2 = 'AIEIAAAVWGYTHKDEVIKELQEFYKDTYQKLRSKDEPQRETLKAIHMALDCCGIAGPLEQFISDTCPKKQLLESFQVKPCPEAISEVF';

        testPrintMarkdown(
          `::: GeneSequence ${seq1} \n:::`,
          [
            '<div class="chaise-gene-sequence"  ><div class="chaise-gene-sequence-toolbar"></div>',
            '<span class="chaise-gene-sequence-chunk">MPVKGGSKCI</span><span class="chaise-gene-sequence-chunk">KYLLFGFNFI</span>',
            '<span class="chaise-gene-sequence-chunk">FWLAGIAVLA</span><span class="chaise-gene-sequence-chunk">IGLWLRFDSQ</span>',
            '<span class="chaise-gene-sequence-chunk">TKSIFEQENN</span><span class="chaise-gene-sequence-chunk">HSSFYTGVYI</span>',
            '<span class="chaise-gene-sequence-chunk">LIGAGALMML</span><span class="chaise-gene-sequence-chunk">VGFLGCCGAV</span>',
            '<span class="chaise-gene-sequence-chunk">QESQCMLGLF</span><span class="chaise-gene-sequence-chunk">FGFLLVIFAI</span>',
            '<span class="chaise-gene-sequence-chunk">EIAAAVWGYT</span><span class="chaise-gene-sequence-chunk">HKDEVIKELQ</span>',
            '<span class="chaise-gene-sequence-chunk">EFYKDTYQKL</span><span class="chaise-gene-sequence-chunk">RSKDEPQRET</span>',
            '<span class="chaise-gene-sequence-chunk">LKAIHMALDC</span><span class="chaise-gene-sequence-chunk">CGIAGPLEQF</span>',
            '<span class="chaise-gene-sequence-chunk">ISDTCPKKQL</span><span class="chaise-gene-sequence-chunk">LESFQVKPCP</span>',
            '<span class="chaise-gene-sequence-chunk">EAISEVFNNK</span><span class="chaise-gene-sequence-chunk">FHIIGAVGIG</span>',
            '<span class="chaise-gene-sequence-chunk">IAVVMIFGMI</span><span class="chaise-gene-sequence-chunk">FSMILCCAIR</span>',
            '<span class="chaise-gene-sequence-chunk">RSREMV</span></div>',
          ].join(''),
          false,
          'test 01',
        );

        testPrintMarkdown(
          `::: GeneSequence ${seq2} {.chaise-gene-sequence-compact data-chaise-tooltip="some-tooltip"} \n:::`,
          [
            '<div class="chaise-gene-sequence chaise-gene-sequence-compact"  data-chaise-tooltip="some-tooltip" >',
            '<div class="chaise-gene-sequence-toolbar"></div>',
            '<span class="chaise-gene-sequence-chunk">AIEIAAAVWG</span><span class="chaise-gene-sequence-chunk">YTHKDEVIKE</span>',
            '<span class="chaise-gene-sequence-chunk">LQEFYKDTYQ</span><span class="chaise-gene-sequence-chunk">KLRSKDEPQR</span>',
            '<span class="chaise-gene-sequence-chunk">ETLKAIHMAL</span><span class="chaise-gene-sequence-chunk">DCCGIAGPLE</span>',
            '<span class="chaise-gene-sequence-chunk">QFISDTCPKK</span><span class="chaise-gene-sequence-chunk">QLLESFQVKP</span>',
            '<span class="chaise-gene-sequence-chunk">CPEAISEVF</span></div>',
          ].join(''),
          false,
          'test 02',
        );

        testPrintMarkdown(
          `::: GeneSequence ${seq2} {.chaise-gene-sequence-compact .another-class class="third-class" width="300px"} \n:::`,
          [
            '<div class="chaise-gene-sequence chaise-gene-sequence-compact another-class third-class"  width="300px" >',
            '<div class="chaise-gene-sequence-toolbar"></div><span class="chaise-gene-sequence-chunk">AIEIAAAVWG</span>',
            '<span class="chaise-gene-sequence-chunk">YTHKDEVIKE</span><span class="chaise-gene-sequence-chunk">LQEFYKDTYQ</span>',
            '<span class="chaise-gene-sequence-chunk">KLRSKDEPQR</span><span class="chaise-gene-sequence-chunk">ETLKAIHMAL</span>',
            '<span class="chaise-gene-sequence-chunk">DCCGIAGPLE</span><span class="chaise-gene-sequence-chunk">QFISDTCPKK</span>',
            '<span class="chaise-gene-sequence-chunk">QLLESFQVKP</span><span class="chaise-gene-sequence-chunk">CPEAISEVF</span></div>',
          ].join(''),
          false,
          'test 03',
        );
      });

      it ('should support :::filePreview', () => {
        // Without any attributes
        testPrintMarkdown(
          '::: filePreview [](https://example.com/files/sample.txt) \n:::',
          '<div class="file-preview-placeholder" data-chaise-file-preview="true" data-file-url="https://example.com/files/sample.txt"></div>',
          false,
          'without any attributes'
        );

        // With caption
        testPrintMarkdown(
          '::: filePreview [Sample Data](https://example.com/files/sample.txt) \n:::',
          '<div class="file-preview-placeholder" data-chaise-file-preview="true" data-file-url="https://example.com/files/sample.txt" data-download-btn-caption="Sample Data"></div>',
          false,
          'with caption',
        );

        // With filename attribute
        testPrintMarkdown(
          '::: filePreview [](https://example.com/files/data.csv){filename="my-data.csv"} \n:::',
          '<div class="file-preview-placeholder" data-chaise-file-preview="true" data-file-url="https://example.com/files/data.csv" data-filename="my-data.csv"></div>',
          false,
          'with filename attribute'
        );

        // With multiple attributes
        testPrintMarkdown(
          '::: filePreview [Data File](https://example.com/files/data.txt){filename="data.txt" class="custom-preview" preview-type="text"} \n:::',
          [
            '<div class="file-preview-placeholder custom-preview" data-chaise-file-preview="true" ',
            'data-file-url="https://example.com/files/data.txt" data-filename="data.txt" ',
            'data-preview-type="text" ',
            'data-download-btn-caption="Data File"></div>',
          ].join(''),
          false,
          'with multiple attributes',
        );

        // With hide-download-btn
        testPrintMarkdown(
          '::: filePreview [](https://example.com/files/sample.txt){hide-download-btn} \n:::',
          '<div class="file-preview-placeholder" data-chaise-file-preview="true" data-file-url="https://example.com/files/sample.txt" data-hide-download-btn="true"></div>',
          false,
          'with hide-download-btn'
        );

        // With download-btn-class
        testPrintMarkdown(
          '::: filePreview [](https://example.com/files/report.pdf){download-btn-class="chaise-btn-primary"} \n:::',
          '<div class="file-preview-placeholder" data-chaise-file-preview="true" data-file-url="https://example.com/files/report.pdf" data-download-btn-class="chaise-btn-primary"></div>',
          false,
          'with download-btn-class'
        );

        // With prefetch attributes
        testPrintMarkdown(
          '::: filePreview [](https://example.com/files/large.txt){prefetch-bytes="1024" prefetch-max-file-size="5000"} \n:::',
          [
            '<div class="file-preview-placeholder" data-chaise-file-preview="true" ',
            'data-file-url="https://example.com/files/large.txt" data-prefetch-bytes="1024" ',
            'data-prefetch-max-file-size="5000"></div>',
          ].join(''),
          false,
          'with prefetch attributes'
        );
      })
    });

    it('printGeneSeq() should format gene sequences correctly.', function () {
      var printGeneSeq = formatUtils.printGeneSeq;
      expect(printGeneSeq(null)).toBe('');
      expect(printGeneSeq('sample', { increment: 0 })).toBe('<code>sample</code>');
      var testCases = [
        {
          input: 'as',
          defaultFormat: '<code>as</code>',
          negativeIncrement: '<code>a s</code>',
          incrementOf5WithDashes: '<code>as</code>',
        },
        {
          input: 'GATCTCGATGACTGAGAGGTA',
          defaultFormat: '<code>GATCTCGATG ACTGAGAGGT A</code>',
          negativeIncrement: '<code>G A T C T C G A T G A C T G A G A G G T A</code>',
          incrementOf5WithDashes: '<code>GATCT-CGATG-ACTGA-GAGGT-A</code>',
        },
      ];

      for (var i = 0, len = testCases.length; i < len; i++) {
        var testCase = testCases[i];
        expect(printGeneSeq(testCase.input)).toBe(testCase.defaultFormat);
        expect(printGeneSeq(testCase.input, { increment: -34 })).toBe(testCase.negativeIncrement);
        expect(printGeneSeq(testCase.input, { separator: '-', increment: 5 })).toBe(testCase.incrementOf5WithDashes);
      }
    });

    it('module.renderMustacheTemplate() should function correctly for Null and Non-null values', function () {
      expect(module.renderMustacheTemplate('My name is {{name}}', { name: 'John' })).toBe('My name is John');
      expect(module.renderMustacheTemplate('My name is {{name}}', { name: null })).toBe(null);
      expect(module.renderMustacheTemplate('My name is {{name}}', {})).toBe(null);
      expect(module.renderMustacheTemplate('My name is {{#name}}{{name}}{{/name}}', {})).toBe('My name is ');
      expect(module.renderMustacheTemplate('My name is {{^name}}{{name}}{{/name}}', {})).toBe('My name is ');
      expect(module.renderMustacheTemplate('My name is {{^name}}John{{/name}}', {})).toBe('My name is John');
    });

    it('module.renderMustacheTemplate() should inject $moment obj', function () {
      var currDate = module._currDate;
      expect(currDate).toBeDefined();
      expect(
        module.renderMustacheTemplate('{{name}} was born on {{$moment.day}} {{$moment.date}}/{{$moment.month}}/{{$moment.year}}', { name: 'John' }),
      ).toBe('John was born on ' + currDate.day + ' ' + currDate.date + '/' + currDate.month + '/' + currDate.year);
      expect(module.renderMustacheTemplate('Todays date is {{$moment.dateString}}', {})).toBe('Todays date is ' + currDate.dateString);

      expect(
        module.renderMustacheTemplate(
          'Current time is {{$moment.hours}}:{{$moment.minutes}}:{{$moment.seconds}}:{{$moment.milliseconds}} with timestamp {{$moment.timestamp}}',
          {},
        ),
      ).toBe(
        'Current time is ' +
          currDate.hours +
          ':' +
          currDate.minutes +
          ':' +
          currDate.seconds +
          ':' +
          currDate.milliseconds +
          ' with timestamp ' +
          currDate.timestamp,
      );
      expect(module.renderMustacheTemplate('Current time is {{$moment.timeString}}', {})).toBe('Current time is ' + currDate.timeString);

      expect(module.renderMustacheTemplate('ISO string is {{$moment.ISOString}}', {})).toBe('ISO string is ' + currDate.ISOString);
      expect(module.renderMustacheTemplate('GMT string is {{$moment.GMTString}}', {})).toBe('GMT string is ' + currDate.GMTString);
      expect(module.renderMustacheTemplate('UTC string is {{$moment.UTCString}}', {})).toBe('UTC string is ' + currDate.UTCString);

      expect(module.renderMustacheTemplate('Local time string is {{$moment.localeTimeString}}', {})).toBe(
        'Local time string is ' + currDate.localeTimeString,
      );
    });

    it('module._valdiateMustacheTemplate() should accept templates that have $moment in them.', function () {
      expect(
        module._validateMustacheTemplate('{{name}} was born on {{$moment.day}} {{$moment.date}}/{{$moment.month}}/{{$moment.year}}', {
          name: 'John',
        }),
      ).toBe(true);
      expect(module._validateMustacheTemplate('Todays date is {{$moment.dateString}}', {})).toBe(true);

      expect(
        module._validateMustacheTemplate(
          'Current time is {{$moment.hours}}:{{$moment.minutes}}:{{$moment.seconds}}:{{$moment.milliseconds}} with timestamp {{$moment.timestamp}}',
          {},
        ),
      ).toBe(true);
      expect(module._validateMustacheTemplate('Current time is {{$moment.timeString}}', {})).toBe(true);

      expect(module._validateMustacheTemplate('ISO string is {{$moment.ISOString}}', {})).toBe(true);
      expect(module._validateMustacheTemplate('GMT string is {{$moment.GMTString}}', {})).toBe(true);
      expect(module._validateMustacheTemplate('UTC string is {{$moment.UTCString}}', {})).toBe(true);

      expect(module._validateMustacheTemplate('Local time string is {{$moment.localeTimeString}}', {})).toBe(true);
    });

    it('renderMustacheTemplate() should inject $dcctx obj', function () {
      expect(module.renderMustacheTemplate('cid: {{$dcctx.cid}}', {}, options.catalog)).toBe('cid: test');
    });

    it('module.renderMustacheTemplate() should inject $catalog obj', function () {
      expect(module.renderMustacheTemplate('catalog snapshot: {{$catalog.snapshot}}, catalog id: {{$catalog.id}}', {}, options.catalog)).toBe(
        'catalog snapshot: ' + process.env.DEFAULT_CATALOG + ', catalog id: ' + process.env.DEFAULT_CATALOG,
      );
    });

    it("module.renderMustacheTemplate() should NOT inject $catalog obj if 'catalog' is not passed to the function", function () {
      expect(module.renderMustacheTemplate('catalog snapshot:{{# $catalog.snapshot}} {{$catalog.snapshot}}{{/$catalog.snapshot}}', {})).toBe(
        'catalog snapshot:',
      );
    });

    it('module.renderMustacheTemplate() should inject $session obj', function () {
      expect(module.renderMustacheTemplate('{{$session.client.display_name}}', {})).not.toBeNull('display_name is null');
      expect(module.renderMustacheTemplate('{{$session.client.id}}', {})).not.toBeNull('id is null');
      expect(module.renderMustacheTemplate('{{$session.client.identities}}', {})).not.toBeNull('identities is null');
      expect(module.renderMustacheTemplate('{{$session.attributes}}', {})).not.toBeNull('attributes is null');

      expect(module.renderMustacheTemplate('{{$session.client.display_name}}', {})).toBe(options.session.client.display_name, 'display_name not set');
      expect(module.renderMustacheTemplate('{{{$session.client.id}}}', {})).toBe(options.session.client.id, 'id not set');
    });

    it('module.renderMustacheTemplate() should NOT inject $location obj', function () {
      // location isn't available in unit test environment
      expect(module.renderMustacheTemplate('{{$location.origin}}', {})).toBeNull();
    });

    var obj = {
      'str.witha.': '**somevalue ] which is ! special and [ contains special <bold> characters 12/26/2016 ( and **',
      m1: '[a markdown link](http://example.com/foo)',
      m2: '[a markdown link](http://example.com/foo/\\(a,b\\))',
      u2: 'http://example.com/foo/(a,b)',
      p: 'messy(){}[]<>/;,$=*punctuation',
      n: 'ǝɯɐu',
      ǝɯɐu: 'name',
    };

    var templateCases = [
      {
        template: '{{{m1}}}',
        after_mustache: '[a markdown link](http://example.com/foo)',
        after_render: '<p><a href="http://example.com/foo">a markdown link</a></p>',
      },
      {
        template: '{{{m2}}}',
        after_mustache: '[a markdown link](http://example.com/foo/\\(a,b\\))',
        after_render: '<p><a href="http://example.com/foo/(a,b)">a markdown link</a></p>',
      },
      {
        template: '[a markdown link]({{#escape}}{{{u2}}}{{/escape}})',
        after_mustache: '[a markdown link](http:\\/\\/example\\.com\\/foo\\/\\(a,b\\))',
        after_render: '<p><a href="http://example.com/foo/(a,b)">a markdown link</a></p>',
      },
      {
        template: '[a markdown link](http://example.com/foo/id={{#escape}}({{#encode}}{{{p}}}{{/encode}}){{/escape}})',
        after_mustache: '[a markdown link](http://example.com/foo/id=\\(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation\\))',
        after_render: '<p><a href="http://example.com/foo/id=(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation)">a markdown link</a></p>',
        note: 'here, the escape block protects the bare parens for us',
      },
      {
        template: '[a markdown link](http://example.com/foo/id=\\({{#encode}}{{{p}}}{{/encode}}\\))',
        after_mustache: '[a markdown link](http://example.com/foo/id=\\(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation\\))',
        after_render: '<p><a href="http://example.com/foo/id=(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation)">a markdown link</a></p>',
        note: 'here, I markdown-escape the bare parens myself for the same final output HTML',
      },
      {
        template: '[a markdown link](http:://example.com/foo/{{{ǝɯɐu}}}={{{n}}})',
        after_mustache: '[a markdown link](http:://example.com/foo/name=ǝɯɐu)',
        after_render: '<p><a href="http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u">a markdown link</a></p>',
        note: 'the URL in this HTML is not actually valid according to RFC 3986!',
      },
      {
        template: '[a markdown link](http:://example.com/foo/{{ǝɯɐu}}={{#encode}}{{{n}}}{{/encode}})',
        after_mustache: '[a markdown link](http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u)',
        after_render: '<p><a href="http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u">a markdown link</a></p>',
        note: 'the URL here has a properly percent-encoded UTF-8 string: %C7%9D%C9%AF%C9%90u == ǝɯɐu',
      },
      {
        template: '[a markdown link](http:://example.com/foo/{{#escape}}{{{ǝɯɐu}}}={{#encode}}{{{n}}}{{/encode}}{{/escape}})',
        after_mustache: '[a markdown link](http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u)',
        after_render: '<p><a href="http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u">a markdown link</a></p>',
        note1: 'the URL here has a properly percent-encoded UTF-8 string: %C7%9D%C9%AF%C9%90u == ǝɯɐu',
        note2: "the {{#escape}}...{{/escape}} is unnecessary here but doesn't hurt anything",
      },
      {
        template: '[{{str_witha_}}](https://example.org/key={{str_witha_}})',
        after_mustache:
          '[**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12&#x2F;26&#x2F;2016 ( and **](https://example.org/key=**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12&#x2F;26&#x2F;2016 ( and **)',
        after_render:
          '<p>[**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **](https://example.org/key=**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **)</p>',
        note: 'With no encoding and escaping. Should give malformed HTML',
      },
      {
        template: '[{{str_witha_}}](https://example.org/key={{#encode}}{{{str_witha_}}}{{/encode}})',
        after_mustache:
          '[**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12&#x2F;26&#x2F;2016 ( and **](https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A)',
        after_render:
          '<p>[**somevalue ] which is ! special and <a href="https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A"> contains special &lt;bold&gt; characters 12/26/2016 ( and **</a></p>',
        note: 'With encoding but no escaping. Should give malformed HTML with a valid link but invalid caption',
      },
      {
        template: '[{{#escape}}{{{str_witha_}}}{{/escape}}](https://example.org/key={{str_witha_}})',
        after_mustache:
          '[\\*\\*somevalue \\] which is \\! special and \\[ contains special &lt;bold&gt; characters 12\\/26\\/2016 \\( and \\*\\*](https://example.org/key=**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12&#x2F;26&#x2F;2016 ( and **)',
        after_render:
          '<p>[**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **](https://example.org/key=**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **)</p>',
        note: 'With escaping but no encoding. Should give malformed HTML',
      },
      {
        template: '[{{#escape}}{{{str_witha_}}}{{/escape}}](https://example.org/key={{#encode}}{{{str_witha_}}}{{/encode}})',
        after_mustache:
          '[\\*\\*somevalue \\] which is \\! special and \\[ contains special &lt;bold&gt; characters 12\\/26\\/2016 \\( and \\*\\*](https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A)',
        after_render:
          '<p><a href="https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A">**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **</a></p>',
        note: 'With encoding and escaping. Should give correct HTML with valid caption a link',
      },
    ];

    it('module.renderMustacheTemplate() and module.renderMarkdown() should function correctly for Markdown Escaping and Encoding', function () {
      templateCases.forEach(function (ex) {
        var template = module.renderMustacheTemplate(ex.template, obj);
        expect(template).toBe(ex.after_mustache);
        var html = module.renderMarkdown(template);
        expect(html).toBe(ex.after_render + '\n');
      });
    });

    describe('module.renderHandlebarsTemplate() should function correctly for', function () {
      it('Null and Non-null values', function () {
        expect(module.renderHandlebarsTemplate('My name is {{name}}', { name: 'Chloe' })).toBe('My name is Chloe');
        expect(module.renderHandlebarsTemplate('My name is {{name}}', { name: null })).toBe(null);
        expect(module.renderHandlebarsTemplate('My name is {{name}}', {})).toBe(null);
        expect(module.renderHandlebarsTemplate('My name is {{#if name}}{{name}}{{/if}}', {})).toBe('My name is ');
        expect(module.renderHandlebarsTemplate('My name is {{^if name}}{{name}}{{/if}}', {})).toBe('My name is ', 'For inverted if with variable');
        expect(module.renderHandlebarsTemplate('My name is {{^if name}}John{{/if}}', {})).toBe('My name is John', 'For inverted if with string');
        expect(module.renderHandlebarsTemplate('My name is {{#unless name}}Jona{{/unless}}', {})).toBe('My name is Jona', 'For unless');
      });

      it('escaping handlebars expression and raw helper', function () {
        expect(module.renderHandlebarsTemplate('\\{{name}}', { name: 'Chloe' })).toBe('{{name}}');
        expect(module.renderHandlebarsTemplate('\\{{{name}}}', { name: 'Chloe' })).toBe('{{{name}}}');
      });

      it('ifCond helper', function () {
        expect(
          module.renderHandlebarsTemplate(
            'Name {{#ifCond name "===" \'Chloe\'}}{{name}} is equal to Chloe{{else}}{{name}} is not equal to Chloe{{/ifCond}}',
            { name: 'Chloe' },
          ),
        ).toBe('Name Chloe is equal to Chloe');
        expect(
          module.renderHandlebarsTemplate(
            'Name {{#ifCond name "===" \'Chloe\'}}{{name}} is equal to Chloe{{else}}{{name}} is not equal to Chloe{{/ifCond}}',
            { name: 'John' },
          ),
        ).toBe('Name John is not equal to Chloe');
      });

      it('each helper', function () {
        expect(module.renderHandlebarsTemplate('{{#each values}}{{this}}\n{{/each}}', { values: [2, 3, 7, 9] })).toBe('2\n3\n7\n9\n');
      });

      it('formatDatetime helper', function () {
        expect(module.renderHandlebarsTemplate("{{formatDatetime '2018-07-26T12:34:56Z' 'YYYY'}}")).toBe('2018');
        expect(module.renderHandlebarsTemplate("{{formatDatetime '02-16-97' 'YYYY'}}")).toBe('1997');
        expect(module.renderHandlebarsTemplate("{{formatDatetime 'aaa' 'YYYY'}}")).toBe('');
        expect(module.renderHandlebarsTemplate("{{formatDatetime date 'YYYY'}}", { date: null })).toBe('');

        // backward compatibility
        expect(module.renderHandlebarsTemplate("{{formatDate '2018-07-26T12:34:56Z' 'YYYY'}}")).toBe('2018');
        expect(module.renderHandlebarsTemplate("{{formatDate '02-16-97' 'YYYY'}}")).toBe('1997');
        expect(module.renderHandlebarsTemplate("{{formatDate 'aaa' 'YYYY'}}")).toBe('');
        expect(module.renderHandlebarsTemplate("{{formatDate date 'YYYY'}}", { date: null })).toBe('');
      });

      it('formatDatetime helper with timezone', function () {
        const render = (template, obj) => module.renderHandlebarsTemplate(template, obj);
        const format = 'YYYY-MM-DD HH:mm z';
        const summer = '2025-07-26T19:20:30Z';

        expect(render(`{{formatDatetime '${summer}' '${format}' timezone='UTC'}}`)).toBe('2025-07-26 19:20 UTC', 'UTC');
        expect(render(`{{formatDatetime '${summer}' '${format}' timezone='America/Los_Angeles'}}`)).toBe('2025-07-26 12:20 PDT', 'LA summer');
        expect(render(`{{formatDatetime '${summer}' '${format}' timezone='Asia/Kathmandu'}}`)).toBe('2025-07-27 01:05 +0545', 'Kathmandu');
        expect(render(`{{formatDatetime '2025-01-15T12:00:00Z' '${format}' timezone='America/Los_Angeles'}}`)).toBe(
          '2025-01-15 04:00 PST',
          'LA winter',
        );
        // the hour repeated when daylight saving time ends
        expect(render(`{{formatDatetime '2025-11-02T08:30:00Z' '${format}' timezone='America/Los_Angeles'}}`)).toBe(
          '2025-11-02 01:30 PDT',
          'DST end, first',
        );
        expect(render(`{{formatDatetime '2025-11-02T09:30:00Z' '${format}' timezone='America/Los_Angeles'}}`)).toBe(
          '2025-11-02 01:30 PST',
          'DST end, second',
        );
        expect(render(`{{formatDatetime '${summer}' '${format}' timezone='utc'}}`)).toBe('2025-07-26 19:20 UTC', 'case-insensitive');
        expect(render(`{{formatDatetime '${summer}' '${format}' timezone='US/Pacific'}}`)).toBe('2025-07-26 12:20 PDT', 'alias');
        expect(render(`{{formatDate '${summer}' '${format}' timezone='Asia/Kathmandu'}}`)).toBe('2025-07-27 01:05 +0545', 'formatDate');

        // a value without a timezone is read in the viewer's timezone first
        const naive = '2025-01-15T12:00:00';
        expect(render(`{{formatDatetime '${naive}' '${format}' timezone='Asia/Kathmandu'}}`)).toBe(
          moment(naive).tz('Asia/Kathmandu').format(format),
          'no offset',
        );

        // null is treated as no timezone
        expect(render(`{{formatDatetime date 'YYYY-MM-DD HH:mm Z' timezone=tz}}`, { date: summer, tz: null })).toBe(
          moment(summer).format('YYYY-MM-DD HH:mm Z'),
          'null timezone',
        );

        expect(render(`{{formatDatetime '${summer}' '${format}' timezone='Bad/Zone'}}`)).toBe('', 'unknown timezone');
        expect(render(`{{formatDatetime '${summer}' '${format}' timezone=''}}`)).toBe('', 'empty timezone');
        expect(render(`{{formatDatetime '${summer}' '${format}' timezone=5}}`)).toBe('', 'non-string timezone');
        expect(render(`{{formatDatetime 'aaa' '${format}' timezone='UTC'}}`)).toBe('', 'invalid value');

        // the format is required
        expect(render(`{{formatDatetime '${summer}'}}`)).toBe('', 'no format');
        expect(render(`{{formatDatetime '${summer}' timezone='UTC'}}`)).toBe('', 'no format with timezone');
      });

      it('printf helper', function () {
        const render = (t, v) => module.renderHandlebarsTemplate(t, v);
        expect(render('{{printf 3.1415 "%.1f" }}', {})).toBe('3.1');
        expect(render('{{printf num "%4d" }}', { num: 43 })).toBe('  43');
      });

      it('humanizeByte helper', function () {
        // test overloading
        expect(module.renderHandlebarsTemplate('{{humanizeBytes data }}', { data: 12345678 })).toBe('12.3 MB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 12345678 }}')).toBe('12.3 MB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes "12345678" }}')).toBe('12.3 MB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 12345678 mode="invalid"}}')).toBe('12.3 MB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 12345678 tooltip=false}}')).toBe('12.3 MB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 12345678 tooltip="invalid"}}')).toBe('12.3 MB');
        // returned as a Handlebars.SafeString so the quotes survive (unescaped)
        // to markdown-it-attrs; markdown-it 14 no longer decodes &quot; for us.
        expect(module.renderHandlebarsTemplate('{{humanizeBytes "12345678" tooltip=true }}')).toBe(
          ':span:12.3 MB:/span:{data-chaise-tooltip="12,345,678 bytes (1 MB = 1,000,000 bytes)"}',
        );

        // SECURITY GUARD: the helper returns its output unescaped (SafeString), so
        // hostile input must be neutralized by humanizeBytes itself (parseFloat for
        // the value, Math.round for the tooltip). No raw HTML may ever appear in the
        // output. If someone lets user text leak through, these assertions fail.
        ['<script>alert(1)</script>', '12345678<img src=x onerror=alert(1)>'].forEach(function (evil) {
          var out = module.renderHandlebarsTemplate('{{humanizeBytes data tooltip=true}}', { data: evil });
          expect(out.indexOf('<')).toBe(-1, 'humanizeBytes leaked raw HTML for input: ' + evil);
        });

        // test si
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 999 mode="si"}}')).toBe('999 B');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 999 mode="si" tooltip=true}}')).toBe('999 B');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 999 mode="si" precision=1}}')).toBe('999 B');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 41235552 mode="si"}}')).toBe('41.2 MB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 41235552 mode="si" precision=1}}')).toBe('41.2 MB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 41235552 precision=6}}')).toBe('41.2355 MB');

        // test binary
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1023 mode="binary"}}')).toBe('1023 B');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1023 mode="binary" tooltip=true}}')).toBe('1023 B');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1023 mode="binary" precision=1}}')).toBe('1023 B');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 41235532 mode="binary"}}')).toBe('39.32 MiB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 41235532 mode="binary" precision=1}}')).toBe('39.32 MiB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 41235532 mode="binary" precision=6}}')).toBe('39.3252 MiB');

        // test raw
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 41235532 mode="raw"}}')).toBe('41,235,532');

        // test truncation (si)
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 9999999999999 }}')).toBe('9.99 TB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 9999999999999 tooltip=true}}')).toBe(
          ':span:9.99 TB:/span:{data-chaise-tooltip="9,999,999,999,999 bytes (1 TB = 1,000,000,000,000 bytes)"}',
        );
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 9999999999999 mpde="si"}}')).toBe('9.99 TB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 9999999999999 mode="si" precision=4}}')).toBe('9.999 TB');

        // test truncation (binary)
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1125899906842623 mode="binary"}}')).toBe('1023 TiB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1125899906842623 mode="binary" tooltip=true}}')).toBe(
          ':span:1023 TiB:/span:{data-chaise-tooltip="1,125,899,906,842,623 bytes (1 TiB = 1,099,511,627,776 bytes)"}',
        );
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1125899906842623 mode="binary" precision=6}}')).toBe('1023.99 TiB');

        // test 0
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 0 }}')).toBe('0');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 0 mode="binary"}}')).toBe('0');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 0 mode="si"}}')).toBe('0');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 0 mode="raw"}}')).toBe('0');

        // test very large numbers
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 123456712345671234656742232 }}')).toBe('123 YB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 123456712345671234656742232 tooltip=true }}')).toBe(
          ':span:123 YB:/span:{data-chaise-tooltip="1.2,345,671,234,567,124e+26 bytes (1 YB = 1e+24 bytes)"}',
        );
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1234567123456712346567422321 }}')).toBe('1.2,345,671,234,567,124e+27');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1234567123456712346567422321 tooltip=true }}')).toBe('1.2,345,671,234,567,124e+27');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1197940039285380274899124224 mode="binary" }}')).toBe('990.9 YiB');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1197940039285380274899124224 mode="binary" tooltip=true }}')).toBe(
          ':span:990.9 YiB:/span:{data-chaise-tooltip="1.1,979,400,392,853,803e+27 bytes (1 YiB = 1.2,089,258,196,146,292e+24 bytes)"}',
        );
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1237940039285380274899124223 mode="binary" }}')).toBe('1.2,379,400,392,853,803e+27');
        expect(module.renderHandlebarsTemplate('{{humanizeBytes 1237940039285380274899124223 mode="binary" tooltip=true }}')).toBe(
          '1.2,379,400,392,853,803e+27',
        );
      });

      it('datetimeDuration helper', function () {
        // 35 days between start and end (Jan 1 -> Feb 5, 2025), the spec worked example.
        var ctx = { start: '2025-01-01T00:00:00Z', end: '2025-02-05T00:00:00Z' };

        // ---- defaults / unit options ----
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end}}', ctx)).toBe('+1.1 months', 'default unit=auto fraction=1');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end fraction=0}}', ctx)).toBe('+1 months', 'fraction=0 drops the decimal');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="day"}}', ctx)).toBe('+35.0 days', 'unit=day');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="hour"}}', ctx)).toBe('+840.0 hours', 'unit=hour');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="month" fraction=4}}', ctx)).toBe('+1.1499 months', 'unit=month fraction=4');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="year" fraction=3}}', ctx)).toBe('+0.096 years', 'unit=year fraction=3');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="multi"}}', ctx)).toBe('+1M 4D 13h 30m', 'unit=multi (fixed-math lopover)');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="calendar"}}', ctx)).toBe('+1M 4D', 'unit=calendar (clean breakdown)');
        // unknown unit falls back to auto
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="bogus"}}', ctx)).toBe('+1.1 months', 'unknown unit falls back to auto');

        // ---- direction options ----
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="sign"}}', ctx)).toBe('+1.1 months', 'direction=sign');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="before/after"}}', ctx)).toBe('1.1 months after', 'direction=before/after, positive');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="earlier/later"}}', ctx)).toBe('1.1 months later', 'direction=earlier/later, positive');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="unsigned"}}', ctx)).toBe('1.1 months', 'direction=unsigned');
        // unknown direction falls back to sign
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="bogus"}}', ctx)).toBe('+1.1 months', 'unknown direction falls back to sign');

        // ---- negative diff (swap args) ----
        var rev = { start: ctx.end, end: ctx.start };
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end}}', rev)).toBe('-1.1 months', 'negative diff with sign');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="before/after"}}', rev)).toBe('1.1 months before', 'negative diff with before/after');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="earlier/later"}}', rev)).toBe('1.1 months earlier', 'negative diff with earlier/later');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="unsigned"}}', rev)).toBe('1.1 months', 'negative diff with unsigned');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="multi"}}', rev)).toBe('-1M 4D 13h 30m', 'negative diff with multi');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="calendar"}}', rev)).toBe('-1M 4D', 'negative diff with calendar');

        // ---- zero diff ----
        var zero = { start: ctx.start, end: ctx.start };
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end}}', zero)).toBe('0 seconds', 'zero diff = "0 seconds"');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="sign"}}', zero)).toBe('0 seconds', 'zero diff ignores sign');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end direction="before/after"}}', zero)).toBe('0 seconds', 'zero diff ignores before/after');

        // ---- invalid input ----
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end}}', { start: null, end: ctx.end })).toBe('', 'null start');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end}}', { start: ctx.start, end: null })).toBe('', 'null end');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end}}', { start: 'not-a-date', end: ctx.end })).toBe('', 'invalid start');

        // SECURITY GUARD: the helper returns its output unescaped (SafeString), so
        // hostile input must be neutralized by datetimeDuration itself (moment
        // rejects non-dates -> ""). No raw HTML may ever appear in the output.
        ['<script>alert(1)</script>', '2025-01-01<img src=x onerror=alert(1)>'].forEach(function (evil) {
          var out = module.renderHandlebarsTemplate('{{datetimeDuration start end tooltip=true}}', { start: evil, end: ctx.end });
          expect(out.indexOf('<')).toBe(-1, 'datetimeDuration leaked raw HTML for input: ' + evil);
        });

        // ---- rounding-near-boundary: 0.999 years -> "+12.0 months" (no promotion, simple rule) ----
        var nearYear = { start: '2025-01-01T00:00:00Z', end: '2025-12-31T00:00:00Z' };  // 364 days
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end}}', nearYear)).toBe('+12.0 months', 'auto picks month, rounds to 12.0');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="year" fraction=1}}', nearYear)).toBe('+1.0 years', 'unit=year fraction=1 rounds to 1.0');

        // ---- multi-mode lopover examples from the spec ----
        // 1 calendar month with 30 days (Apr 1 -> May 1) under fixed-math multi
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="multi"}}',
          { start: '2025-04-01T00:00:00Z', end: '2025-05-01T00:00:00Z' })).toBe('+30D', '30 days = "30D" in multi, not "1M"');
        // 1 calendar month with 31 days (Jan 1 -> Feb 1) in multi
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="multi"}}',
          { start: '2025-01-01T00:00:00Z', end: '2025-02-01T00:00:00Z' })).toBe('+1M 13h 30m', '31 days has lopover in multi');
        // 1 common year in multi
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="multi"}}',
          { start: '2025-01-01T00:00:00Z', end: '2026-01-01T00:00:00Z' })).toBe('+11M 30D 4h 30m', '1 common year has lopover');
        // 1 leap year in multi
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="multi"}}',
          { start: '2024-01-01T00:00:00Z', end: '2025-01-01T00:00:00Z' })).toBe('+1Y 18h', '1 leap year has 18h lopover');

        // ---- calendar-mode examples from the spec ----
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="calendar"}}',
          { start: '2025-04-01T00:00:00Z', end: '2025-05-01T00:00:00Z' })).toBe('+1M', '30-day month is "1M" in calendar');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="calendar"}}',
          { start: '2025-01-01T00:00:00Z', end: '2025-02-01T00:00:00Z' })).toBe('+1M', '31-day month is "1M" in calendar');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="calendar"}}',
          { start: '2025-01-01T00:00:00Z', end: '2026-01-01T00:00:00Z' })).toBe('+1Y', '1 common year is "1Y" in calendar');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="calendar"}}',
          { start: '2024-01-01T00:00:00Z', end: '2025-01-01T00:00:00Z' })).toBe('+1Y', '1 leap year is "1Y" in calendar');
        // Calendar month-end overflow quirk
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="calendar"}}',
          { start: '2025-01-31T00:00:00Z', end: '2025-02-28T00:00:00Z' })).toBe('+1M', 'Jan 31 -> Feb 28 = "1M" (month-end clamp)');
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="calendar"}}',
          { start: '2025-01-31T00:00:00Z', end: '2025-03-01T00:00:00Z' })).toBe('+1M 1D', 'Jan 31 -> Mar 1 = "1M 1D"');

        // ---- sub-second / small diffs ----
        // 500 ms diff -> auto picks ms
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end}}',
          { start: '2025-01-01T00:00:00.000Z', end: '2025-01-01T00:00:00.500Z' })).toBe('+500.0 milliseconds', 'sub-second diff falls through to ms');
        // 500 ms in multi
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="multi"}}',
          { start: '2025-01-01T00:00:00.000Z', end: '2025-01-01T00:00:00.500Z' })).toBe('+0.5s', 'multi for 500ms is "0.5s"');

        // ---- tooltip wrapping ----
        // When tooltip=true and unit is anything other than "calendar", wrap.
        // The helper returns a Handlebars.SafeString, so its output is NOT
        // HTML-escaped: the real quotes and the '&' in the &#10; line breaks
        // survive verbatim to the markdown stage (markdown-it-attrs needs the
        // real quotes; &#10; is used instead of a literal '\n' because markdown-it
        // splits a block at a literal newline inside {...}, breaking the attribute).
        // The rates list only includes the units that appear in the multi form,
        // wrapped two per line.
        var tooltipBody =
          '1M 4D 13h 30m&#10;&#10;' +
          'M = 30.4375 days, D = 24 hours&#10;' +
          'h = 60 minutes, m = 60 seconds';
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="month" tooltip=true}}', ctx)).toBe(
          ':span:+1.1 months:/span:{data-chaise-tooltip="' + tooltipBody + '"}',
          'tooltip wraps and includes multi + only the used conversion rates',
        );
        // tooltip=true on unit="multi" → now also wrapped (same body as above for
        // this input since visible is also the multi form modulo the sign).
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="multi" tooltip=true}}', ctx)).toBe(
          ':span:+1M 4D 13h 30m:/span:{data-chaise-tooltip="' + tooltipBody + '"}',
          'tooltip wraps for unit=multi too',
        );
        // Rates are filtered to only the units present, even when the gaps are
        // non-contiguous: "1Y 3h" lists Y and h but skips M/D/m in between.
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="multi" tooltip=true}}',
          { start: '2025-01-01T00:00:00.000Z', end: '2026-01-01T09:00:00.000Z' })).toBe(
          ':span:+1Y 3h:/span:{data-chaise-tooltip="1Y 3h&#10;&#10;Y = 365.25 days, h = 60 minutes"}',
          'tooltip rates list only the units present, skipping gaps',
        );
        // A seconds-only diff has no conversion rates to list → tooltip body is
        // just the multi form, with no trailing newline separator.
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end tooltip=true}}',
          { start: '2025-01-01T00:00:00.000Z', end: '2025-01-01T00:00:30.000Z' })).toBe(
          ':span:+30.0 seconds:/span:{data-chaise-tooltip="30.00s"}',
          'tooltip with no listed rates omits the separator',
        );
        // tooltip=true on unit="calendar" → suppressed
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="calendar" tooltip=true}}', ctx)).toBe('+1M 4D', 'tooltip is suppressed in unit=calendar');
        // tooltip=false or unspecified → no wrapping
        expect(module.renderHandlebarsTemplate('{{datetimeDuration start end unit="month" tooltip=false}}', ctx)).toBe('+1.1 months', 'tooltip=false does not wrap');
      });

      it('stringLength helper', function () {
        expect(module.renderHandlebarsTemplate('{{stringLength "123" }}', {})).toBe('3', 'test 01');
        expect(module.renderHandlebarsTemplate('{{stringLength val }}', { val: '751231asd' })).toBe('9', 'test 02');

        const pattern = '[{{{val}}}](https://example.com){ {{#if (gt (stringLength val) 5)}}.lengthy-str{{else}}.short-str{{/if}} }';
        expect(module.renderHandlebarsTemplate(pattern, { val: '751231asd' })).toBe('[751231asd](https://example.com){ .lengthy-str }', 'test 03');
        expect(module.renderHandlebarsTemplate(pattern, { val: 'abc' })).toBe('[abc](https://example.com){ .short-str }', 'test 04');
      });

      it('isUserInAcl helper', function () {
        expect(module.renderHandlebarsTemplate('{{#if (isUserInAcl "*")}}in{{else}}out{{/if}}', {})).toBe('in', 'test 01');
        expect(module.renderHandlebarsTemplate('{{#if (isUserInAcl val)}}in{{else}}out{{/if}}', { val: 'invalid-id' })).toBe('out', 'test 02');
        expect(module.renderHandlebarsTemplate('{{#if (isUserInAcl val "*")}}in{{else}}out{{/if}}', { val: 'invalid-id' })).toBe('in', 'test 03');
        expect(module.renderHandlebarsTemplate('{{#if (isUserInAcl val )}}in{{else}}out{{/if}}', { val: ['invalid-id', "*"] })).toBe('in', 'test 04');

        if (!process.env.CI) {
          expect(module.renderHandlebarsTemplate('{{#if (isUserInAcl acl)}}in{{else}}out{{/if}}', { acl: ISRD_TESTERS_GROUP_ID })).toBe('in', 'test 05');
          expect(module.renderHandlebarsTemplate('{{#if (isUserInAcl acl)}}in{{else}}out{{/if}}', { acl: [ISRD_TESTERS_GROUP_ID, "another"] })).toBe('in', 'test 06');
          expect(module.renderHandlebarsTemplate(`{{#if (isUserInAcl "${ISRD_TESTERS_GROUP_ID}" )}}in{{else}}out{{/if}}`, {})).toBe('in', 'test 07');
          expect(module.renderHandlebarsTemplate(`{{#if (isUserInAcl "group-1" "${ISRD_TESTERS_GROUP_ID}" )}}in{{else}}out{{/if}}`, {})).toBe('in', 'test 08');
          expect(module.renderHandlebarsTemplate(`{{#if (isUserInAcl "group-1" "${ISRD_TESTERS_GROUP_ID}-2" )}}in{{else}}out{{/if}}`, {})).toBe('out', 'test 09');
        }
      });

      it ('datetimeToSnapshot helper', () => {
        const runTest = (pattern, value, expected, message) => {
          expect(module.renderHandlebarsTemplate(pattern, value)).toBe(expected, message);
        }
        const runTestPartial = (datetime, message) => {
          let valIso = moment(datetime).toISOString();
          const snap = module.renderHandlebarsTemplate("{{datetimeToSnapshot val}}", { val: datetime });
          const snapIso = module.renderHandlebarsTemplate("{{datetimeToSnapshot val}}", { val: valIso });
          expect(snap).toBe(snapIso, message);
        }

        runTest("{{datetimeToSnapshot '2025-07-26T19:20:30Z'}}", {}, '33N-PFKM-4DR0', 'test 01');
        runTest("{{datetimeToSnapshot '2025-07-26T19:20:30+03:00'}}", {}, '33N-NVFW-RQR0', 'test 02');
        runTest("{{datetimeToSnapshot val}}", { val: '1980-07-26T19:20:30Z' }, 'JY-KGBW-6DR0', 'test 03');
        runTest("{{datetimeToSnapshot val}}", { val: '2016-04-16T09:08:54.4143+00:00' }, '2K1-5KT1-HKB0', 'test 04');

        runTest("{{datetimeToSnapshot '2025-01-01T00:00:00.000+00:00'}}", {}, '32N-6DT1-HG00', 'test 05');
        runTest("{{datetimeToSnapshot '2025-01-01T00:00:00.002+00:00'}}", {}, '32N-6DT1-HKX0', 'test 06');
        runTest("{{datetimeToSnapshot '2025-01-01T00:00:00.999+00:00'}}", {}, '32N-6DT3-EF5G', 'test 07');
        runTest("{{datetimeToSnapshot '2025-01-01T00:00:00.000+01:00'}}", {}, '32N-673F-2Y00', 'test 08');
        runTest("{{datetimeToSnapshot '2025-01-01T00:00:00.000-07:00'}}", {}, '32N-7WR2-QE00', 'test 09');
        runTest("{{datetimeToSnapshot '2025-01-01T00:00:00.000-09:30'}}", {}, '32N-8DGG-VV00', 'test 10');

        // since we're not setting timezone for these, the client timezone will be used
        // so we cannot hardcode the expected snapshot value
        runTestPartial('2025-08-02', 'test 11');
        runTestPartial('1995-12-17 12:30', 'test 12');
        runTestPartial('2000/02/29 00:00', 'test 13');

        runTest("{{datetimeToSnapshot 'invalid'}}", {}, '', 'test 14');
      });

      it('snapshotToDatetime helper', () => {
        const runTest = (pattern, value, expected, message) => {
          expect(module.renderHandlebarsTemplate(pattern, value)).toBe(expected, message);
        }

        runTest("{{snapshotToDatetime '33N-PFKM-4DR0'}}", {}, '2025-07-26T19:20:30.000000+00:00', 'test 01');
        runTest("{{snapshotToDatetime '33N-NVFW-RQR0'}}", {}, '2025-07-26T16:20:30.000000+00:00', 'test 02');
        runTest("{{snapshotToDatetime snap}}", { snap: 'JY-KGBW-6DR0' }, '1980-07-26T19:20:30.000000+00:00', 'test 03');
        runTest("{{snapshotToDatetime snap}}", { snap: '2K1-5KT1-HKX0' }, '2016-04-16T09:08:54.414288+00:00', 'test 04');

        runTest("{{snapshotToDatetime '32N-6DT1-HG00'}}", {}, '2025-01-01T00:00:00.000000+00:00', 'test 05');
        runTest("{{snapshotToDatetime '32N-6DT1-HKX0'}}", {}, '2025-01-01T00:00:00.002000+00:00', 'test 06');
        runTest("{{snapshotToDatetime '32N-6DT3-EF5G'}}", {}, '2025-01-01T00:00:00.999000+00:00', 'test 07');
        runTest("{{snapshotToDatetime '32N-673F-2Y00'}}", {}, '2024-12-31T23:00:00.000000+00:00', 'test 08');
        runTest("{{snapshotToDatetime '32N-7WR2-QE00'}}", {}, '2025-01-01T07:00:00.000000+00:00', 'test 09');
        runTest("{{snapshotToDatetime '32N-8DGG-VV00'}}", {}, '2025-01-01T09:30:00.000000+00:00', 'test 10');

        let expected = moment('2025-07-26T19:20:30.000000+00:00').format('YYYY-MM-DD HH:mm');
        runTest("{{snapshotToDatetime snap format}}", { snap: '33N-PFKM-4DR0', format: 'YYYY-MM-DD HH:mm' }, expected, 'test 11');

        expected = moment('2016-04-16 09:08:54.414288+00').format('MM/DD/YYYY');
        runTest("{{snapshotToDatetime snap format}}", { snap: '2K1-5KT1-HKX0', format: 'MM/DD/YYYY' }, expected, 'test 12');
      });

      it('snapshotToDatetime helper with timezone', () => {
        const render = (template) => module.renderHandlebarsTemplate(template);
        expect(render("{{snapshotToDatetime '33N-PFKM-4DR0' 'YYYY-MM-DD HH:mm z' timezone='America/Los_Angeles'}}")).toBe(
          '2025-07-26 12:20 PDT',
          'LA',
        );
        expect(render("{{snapshotToDatetime '33N-PFKM-4DR0' 'YYYY-MM-DD HH:mm z' timezone='Asia/Kathmandu'}}")).toBe(
          '2025-07-27 01:05 +0545',
          'Kathmandu',
        );
        // without a format, the output stays the ISO value in UTC
        expect(render("{{snapshotToDatetime '33N-PFKM-4DR0' timezone='Asia/Kathmandu'}}")).toBe('2025-07-26T19:20:30.000000+00:00', 'no format');
        expect(render("{{snapshotToDatetime '33N-PFKM-4DR0' 'YYYY-MM-DD' timezone='Bad/Zone'}}")).toBe('', 'invalid timezone');
        expect(render("{{snapshotToDatetime '33N-PFKM-4DR0' timezone='Bad/Zone'}}")).toBe('', 'invalid timezone without a format');
      });

      it('encodeFacet helper', function () {
        const facet = { and: [{ source: 'id', choices: ['1'] }] };
        const facetStr = JSON.stringify(facet);
        const blob = 'N4IghgdgJiBcDaoDOB7ArgJwMYFM4gEsYAaELACxQNyTnhAEYQBdAXzaA';

        expect(module.renderHandlebarsTemplate(`{{#encodeFacet}}${facetStr}{{/encodeFacet}}`)).toBe(blob);
        expect(module.renderHandlebarsTemplate('{{#encodeFacet facet}}{{/encodeFacet}}', { facet })).toBe(blob);
        expect(module.renderHandlebarsTemplate('{{encodeFacet facet}}', { facet })).toBe(blob);
        expect(module.renderHandlebarsTemplate('{{#encodeFacet facetStr}}{{/encodeFacet}}', { facetStr })).toBe(blob);
        expect(module.renderHandlebarsTemplate('{{encodeFacet facetStr}}', { facetStr })).toBe(blob);
      });

      it('add helper', function () {
        expect(module.renderHandlebarsTemplate('{{add a b}}', { a: 1, b: 2 })).toBe('3');
        expect(module.renderHandlebarsTemplate('{{add a b}}', { a: '4', b: '2' })).toBe('6');
        expect(module.renderHandlebarsTemplate('{{add a b}}', { a: 1, b: '2' })).toBe('3');
      });

      it('subtract helper', function () {
        expect(module.renderHandlebarsTemplate('{{subtract a b}}', { a: 2, b: 1 })).toBe('1');
        expect(module.renderHandlebarsTemplate('{{subtract a b}}', { a: '4', b: '2' })).toBe('2');
        expect(module.renderHandlebarsTemplate('{{subtract a b}}', { a: 2, b: '1' })).toBe('1');
      });

      it('memberOf helper', function () {
        const render = (t, v) => module.renderHandlebarsTemplate(t, v);
        // variadic primitives
        expect(render('{{#if (memberOf type "a" "b" "c")}}match{{/if}}', { type: 'a' })).toBe('match');
        expect(render('{{#if (memberOf type "a" "b" "c")}}match{{else}}none{{/if}}', { type: 'z' })).toBe('none');
        // single array arg, flattened one level
        expect(render('{{#if (memberOf type allowed)}}match{{else}}none{{/if}}', { type: 'a', allowed: ['a', 'b'] })).toBe('match');
        expect(render('{{#if (memberOf type allowed)}}match{{else}}none{{/if}}', { type: 'z', allowed: ['a', 'b'] })).toBe('none');
        // mixed: array + primitive
        expect(render('{{#if (memberOf type allowed "extra")}}match{{else}}none{{/if}}', { type: 'extra', allowed: ['a', 'b'] })).toBe('match');
        // composes with pluck
        expect(
          render('{{#if (memberOf "x" (pluck items "values.type"))}}match{{else}}none{{/if}}', {
            items: [{ values: { type: 'x' } }, { values: { type: 'y' } }, {}],
          }),
        ).toBe('match');
        // no candidates -> false
        expect(render('{{#if (memberOf type)}}match{{else}}none{{/if}}', { type: 'a' })).toBe('none');
      });

      it('hasMember helper', function () {
        const render = (t, v) => module.renderHandlebarsTemplate(t, v);
        expect(render('{{#if (hasMember tags "active")}}yes{{else}}no{{/if}}', { tags: ['active', 'public'] })).toBe('yes');
        expect(render('{{#if (hasMember tags "missing")}}yes{{else}}no{{/if}}', { tags: ['active', 'public'] })).toBe('no');
        expect(render('{{#if (hasMember values 2)}}yes{{else}}no{{/if}}', { values: [1, 2, 3] })).toBe('yes');
        // non-array input -> false (no throw)
        expect(render('{{#if (hasMember tags "x")}}yes{{else}}no{{/if}}', { tags: 'not-an-array' })).toBe('no');
        // missing variable -> false
        expect(render('{{#if (hasMember missing "x")}}yes{{else}}no{{/if}}', {})).toBe('no');
      });

      it('overlaps helper', function () {
        const render = (t, v) => module.renderHandlebarsTemplate(t, v);
        // variadic candidates
        expect(render('{{#if (overlaps tags "active" "draft")}}yes{{else}}no{{/if}}', { tags: ['active', 'public'] })).toBe('yes');
        expect(render('{{#if (overlaps tags "draft" "archived")}}yes{{else}}no{{/if}}', { tags: ['active', 'public'] })).toBe('no');
        // array candidate is flattened
        expect(render('{{#if (overlaps tags allowed)}}yes{{else}}no{{/if}}', { tags: ['active', 'public'], allowed: ['draft', 'public'] })).toBe('yes');
        expect(render('{{#if (overlaps tags allowed)}}yes{{else}}no{{/if}}', { tags: ['active', 'public'], allowed: ['draft', 'archived'] })).toBe('no');
        // mix array candidate with extra scalar
        expect(render('{{#if (overlaps tags allowed "active")}}yes{{else}}no{{/if}}', { tags: ['active'], allowed: ['draft'] })).toBe('yes');
        // numeric members
        expect(render('{{#if (overlaps values 4 2)}}yes{{else}}no{{/if}}', { values: [1, 2, 3] })).toBe('yes');
        // composes with pluck
        expect(
          render('{{#if (overlaps (pluck items "values.type") "b")}}yes{{else}}no{{/if}}', {
            items: [{ values: { type: 'a' } }, { values: { type: 'b' } }],
          }),
        ).toBe('yes');
        // no candidates -> false
        expect(render('{{#if (overlaps tags)}}yes{{else}}no{{/if}}', { tags: ['active'] })).toBe('no');
        // non-array input -> false (no throw)
        expect(render('{{#if (overlaps tags "x")}}yes{{else}}no{{/if}}', { tags: 'not-an-array' })).toBe('no');
        // missing variable -> false
        expect(render('{{#if (overlaps missing "x")}}yes{{else}}no{{/if}}', {})).toBe('no');
      });

      it('pluck helper', function () {
        const render = (t, v) => module.renderHandlebarsTemplate(t, v);
        // basic path
        expect(
          render('{{#each (pluck items "values.type")}}{{this}},{{/each}}', {
            items: [{ values: { type: 'a' } }, { values: { type: 'b' } }],
          }),
        ).toBe('a,b,');
        expect(
          render('{{#each (pluck items pluck_key)}}{{this}},{{/each}}', {
            items: [{ values: { type: 'a' } }, { values: { type: 'b' } }], pluck_key: 'values.type'
          }),
        ).toBe('a,b,');
        // null intermediate -> undefined (lodash _.map with string path does not throw errors)
        expect(
          render('{{#each (pluck items "values.fk.values.x")}}{{#if this}}{{this}}{{else}}-{{/if}},{{/each}}', {
            items: [{ values: { fk: null } }, { values: { fk: { values: { x: 'q' } } } }],
          }),
        ).toBe('-,q,');
        // non-array -> []
        expect(render('{{#each (pluck items "x")}}{{this}}{{/each}}', { items: 'not-array' })).toBe('');
        // empty path -> []
        expect(render('{{#each (pluck items "")}}{{this}}{{/each}}', { items: [{ x: 1 }] })).toBe('');
      });

      it('if eq (equals) helper', function () {
        expect(
          module.renderHandlebarsTemplate("Name {{#if (eq name 'Chloe')}}{{name}} is equal to Chloe{{else}}{{name}} is not equal to Chloe{{/if}}", {
            name: 'Chloe',
          }),
        ).toBe('Name Chloe is equal to Chloe');
        expect(
          module.renderHandlebarsTemplate("Name {{#if (eq name 'Chloe')}}{{name}} is equal to Chloe{{else}}{{name}} is not equal to Chloe{{/if}}", {
            name: 'John',
          }),
        ).toBe('Name John is not equal to Chloe');
      });

      it('if ne (not equals) helper', function () {
        expect(
          module.renderHandlebarsTemplate("Name {{#if (ne name 'Chloe')}}{{name}} is not equal to Chloe{{else}}{{name}} is equal to Chloe{{/if}}", {
            name: 'John',
          }),
        ).toBe('Name John is not equal to Chloe');
        expect(
          module.renderHandlebarsTemplate("Name {{#if (ne name 'Chloe')}}{{name}} is not equal to Chloe{{else}}{{name}} is equal to Chloe{{/if}}", {
            name: 'Chloe',
          }),
        ).toBe('Name Chloe is equal to Chloe');
      });

      it('if lt (less than) helper', function () {
        expect(
          module.renderHandlebarsTemplate("{{#if (lt value '10')}}{{value}} is less than 10{{else}}{{value}} is not less than 10{{/if}}", {
            value: 3,
          }),
        ).toBe('3 is less than 10');
        expect(
          module.renderHandlebarsTemplate("{{#if (lt value '10')}}{{value}} is less than 10{{else}}{{value}} is not less than 10{{/if}}", {
            value: 17,
          }),
        ).toBe('17 is not less than 10');
      });

      it('if gt (greater than) helper', function () {
        expect(
          module.renderHandlebarsTemplate("{{#if (gt value '10')}}{{value}} is greater than 10{{else}}{{value}} is not greater than 10{{/if}}", {
            value: 17,
          }),
        ).toBe('17 is greater than 10');
        expect(
          module.renderHandlebarsTemplate("{{#if (gt value '10')}}{{value}} is greater than 10{{else}}{{value}} is not greater than 10{{/if}}", {
            value: 3,
          }),
        ).toBe('3 is not greater than 10');
      });

      it('if lte (less than or equal to) helper', function () {
        expect(
          module.renderHandlebarsTemplate(
            "{{#if (lte value '10')}}{{value}} is less than or equal to 10{{else}}{{value}} is not less than or equal to 10{{/if}}",
            { value: 3 },
          ),
        ).toBe('3 is less than or equal to 10');
        expect(
          module.renderHandlebarsTemplate(
            "{{#if (lte value '10')}}{{value}} is less than or equal to 10{{else}}{{value}} is not less than or equal to 10{{/if}}",
            { value: 10 },
          ),
        ).toBe('10 is less than or equal to 10');
        expect(
          module.renderHandlebarsTemplate(
            "{{#if (lte value '10')}}{{value}} is less than or equal to 10{{else}}{{value}} is not less than or equal to 10{{/if}}",
            { value: 17 },
          ),
        ).toBe('17 is not less than or equal to 10');
      });

      it('if gte (greater than or equal to) helper', function () {
        expect(
          module.renderHandlebarsTemplate(
            "{{#if (gte value '10')}}{{value}} is greater than or equal to 10{{else}}{{value}} is not greater than or equal to 10{{/if}}",
            { value: 17 },
          ),
        ).toBe('17 is greater than or equal to 10');
        expect(
          module.renderHandlebarsTemplate(
            "{{#if (gte value '10')}}{{value}} is greater than or equal to 10{{else}}{{value}} is not greater than or equal to 10{{/if}}",
            { value: 10 },
          ),
        ).toBe('10 is greater than or equal to 10');
        expect(
          module.renderHandlebarsTemplate(
            "{{#if (gte value '10')}}{{value}} is greater than or equal to 10{{else}}{{value}} is not greater than or equal to 10{{/if}}",
            { value: 3 },
          ),
        ).toBe('3 is not greater than or equal to 10');
      });

      it('if and (conjunction) helper', function () {
        expect(
          module.renderHandlebarsTemplate('{{#if (and bool1 bool2)}}both booleans are true{{else}}one or more booleans are false{{/if}}', {
            bool1: true,
            bool2: true,
          }),
        ).toBe('both booleans are true');
        expect(
          module.renderHandlebarsTemplate('{{#if (and bool1 bool2)}}both booleans are true{{else}}one or more booleans are false{{/if}}', {
            bool1: true,
            bool2: false,
          }),
        ).toBe('one or more booleans are false');
        expect(
          module.renderHandlebarsTemplate('{{#if (and bool1 bool2 bool3)}}both booleans are true{{else}}one or more booleans are false{{/if}}', {
            bool1: true,
            bool2: false,
            bool3: true,
          }),
        ).toBe('one or more booleans are false', 'three arguments');
      });

      it('if or (disjunction) helper', function () {
        expect(
          module.renderHandlebarsTemplate('{{#if (or bool1 bool2)}}one or more booleans are true{{else}}both booleans are false{{/if}}', {
            bool1: false,
            bool2: true,
          }),
        ).toBe('one or more booleans are true');
        expect(
          module.renderHandlebarsTemplate('{{#if (or bool1 bool2)}}one or more booleans are true{{else}}both booleans are false{{/if}}', {
            bool1: false,
            bool2: false,
          }),
        ).toBe('both booleans are false');
        expect(
          module.renderHandlebarsTemplate('{{#if (or bool1 bool2 bool3)}}one or more booleans are true{{else}}both booleans are false{{/if}}', {
            bool1: false,
            bool2: false,
            bool3: true,
          }),
        ).toBe('one or more booleans are true', 'three arguments');
      });

      it('if not (negate) helper', function () {
        expect(module.renderHandlebarsTemplate('{{#if (not bool1)}}false{{else}}true{{/if}}', { bool1: false })).toBe('false', 'case 1');
        expect(module.renderHandlebarsTemplate('{{#if (not bool1)}}false{{else}}true{{/if}}', { bool1: true })).toBe('true', 'case 2');
      });

      it('if nested or (disjunction) / and (conjunction) / not (negate) helper', function () {
        var template = '{{#if (or (eq type "jpg") (eq type "png") )}}image{{else}}other{{/if}}';
        expect(module.renderHandlebarsTemplate(template, { type: 'jpg' })).toBe('image', 'missmatch for 01');
        expect(module.renderHandlebarsTemplate(template, { type: 'txt' })).toBe('other', 'missmatch for 02');

        template = '{{#if (or (and (gt v 1) (lt v 5) ) (and (gt v 10) (lt v 15) ) ) }}1-5 or 10-15{{else}}outside the range{{/if}}';
        expect(module.renderHandlebarsTemplate(template, { v: 4 })).toBe('1-5 or 10-15', 'missmatch for 03');
        expect(module.renderHandlebarsTemplate(template, { v: -1 })).toBe('outside the range', 'missmatch for 04');

        template = '{{#if (or cond1 (not cond2) cond3)}}ok{{else}}else{{/if}}';
        expect(module.renderHandlebarsTemplate(template, { cond1: false, cond2: false, cond3: false })).toBe('ok', 'missmatch for 05');
        expect(module.renderHandlebarsTemplate(template, { cond1: false, cond2: true, cond3: false })).toBe('else', 'missmatch for 06');
      });

      it('regexMatch helper', function () {
        var template = '{{#if (regexMatch type "jpg|png")}}image{{else}}other{{/if}}';
        expect(module.renderHandlebarsTemplate(template, { type: 'jpg' })).toBe('image', 'missmatch for 01');
        expect(module.renderHandlebarsTemplate(template, { type: 'txt' })).toBe('other', 'missmatch for 02');

        var template = '{{#if (regexMatch File_Name "film analysis" flags="i")}}matched{{else}}other{{/if}}';
        expect(module.renderHandlebarsTemplate(template, { File_Name: 'film analysis' })).toBe('matched', 'missmatch for 01');
        expect(module.renderHandlebarsTemplate(template, { File_Name: 'FILM Analysis' })).toBe('matched', 'missmatch for 02');
        expect(module.renderHandlebarsTemplate(template, { File_Name: 'FILM' })).toBe('other', 'missmatch for 03');
      });

      it('regexFindFirst helper', function () {
        var template = '{{#regexFindFirst testString "jpg|png"}}{{this}}{{/regexFindFirst}}';
        expect(module.renderHandlebarsTemplate(template, { testString: 'house.jpg' })).toBe('jpg', 'missmatch for 1st test');
        expect(module.renderHandlebarsTemplate(template, { testString: 'jumpng-fox.jpg' })).toBe('png', 'missmatch for 2nd test');
        expect(module.renderHandlebarsTemplate(template, { testString: 'jumping-fox.wav' })).toBe('', 'missmatch for 3rd test');

        var template2 = '{{#regexFindFirst testString "^\/(.+\/)*(.+)\.(.+)$"}}{{this}}{{/regexFindFirst}}';
        expect(module.renderHandlebarsTemplate(template2, { testString: '/var/www/html/index.html' })).toBe(
          '/var/www/html/index.html',
          'missmatch for 4th test',
        );

        var template3 = '{{#regexFindFirst testString "[^\/]+$"}}{{this}}{{/regexFindFirst}}';
        expect(module.renderHandlebarsTemplate(template3, { testString: '/var/www/html/index.html' })).toBe('index.html', 'missmatch for 5th test');

        var template4 = '{{#regexFindFirst testString "test" flags="i"}}{{this}}{{/regexFindFirst}}';
        expect(module.renderHandlebarsTemplate(template4, { testString: 'my very own TEST' })).toBe('TEST', 'missmatch for 6th test');
      });

      it('regexFindAll helper', function () {
        var template = '{{#each (regexFindAll testString "jpg|png")}}{{this}}\n{{/each}}';
        expect(module.renderHandlebarsTemplate(template, { testString: 'house-jpg.jpg' })).toBe('jpg\njpg\n', 'missmatch for 1st test');
        expect(module.renderHandlebarsTemplate(template, { testString: 'jumpng-fox.jpg' })).toBe('png\njpg\n', 'missmatch for 2nd test');
        expect(module.renderHandlebarsTemplate(template, { testString: 'jumping-fox.wav' })).toBe('', 'missmatch for 3rd test');

        var template2 = '{{#each (regexFindAll testString "^\/(.+\/)*(.+)\.(.+)$")}}{{this}}\n{{/each}}';
        expect(module.renderHandlebarsTemplate(template2, { testString: '/var/www/html/index.html' })).toBe(
          '/var/www/html/index.html\n',
          'missmatch for 4th test',
        );

        var template3 = '{{#each (regexFindAll testString "[^\/]+$")}}{{this}}\n{{/each}}';
        expect(module.renderHandlebarsTemplate(template3, { testString: '/var/www/html/index.html' })).toBe('index.html\n', 'missmatch for 5th test');

        var template4 = '{{#each (regexFindAll testString "jpg|png" flags="")}}{{this}}\n{{/each}}';
        expect(module.renderHandlebarsTemplate(template4, { testString: 'jumpng-fox.jpg' })).toBe('png\n', 'missmatch for 6th test');

        var template5 = '{{#each (regexFindAll testString "jpg|png" flags="ig")}}{{this}}\n{{/each}}';
        expect(module.renderHandlebarsTemplate(template5, { testString: 'jumPNG-fox.JPG' })).toBe('PNG\nJPG\n', 'missmatch for 6th test');
      });

      it('replace helper', function () {
        var underscoreToWhitespace = 'change_this_table_name';

        var template = '{{#replace "_" " "}}{{{string}}}{{/replace}}';

        expect(module.renderHandlebarsTemplate(template, { string: underscoreToWhitespace })).toEqual(
          'change this table name',
          'missmatch for 1st test',
        );

        expect(module.renderHandlebarsTemplate('{{#replace "foo" "" flags=""}}{{{string}}}{{/replace}}', { string: 'foo example foo' })).toEqual(
          ' example foo',
        );

        expect(module.renderHandlebarsTemplate('{{#replace "foo" "" flags="ig"}}{{{string}}}{{/replace}}', { string: 'foo example FoO' })).toEqual(
          ' example ',
        );
      });

      it('jsonStringify helper', function () {
        var json = {
          testString: 'test',
          testArray: ['string1', 'string2'],
          testBool: true,
          testInt: 4,
        };

        let template = '{{#jsonStringify}}{{{json}}}{{/jsonStringify}}';
        expect(module.renderHandlebarsTemplate(template, { json: json })).toBe(JSON.stringify(json), 'missmatch for 1st test');

        template = '{{#jsonStringify json}}{{/jsonStringify}}';
        expect(module.renderHandlebarsTemplate(template, { json: json })).toBe(JSON.stringify(json), 'missmatch for 2nd test');

        template = '{{#encodeFacet}}{{#jsonStringify}}{{{json}}}{{/jsonStringify}}{{/encodeFacet}}';
        expect(module.renderHandlebarsTemplate(template, { json: json })).toBe(
          options.ermRest.encodeFacetString(JSON.stringify(json)),
          'missmatch for 3rd test',
        );

        template = '{{#encodeFacet (jsonStringify json)}}{{/encodeFacet}}';
        expect(module.renderHandlebarsTemplate(template, { json: json })).toBe(
          options.ermRest.encodeFacetString(JSON.stringify(json)),
          'missmatch for 4th test',
        );

        template = '{{encodeFacet (jsonStringify json)}}';
        expect(module.renderHandlebarsTemplate(template, { json: json })).toBe(
          options.ermRest.encodeFacetString(JSON.stringify(json)),
          'missmatch for 5th test',
        );
      });

      it('toTitleCase helper', function () {
        var string = 'Hello world title case string';
        var template = '{{#toTitleCase}}{{{string}}}{{/toTitleCase}}';

        expect(module.renderHandlebarsTemplate(template, { string: string })).toBe('Hello World Title Case String', 'missmatch for 1st test');

        var string2 = 'HellO world miXed case titleCase string';
        var template2 = '{{#toTitleCase}}{{{string}}}{{/toTitleCase}}';

        expect(module.renderHandlebarsTemplate(template2, { string: string2 })).toBe(
          'HellO World MiXed Case TitleCase String',
          'missmatch for 2nd test',
        );
      });

      it('lookup helper', function () {
        var map = { id1: true, id2: 'alpha', id3: 123 };
        var template = '{{lookup map id}}';

        expect(module.renderHandlebarsTemplate('boolean: ' + template, { map: map, id: 'id1' })).toBe('boolean: true', 'missmatch for 1st test');
        expect(module.renderHandlebarsTemplate('string: ' + template, { map: map, id: 'id2' })).toBe('string: alpha', 'missmatch for 2nd test');
        expect(module.renderHandlebarsTemplate('integer: ' + template, { map: map, id: 'id3' })).toBe('integer: 123', 'missmatch for 3rd test');
        expect(module.renderHandlebarsTemplate('undefined: ' + template, { map: map, id: 'id4' })).toBe('undefined: ', 'missmatch for 4th test');
      });

      it('suppressed default helper log', function () {
        try {
          module.renderHandlebarsTemplate("{{log 'Hello World'}}", {});
        } catch (err) {
          expect(err.message).toBe('You specified knownHelpersOnly, but used the unknown helper log - 1:0');
        }
      });

      it('injecting $moment obj', function () {
        var currDate = module._currDate;
        expect(currDate).toBeDefined();
        expect(
          module.renderHandlebarsTemplate('{{name}} was born on {{$moment.day}} {{$moment.date}}/{{$moment.month}}/{{$moment.year}}', {
            name: 'John',
          }),
        ).toBe('John was born on ' + currDate.day + ' ' + currDate.date + '/' + currDate.month + '/' + currDate.year);
        expect(module.renderHandlebarsTemplate('Todays date is {{$moment.dateString}}', {})).toBe('Todays date is ' + currDate.dateString);

        expect(
          module.renderHandlebarsTemplate(
            'Current time is {{$moment.hours}}:{{$moment.minutes}}:{{$moment.seconds}}:{{$moment.milliseconds}} with timestamp {{$moment.timestamp}}',
            {},
          ),
        ).toBe(
          'Current time is ' +
            currDate.hours +
            ':' +
            currDate.minutes +
            ':' +
            currDate.seconds +
            ':' +
            currDate.milliseconds +
            ' with timestamp ' +
            currDate.timestamp,
        );
        expect(module.renderHandlebarsTemplate('Current time is {{$moment.timeString}}', {})).toBe('Current time is ' + currDate.timeString);

        expect(module.renderHandlebarsTemplate('ISO string is {{$moment.ISOString}}', {})).toBe('ISO string is ' + currDate.ISOString);
        expect(module.renderHandlebarsTemplate('GMT string is {{$moment.GMTString}}', {})).toBe('GMT string is ' + currDate.GMTString);
        expect(module.renderHandlebarsTemplate('UTC string is {{$moment.UTCString}}', {})).toBe('UTC string is ' + currDate.UTCString);

        expect(module.renderHandlebarsTemplate('Local time string is {{$moment.localeTimeString}}', {})).toBe(
          'Local time string is ' + currDate.localeTimeString,
        );
      });

      it('injecting $catalog obj', function () {
        expect(module.renderHandlebarsTemplate('catalog snapshot: {{$catalog.snapshot}}, catalog id: {{$catalog.id}}', {}, options.catalog)).toBe(
          'catalog snapshot: ' + process.env.DEFAULT_CATALOG + ', catalog id: ' + process.env.DEFAULT_CATALOG,
        );
      });

      it('NOT injecting $catalog obj', function () {
        expect(module.renderHandlebarsTemplate('catalog snapshot:{{#if $catalog.snapshot}} {{$catalog.snapshot}}{{/if}}', {})).toBe(
          'catalog snapshot:',
        );
      });

      it('injecting $session obj', function () {
        // test cases dependent on which user runs them
        expect(module.renderHandlebarsTemplate('{{$session.client.display_name}}', {})).not.toBeNull();
        expect(module.renderHandlebarsTemplate('{{$session.client.id}}', {})).not.toBeNull();
        expect(module.renderHandlebarsTemplate('{{$session.client.identities}}', {})).not.toBeNull();
        expect(module.renderHandlebarsTemplate('{{$session.attributes}}', {})).not.toBeNull();

        expect(module.renderHandlebarsTemplate('{{$session.client.display_name}}', {})).toBe(options.session.client.display_name);
        expect(module.renderHandlebarsTemplate('{{$session.client.id}}', {})).toBe(options.session.client.id);

        expect(
          module.renderHandlebarsTemplate('{{#each $session.attributes}}{{#if @first}}{{../$session.attributes.length}}{{/if}}{{/each}}', {}),
        ).not.toBeNull();
        expect(module.renderHandlebarsTemplate('{{#each $session.attributes}}{{#if @first}}{{this.type}}{{/if}}{{/each}}', {})).not.toBeNull();
        expect(
          module.renderHandlebarsTemplate(
            '{{#each $session.client.identities}}{{#if @first}}{{../$session.client.identities.length}}{{/if}}{{/each}}',
            {},
          ),
        ).not.toBeNull();
      });

      it('NOT injecting $location obj', function () {
        // location isn't available in unit test environment
        expect(module.renderHandlebarsTemplate('{{$location.origin}}', {})).toBeNull();
      });

      it('injecting $site_var obj', (done) => {
        options.ermRest.setClientConfig({
          'templating': {
            'site_var': {
              'groups': {
                'testers': ISRD_TESTERS_GROUP_ID,
                'group2': 'some-other-group',
              },
              'site_name': 'ISRD',
              'array': ['a', 'b', 'c'],
              'array-w-objects': [
                { 'name': 'name1' },
                { 'name': 'name2' },
              ],
              'multi-level': {
                'level1': {
                  'level2': {
                    'level3': 'deep-value',
                  },
                },
              },
            }
          }
        }).then(() => {
          expect(module.renderHandlebarsTemplate('{{$site_var.site_name}}', {})).toBe('ISRD', 'test 01');
          expect(module.renderHandlebarsTemplate('{{#each $site_var.array}}{{{this}}}{{/each}}', {})).toBe('abc', 'test 02');
          expect(module.renderHandlebarsTemplate('{{#each $site_var.array-w-objects}}{{{this.name}}}{{/each}}', {})).toBe('name1name2', 'test 03');
          expect(module.renderHandlebarsTemplate('{{{ $site_var.multi-level.level1.level2.level3 }}}', {})).toBe('deep-value', 'test 04');


          expect(module.renderHandlebarsTemplate('{{{$site_var.groups.testers}}}', {})).toBe(ISRD_TESTERS_GROUP_ID, 'test 05');
          if (!process.env.CI) {
            expect(module.renderHandlebarsTemplate('{{#if (isUserInAcl $site_var.groups.testers)}}in{{else}}out{{/if}}', {})).toBe('in', 'test 06');
            expect(module.renderHandlebarsTemplate('{{#if (isUserInAcl $site_var.groups.group2)}}in{{else}}out{{/if}}', {})).toBe('out', 'test 07');
          }

          // reset the client config
          return options.ermRest.setClientConfig({});
        }).then(() => {
          done();
        }).catch((err) => {
          done.fail(err);
        });

      });

      var handlebarTemplateCases = [
        {
          template: '{{{m1}}}',
          after_mustache: '[a markdown link](http://example.com/foo)',
          after_render: '<p><a href="http://example.com/foo">a markdown link</a></p>',
        },
        {
          template: '{{{m2}}}',
          after_mustache: '[a markdown link](http://example.com/foo/\\(a,b\\))',
          after_render: '<p><a href="http://example.com/foo/(a,b)">a markdown link</a></p>',
        },
        {
          template: '[a markdown link]({{#escape u2}}{{/escape}})',
          after_mustache: '[a markdown link](http:\\/\\/example\\.com\\/foo\\/\\(a,b\\))',
          after_render: '<p><a href="http://example.com/foo/(a,b)">a markdown link</a></p>',
        },
        {
          template: '[a markdown link]({{escape u2}})',
          after_mustache: '[a markdown link](http:\\/\\/example\\.com\\/foo\\/\\(a,b\\))',
          after_render: '<p><a href="http://example.com/foo/(a,b)">a markdown link</a></p>',
        },
        {
          template: "[a markdown link](http://example.com/foo/id={{#escape '(' (encode p) ')'}}{{/escape}})",
          after_mustache: '[a markdown link](http://example.com/foo/id=\\(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation\\))',
          after_render: '<p><a href="http://example.com/foo/id=(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation)">a markdown link</a></p>',
          note: 'here, the escape block protects the bare parens for us',
        },
        {
          template: "[a markdown link](http://example.com/foo/id={{escape '(' (encode p) ')'}})",
          after_mustache: '[a markdown link](http://example.com/foo/id=\\(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation\\))',
          after_render: '<p><a href="http://example.com/foo/id=(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation)">a markdown link</a></p>',
          note: 'here, the escape block protects the bare parens for us',
        },
        {
          template: '[a markdown link](http://example.com/foo/id=\\({{#encode p}}{{/encode}}\\))',
          after_mustache: '[a markdown link](http://example.com/foo/id=\\(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation\\))',
          after_render: '<p><a href="http://example.com/foo/id=(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation)">a markdown link</a></p>',
          note: 'here, I markdown-escape the bare parens myself for the same final output HTML',
        },
        {
          template: '[a markdown link](http://example.com/foo/id=\\({{encode p}}\\))',
          after_mustache: '[a markdown link](http://example.com/foo/id=\\(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation\\))',
          after_render: '<p><a href="http://example.com/foo/id=(messy%28%29%7B%7D%5B%5D%3C%3E%2F%3B%2C%24%3D%2Apunctuation)">a markdown link</a></p>',
          note: 'here, I markdown-escape the bare parens myself for the same final output HTML',
        },
        {
          template: '[a markdown link](http:://example.com/foo/{{{ǝɯɐu}}}={{{n}}})',
          after_mustache: '[a markdown link](http:://example.com/foo/name=ǝɯɐu)',
          after_render: '<p><a href="http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u">a markdown link</a></p>',
          note: 'the URL in this HTML is not actually valid according to RFC 3986!',
        },
        {
          template: '[a markdown link](http:://example.com/foo/{{ǝɯɐu}}={{#encode n}}{{/encode}})',
          after_mustache: '[a markdown link](http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u)',
          after_render: '<p><a href="http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u">a markdown link</a></p>',
          note: 'the URL here has a properly percent-encoded UTF-8 string: %C7%9D%C9%AF%C9%90u == ǝɯɐu',
        },
        {
          template: '[a markdown link](http:://example.com/foo/{{ǝɯɐu}}={{encode n}})',
          after_mustache: '[a markdown link](http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u)',
          after_render: '<p><a href="http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u">a markdown link</a></p>',
          note: 'the URL here has a properly percent-encoded UTF-8 string: %C7%9D%C9%AF%C9%90u == ǝɯɐu',
        },
        {
          template: "[a markdown link](http:://example.com/foo/{{#escape ǝɯɐu '=' (encode n)}}{{/escape}})",
          after_mustache: '[a markdown link](http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u)',
          after_render: '<p><a href="http:://example.com/foo/name=%C7%9D%C9%AF%C9%90u">a markdown link</a></p>',
          note1: 'the URL here has a properly percent-encoded UTF-8 string: %C7%9D%C9%AF%C9%90u == ǝɯɐu',
          note2: "the {{#escape}}...{{/escape}} is unnecessary here but doesn't hurt anything",
        },
        {
          template: '[{{str_witha_}}](https://example.org/key={{str_witha_}})',
          after_mustache:
            '[**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **](https://example.org/key=**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **)',
          after_render:
            '<p>[**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **](https://example.org/key=**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **)</p>',
          note: 'With no encoding and escaping. Should give malformed HTML',
        },
        {
          template: '[{{str_witha_}}](https://example.org/key={{#encode str_witha_}}{{/encode}})',
          after_mustache:
            '[**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **](https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A)',
          after_render:
            '<p>[**somevalue ] which is ! special and <a href="https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A"> contains special &lt;bold&gt; characters 12/26/2016 ( and **</a></p>',
          note: 'With encoding but no escaping. Should give malformed HTML with a valid link but invalid caption',
        },
        {
          template: '[{{str_witha_}}](https://example.org/key={{encode str_witha_}})',
          after_mustache:
            '[**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **](https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A)',
          after_render:
            '<p>[**somevalue ] which is ! special and <a href="https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A"> contains special &lt;bold&gt; characters 12/26/2016 ( and **</a></p>',
          note: 'With encoding but no escaping. Should give malformed HTML with a valid link but invalid caption',
        },
        {
          template: '[{{#escape str_witha_}}{{/escape}}](https://example.org/key={{str_witha_}})',
          after_mustache:
            '[\\*\\*somevalue \\] which is \\! special and \\[ contains special &lt;bold&gt; characters 12\\/26\\/2016 \\( and \\*\\*](https://example.org/key=**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **)',
          after_render:
            '<p>[**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **](https://example.org/key=**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **)</p>',
          note: 'With escaping but no encoding. Should give malformed HTML',
        },
        {
          template: '[{{#escape str_witha_}}{{/escape}}](https://example.org/key={{#encode str_witha_}}{{/encode}})',
          after_mustache:
            '[\\*\\*somevalue \\] which is \\! special and \\[ contains special &lt;bold&gt; characters 12\\/26\\/2016 \\( and \\*\\*](https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A)',
          after_render:
            '<p><a href="https://example.org/key=%2A%2Asomevalue%20%5D%20which%20is%20%21%20special%20and%20%5B%20contains%20special%20%3Cbold%3E%20characters%2012%2F26%2F2016%20%28%20and%20%2A%2A">**somevalue ] which is ! special and [ contains special &lt;bold&gt; characters 12/26/2016 ( and **</a></p>',
          note: 'With encoding and escaping. Should give correct HTML with valid caption a link',
        },
      ];

      it('Markdown Escaping and Encoding', function () {
        var printMarkdown = formatUtils.printMarkdown;

        handlebarTemplateCases.forEach(function (ex) {
          var template = module.renderHandlebarsTemplate(ex.template, obj);
          expect(template).toBe(ex.after_mustache, 'For template => ' + ex.template);
          var html = printMarkdown(template);
          expect(html).toBe(ex.after_render + '\n', 'For template => ' + ex.template);
        });
      });
    });

    describe('module.renderHandlebarsTemplate() should behave the same as module.renderHandlebarsTemplate() for', function () {
      it('injecting $catalog obj', function () {
        expect(module.renderHandlebarsTemplate('catalog snapshot: {{$catalog.snapshot}}, catalog id: {{$catalog.id}}', {}, options.catalog)).toBe(
          'catalog snapshot: ' + process.env.DEFAULT_CATALOG + ', catalog id: ' + process.env.DEFAULT_CATALOG,
        );
      });
    });
  });
}
