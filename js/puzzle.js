/* One wrong letter. The page ships solved; this makes it playable. */
(function () {
  var puzzle = document.getElementById('puzzle');
  var word = puzzle && puzzle.querySelector('[data-puzzle]');
  var status = puzzle && puzzle.querySelector('.puzzle-status');
  if (!word || !status) return;

  var caption = word.parentNode.querySelector('figcaption');
  var captionText = caption.textContent;
  var phrase = word.textContent.trim();                 // "Locally Funded"
  var SAY = {
    start: 'Two capitals. One of them is wrong. Press the one you don’t trust.',
    wrong: 'That one matches the data. Try the second word.',
    solved: status.textContent.trim(),
    reset: 'The mistake is back. Press the capital you don’t trust.'
  };
  var found = 'That’s it. ' + SAY.solved;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }
  function letter(ch, name) {
    var b = el('button', 'letter', ch);
    b.type = 'button';
    b.setAttribute('aria-label', name);
    return b;
  }
  function wordOf(button, rest) {
    var w = el('span', 'w');
    var r = el('span', '', rest);
    r.setAttribute('aria-hidden', 'true');              // the whole phrase is read from the hidden copy
    w.append(button, r);
    return w;
  }

  var L_NAME = 'Capital L in Locally', F_NAME = 'Capital F in Funded';
  var L = letter('L', L_NAME), F = letter('F', F_NAME);
  var spoken = el('span', 'visually-hidden', phrase);
  word.replaceChildren(spoken, wordOf(L, 'ocally'), ' ', wordOf(F, 'unded'));

  var panel = el('div', 'puzzle-panel');
  var say = el('div', 'puzzle-say');
  say.dataset.room = found;
  var toggle = el('button', 'btn puzzle-toggle', 'Show me');
  toggle.type = 'button';
  status.replaceWith(panel);
  say.append(status);
  panel.append(say, toggle);

  var solved = false, timer;

  // Every control stays in the page and changes in place, so focus never drops.
  function render(message, moving) {
    puzzle.classList.toggle('is-solved', solved);
    puzzle.classList.toggle('is-moving', !!moving);
    clearTimeout(timer);
    if (moving) timer = setTimeout(function () { puzzle.classList.remove('is-moving'); }, 480);
    F.classList.toggle('is-fixed', solved);
    F.textContent = solved ? 'f' : 'F';
    F.setAttribute('aria-label', solved ? 'Lowercase f in funded, corrected' : F_NAME);
    L.classList.remove('is-cleared');
    [L, F].forEach(function (b) {
      if (solved) b.setAttribute('aria-disabled', 'true');
      else b.removeAttribute('aria-disabled');
    });
    spoken.textContent = solved ? 'Locally funded' : phrase;
    caption.textContent = solved ? captionText + ', corrected' : captionText;
    toggle.textContent = solved ? 'Put the mistake back' : 'Show me';
    status.textContent = message;
  }

  L.addEventListener('click', function () {
    if (solved) return;
    status.textContent = SAY.wrong;
    L.classList.add('is-cleared');
  });
  F.addEventListener('click', function () {
    if (solved) return;
    solved = true;
    render(found, true);
  });
  toggle.addEventListener('click', function (e) {
    if (e.detail > 1) return;                           // a double-click must not undo itself
    solved = !solved;
    render(solved ? SAY.solved : SAY.reset, solved);
  });

  puzzle.classList.add('is-live');
  render(SAY.start);
  var prompt = document.querySelector('.plumb .puzzle-prompt');
  if (prompt) prompt.hidden = false;
})();

/* The results table is laid out with CSS grid, which can hide table semantics from
   some screen readers. State them. */
(function () {
  var roles = { table: 'table', thead: 'rowgroup', tbody: 'rowgroup', tr: 'row', td: 'cell',
    'th[scope=col]': 'columnheader', 'th[scope=row]': 'rowheader' };
  Object.keys(roles).forEach(function (sel) {
    document.querySelectorAll('.plumb-results ' + sel).forEach(function (n) { n.setAttribute('role', roles[sel]); });
  });
})();
