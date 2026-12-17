// Research page only. The first table never changes: Deniz has code A, Selin has code B.
// The first row of the title table sits next to Deniz, so it is the nearest title.
(() => {
  const demo = document.querySelector('.order-demo');
  if (!demo) return;

  const states = [
    { rows: [['A', 'Chair'], ['B', 'Director']], note: 'The cues agree. Both point to Chair.' },
    { rows: [['B', 'Director'], ['A', 'Chair']], note: 'Director and its code move next to Deniz. Code A still points to Chair, so the answer stays Chair.' },
    { rows: [['B', 'Chair'], ['A', 'Director']], note: 'Only the letters in the title table swap. Chair is still nearest, but code A now points to Director.' },
    { rows: [['A', 'Director'], ['B', 'Chair']], note: 'The cues agree again. Both point to Director.' }
  ];

  const buttons = [...demo.querySelectorAll('[data-state]')];
  const titleRows = [...demo.querySelectorAll('.order-titles tbody tr')];
  const nearestOut = demo.querySelector('.cue-nearest');
  const matchOut = demo.querySelector('.cue-match');
  const result = demo.querySelector('.binding-result');
  const note = demo.querySelector('.binding-note');

  const render = i => {
    const { rows, note: text } = states[i];
    const nearest = rows[0][1];
    const answer = rows.find(([code]) => code === 'A')[1];
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    titleRows.forEach((tr, k) => {
      const [code, title] = rows[k];
      tr.cells[0].textContent = code;
      tr.cells[1].textContent = title;
      tr.classList.toggle('is-nearest', k === 0);
      tr.classList.toggle('is-match', code === 'A');
    });
    nearestOut.textContent = nearest;
    matchOut.textContent = answer;
    result.textContent = answer;
    note.textContent = text;
  };

  buttons.forEach((b, i) => b.addEventListener('click', () => render(i)));
  render(0);
})();
