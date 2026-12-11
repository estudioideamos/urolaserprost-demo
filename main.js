const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#nav');
const header = menuButton.closest('header');
const destinations = Array.from(navigation.querySelectorAll('a'), (link) => ({
  link,
  section: document.querySelector(link.hash),
}));

let currentLink = null;
let scrollFrame = 0;

function updateCurrentLink() {
  scrollFrame = 0;
  const readingLine = header.offsetHeight + 24;
  const active = destinations.find(({ section }) => {
    const { top, bottom } = section.getBoundingClientRect();
    return top <= readingLine && bottom > readingLine;
  });
  const nextLink = active?.link ?? null;
  if (currentLink === nextLink) return;
  currentLink?.removeAttribute('aria-current');
  nextLink?.setAttribute('aria-current', 'location');
  currentLink = nextLink;
}

function scheduleCurrentLink() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(updateCurrentLink);
}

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

document.addEventListener('click', (event) => {
  if (!header.contains(event.target)) closeMenu();
});

header.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) closeMenu();
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});

const compactMenu = matchMedia('(max-width: 48rem)');
compactMenu.addEventListener('change', closeMenu);
window.addEventListener('scroll', scheduleCurrentLink, { passive: true });
window.addEventListener('resize', scheduleCurrentLink);
window.addEventListener('load', scheduleCurrentLink);
scheduleCurrentLink();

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
