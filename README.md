# Derek Huang Portfolio Website

**Live site: https://derekyhuang.github.io/Portfolio_Website/**

A painted pond you explore with a frog. Each lily pad is a section: About me, My projects, My experience, Connect, and a game. Pick a pad, use the menu, or press the arrow keys, and the frog hops there. The round photo flips to a cartoon.

## The game: Out of the Box

The frog's lily pad glides until something stops it, and has to reach the firefly. Flowers change the frog's colour, a frog of the right colour breaks crates, and from puzzle 6 the way in is from outside the box. There are 12 puzzles, with undo, restart and hints, and no timer. Swipe, tap, or use the arrow keys. Progress is kept in the visitor's own browser, and nothing is sent anywhere.

## Change something

- **Words:** each section is a `<section data-stop="...">` in `index.html`. The game's words are in `js/game.js`, and each puzzle's hint is in `js/puzzles.js`.
- **A puzzle:** draw it in `PUZZLES` in `js/puzzles.js`. The check solves every puzzle, and fails if one can't be done or `best` is wrong.
- **Where the pads float:** `STOPS` at the top of `js/frog.js`.
- **A number:** add it to `NUMBERS` in `tests/check.mjs` with its source, or the check fails.

## Structure

| Path | What it is |
| --- | --- |
| `index.html` | All of the words |
| `js/engine.js` | Drawing tools: WebGL, paint filter, lettering, pause button |
| `js/nav.js` | Moving between the lily pads |
| `js/puzzles.js` | The puzzles, their rules, and the solver behind hints |
| `js/game.js` | Playing and drawing the game |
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

The check needs Node 18 or later. It checks links, files, images and wording, and solves all the puzzles. `--online` also opens the GitHub links.

## Credits

[Archivo](https://github.com/Omnibus-Type/Archivo) and [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next) are used under the SIL Open Font License 1.1. Their licences are in `assets/fonts/`.
