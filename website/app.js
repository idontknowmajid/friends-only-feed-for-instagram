const button = document.getElementById('switch');
const frame = document.getElementById('feed');
button.addEventListener('click', () => {
  const on = button.getAttribute('aria-checked') !== 'true';
  button.setAttribute('aria-checked', String(on));
  document.getElementById('label').textContent = on ? 'Script is on' : 'Script is off';
  frame.src = on ? '/demo' : '/demo?off';
});
