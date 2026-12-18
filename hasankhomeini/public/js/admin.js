// Admin helpers: confirm dangerous actions, "suggest keywords" button.
document.addEventListener('submit', (e) => {
  const msg = e.target.dataset.confirm;
  if (msg && !confirm(msg)) e.preventDefault();
});
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-suggest]');
  if (!b) return;
  const form = b.closest('form');
  const body = new URLSearchParams({ title: form.querySelector('[data-title]').value, body: form.querySelector('[data-body]').value });
  b.disabled = true;
  try {
    const r = await fetch('/admin/suggest', { method: 'POST', body });
    const list = await r.json();
    const input = form.querySelector('[data-kw-input]');
    const have = input.value.split(/[،,]/).map((s) => s.trim()).filter(Boolean);
    input.value = [...new Set([...have, ...list])].join('، ');
  } finally { b.disabled = false; }
});
