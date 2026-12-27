// jen v náhledu: formulář nemá server, takže nic neodesílá a řekne to
const kind = new URLSearchParams(location.search).get('foceni'), form = document.querySelector('.contact form');
if (kind) form.querySelector(`[value="${CSS.escape(kind)}"]`)?.click();
form.addEventListener('submit', e => {
  e.preventDefault();
  const p = form.querySelector('[role=status]') ?? form.querySelector('.btn').insertAdjacentElement('afterend', Object.assign(document.createElement('p'), { className: 'small' }));
  p.setAttribute('role', 'status'); p.textContent = 'Tohle je jen náhled webu, zpráva se neodeslala.';
});
