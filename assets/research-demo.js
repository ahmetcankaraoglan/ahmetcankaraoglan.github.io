// Only two variables change on this form: row position and letter assignment.
(() => {
  const demo = document.querySelector('.order-demo');
  if (!demo) return;
  const states = [
    { rows: [['A', 'Chair'], ['B', 'Director']], note: 'Both rules point to Chair. A correct answer here leaves both explanations open.' },
    { rows: [['B', 'Director'], ['A', 'Chair']], note: 'Director is now closer to Deniz, but its letter is B. The title linked to A is still Chair.' },
    { rows: [['B', 'Chair'], ['A', 'Director']], note: 'The titles are back in their original positions. Only the letters are reversed. Chair is nearer, but A now belongs to Director.' },
    { rows: [['A', 'Director'], ['B', 'Chair']], note: 'Both rules pick Director. Just as in the original, the answer alone cannot distinguish them.' }
  ];
  const titles = [...demo.querySelectorAll('.order-titles tbody tr')];
  const choices = demo.querySelector('.variants');
  const buttons = [...choices.querySelectorAll('[data-state]')];
  function render(i) {
    const { rows, note } = states[i];
    const nearest = rows[0][1];
    const matched = rows.find(([letter]) => letter === 'A')[1];
    buttons.forEach((button, n) => button.setAttribute('aria-pressed', String(i === n)));
    titles.forEach((row, n) => {
      const [letter, title] = rows[n];
      row.cells[0].querySelector('span').textContent = letter;
      row.cells[1].textContent = title;
      row.classList.toggle('is-match', letter === 'A');
    });
    demo.dataset.agree = String(nearest === matched);
    demo.querySelector('.cue-nearest').textContent = nearest;
    demo.querySelector('.cue-match').textContent = matched;
    demo.querySelector('.answer').textContent = matched;
    demo.querySelector('.explanation').textContent = note;
  }
  buttons.forEach((button, i) => button.addEventListener('click', () => render(i)));
  render(0);
  choices.hidden = false;
})();
