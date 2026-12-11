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

const motionPreference = matchMedia('(prefers-reduced-motion: no-preference)');
const sectionObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    if (motionPreference.matches) entry.target.classList.add('enter-view');
    sectionObserver.unobserve(entry.target);
  }
}, { threshold: .16 });

document.querySelectorAll('.section > .shell, .machine').forEach((section) => {
  sectionObserver.observe(section);
});

const hero = document.querySelector('.hero');
const heroMedia = hero.querySelector('.hero-media');
const heroPhoto = heroMedia.querySelector('.hero-photo');

if (!heroPhoto.complete) {
  heroMedia.classList.add('is-loading');
  const finishLoading = () => heroMedia.classList.remove('is-loading');
  heroPhoto.addEventListener('load', finishLoading, { once: true });
  heroPhoto.addEventListener('error', finishLoading, { once: true });
}

let lightFrame = 0;
let lightPosition;

hero.addEventListener('pointermove', (event) => {
  if (!motionPreference.matches || event.pointerType !== 'mouse') return;
  lightPosition = { x: event.clientX, y: event.clientY };
  if (lightFrame) return;
  lightFrame = requestAnimationFrame(() => {
    lightFrame = 0;
    const { left, top } = hero.getBoundingClientRect();
    hero.style.setProperty('--light-x', `${lightPosition.x - left}px`);
    hero.style.setProperty('--light-y', `${lightPosition.y - top}px`);
  });
});

hero.addEventListener('pointerleave', () => {
  cancelAnimationFrame(lightFrame);
  lightFrame = 0;
  hero.style.removeProperty('--light-x');
  hero.style.removeProperty('--light-y');
});

const reviews = document.querySelector('[data-review-carousel]');
const reviewList = reviews.querySelector('.review-list');
const reviewItems = Array.from(reviewList.children);
const reviewControls = reviews.querySelector('.review-controls');
const reviewPlay = reviews.querySelector('[data-review-play]');
const reviewPosition = reviews.querySelector('.review-position');
const reviewStatus = reviews.querySelector('[data-review-status]');
const wideReviews = matchMedia('(min-width: 64rem)');

let reviewPage = 0;
let reviewsPerPage = wideReviews.matches ? 3 : 2;
let reviewTimer;
let reviewVisible = false;
let reviewHovered = false;
let reviewPaused = !motionPreference.matches;

function firstReviewOnPage() {
  return Math.max(0, Math.min(reviewPage * reviewsPerPage, reviewItems.length - reviewsPerPage));
}

function showReviews(index, announce = false) {
  const pages = Math.ceil(reviewItems.length / reviewsPerPage);
  reviewPage = (index + pages) % pages;
  const first = firstReviewOnPage();
  const end = Math.min(first + reviewsPerPage, reviewItems.length);
  reviewItems.forEach((item, itemIndex) => {
    item.hidden = itemIndex < first || itemIndex >= end;
  });
  reviewPosition.textContent = `${first + 1}–${end} de ${reviewItems.length}`;
  if (announce) {
    reviewStatus.textContent = `Testimonios ${first + 1} a ${end} de ${reviewItems.length}.`;
  }
}

function scheduleReview() {
  clearTimeout(reviewTimer);
  if (reviewPaused || !reviewVisible || reviewHovered || document.hidden) return;
  reviewTimer = setTimeout(() => {
    showReviews(reviewPage + 1);
    scheduleReview();
  }, 7200);
}

function pauseReviews(paused) {
  reviewPaused = paused;
  reviewPlay.textContent = paused ? 'Reanudar rotación' : 'Pausar rotación';
  scheduleReview();
}

reviewList.dataset.ready = '';
reviewControls.hidden = false;
showReviews(0);
pauseReviews(reviewPaused);

reviewControls.addEventListener('click', (event) => {
  const step = event.target.closest('[data-review-step]');
  if (!step) return;
  showReviews(reviewPage + Number(step.dataset.reviewStep), true);
  scheduleReview();
});
reviewPlay.addEventListener('click', () => pauseReviews(!reviewPaused));
wideReviews.addEventListener('change', (event) => {
  const first = firstReviewOnPage();
  reviewsPerPage = event.matches ? 3 : 2;
  showReviews(Math.floor(first / reviewsPerPage));
  scheduleReview();
});

reviews.addEventListener('pointerenter', (event) => {
  if (event.pointerType !== 'mouse') return;
  reviewHovered = true;
  scheduleReview();
});
reviews.addEventListener('pointerleave', () => {
  reviewHovered = false;
  scheduleReview();
});
reviews.addEventListener('focusin', (event) => {
  if (event.target.matches(':focus-visible') && !reviews.contains(event.relatedTarget)) pauseReviews(true);
});
motionPreference.addEventListener('change', (event) => {
  if (!event.matches) pauseReviews(true);
});
document.addEventListener('visibilitychange', scheduleReview);

const reviewObserver = new IntersectionObserver(([entry]) => {
  reviewVisible = entry.isIntersecting;
  scheduleReview();
}, { threshold: .25 });
reviewObserver.observe(reviews);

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
