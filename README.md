# Derek Huang Portfolio Website

**Live site: https://derekyhuang.github.io/Portfolio_Website/**

A painted pond you explore with a frog. Each lily pad is a section: About me, My projects, My experience, Connect, and a game. Pick a pad, use the menu, or press the arrow keys, and the frog hops there. The round photo flips to a cartoon.

## The game

Hold to aim and let go to jump. A longer hold is a longer jump. Every pad is a point, the middle of a pad is worth more, and three splashes end the game. The best score is kept in the visitor's own browser, and nothing is sent anywhere.

## Change something

- **Words:** each section is a `<section data-stop="...">` in `index.html`. The game's words are in `js/game.js`.
- **Where the pads float:** `STOPS` at the top of `js/frog.js`.
- **A number:** add it to `NUMBERS` in `tests/check.mjs` with its source, or the check fails.

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | All of the words |
| `js/engine.js` | Drawing tools: WebGL, paint filter, lettering, pause button |
| `js/nav.js` | Moving between the lily pads |
| `js/game.js` | The game |
| `js/frog.js` | The pond, the frog and its movement |
| `css/pond.css` | Type, colours and layout |
| `css/plain.css` | The same words as an ordinary page, for printing and for browsers that can't draw the pond |
| `assets/img/` | Photo, cartoon, link preview, and stills of the pond shown while it loads |
| `404.html` | The not-found page, with paths written for the project URL |
| `tests/check.mjs` | The check, run on every push by GitHub Actions |

Plain HTML, CSS and JavaScript, with no libraries and no build step. Built with AI assistance.

## Preview and check

```sh
python -m http.server 8000
node tests/check.mjs --online
```

The check needs Node 18 or later. It checks links, files, images and wording. `--online` also opens the GitHub links.

## Credits

[Archivo](https://github.com/Omnibus-Type/Archivo) and [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) are used under the SIL Open Font License 1.1. Their licences are in `assets/fonts/`.
