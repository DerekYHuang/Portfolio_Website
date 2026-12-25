# Derek Huang: portfolio

**Live site: https://derekyhuang.github.io/Portfolio_Website/**

A one-page portfolio about checking answers that look right. Thin type is the first answer and heavy type is the checked one.

## The rule: every number has a source

Any percentage, "x of y" count or correlation on the page must appear in the table in `tests/check.mjs`, next to a link to where it was measured. The check fails if one doesn't. It also recomputes each percentage from its counts. It does not open the sources, so whoever adds a row has to read them.

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | All of the content. It reads in full without JavaScript. |
| `css/site.css` | Type, colour and layout |
| `css/field.css`, `js/field.js` | The 500 plumb lines in the opening |
| `css/plumbline.css`, `js/puzzle.js` | The Plumbline section and its one-letter puzzle |
| `css/work.css` | The other projects and experience |
| `css/print.css` | The printed version |
| `js/site.js` | The copy-email button |
| `404.html` | The not-found page, with paths written for the project URL |
| `tests/check.mjs` | The check |

Plain HTML, CSS and JavaScript, with no libraries and no build step.

## Preview

```sh
python -m http.server 8000
```

Then open http://localhost:8000. Opening `index.html` directly also works, but the copy button may not.

## Check

```sh
node tests/check.mjs
```

It needs Node 18 or later and nothing else. Beyond the numbers, it verifies that local files and anchors exist with the right capitalisation, and that images have alt text and dimensions.

## Fonts

[Archivo](https://github.com/Omnibus-Type/Archivo) is used under the SIL Open Font License 1.1. The licence is in `assets/fonts/ARCHIVO-LICENSE.txt`.
