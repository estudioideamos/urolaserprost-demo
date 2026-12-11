const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#nav');

function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
}

menuButton.hidden = false;
menuButton.addEventListener('click', () => {
  const expanded = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!expanded));
});

navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMenu();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});

const form = document.querySelector('#contact-form');
const status = document.querySelector('#contact-status');

form.hidden = false;
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const fields = new FormData(form);
  const name = fields.get('nombre').trim();
  const message = fields.get('mensaje').trim();
  const requiredField = !name ? form.elements.nombre : form.elements.mensaje;

  if (!name || !message) {
    requiredField.setCustomValidity('Completá este campo.');
    requiredField.reportValidity();
    return;
  }

  const email = fields.get('email').trim();
  const phone = fields.get('telefono').trim();
  const text = [
    `Hola, soy ${name}. Quisiera consultar con Uro Laser Prost.`,
    message,
    email && `Email: ${email}`,
    phone && `Teléfono: ${phone}`,
  ].filter(Boolean).join('\n\n');
  const url = new URL('https://wa.me/5491158328989');
  url.searchParams.set('text', text);
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Abrir WhatsApp de nuevo';
  status.replaceChildren('Confirmá el envío en WhatsApp. ', link);
  link.click();
});

form.addEventListener('input', (event) => {
  event.target.setCustomValidity('');
  status.replaceChildren();
});
