export function renderTable(el, columns, rows) {
  if (!el) return;
  const head = columns.map((c) => `<th>${c.label}</th>`).join('');
  const body = rows.map((r) => `<tr>${columns.map((c) => `<td>${c.render ? c.render(r[c.key], r) : (r[c.key] ?? '')}</td>`).join('')}</tr>`).join('');
  el.innerHTML = `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body || '<tr><td colspan="99">Sin datos</td></tr>'}</tbody></table></div>`;
}

export function toast(message, type = 'info') {
  const root = document.getElementById('toast-root');
  const div = document.createElement('div');
  div.className = `toast ${type === 'crit' ? 'crit' : ''}`;
  div.textContent = message;
  root.appendChild(div);
  setTimeout(() => div.remove(), 3800);
}

export function openModal(contentHtml, onSubmit) {
  const root = document.getElementById('modal-root');
  root.innerHTML = `<div class="modal-backdrop"><div class="modal">${contentHtml}</div></div>`;
  const close = () => (root.innerHTML = '');
  root.querySelector('[data-close]')?.addEventListener('click', close);
  root.querySelector('form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    onSubmit(new FormData(e.target), close);
  });
}

export function downloadText(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
