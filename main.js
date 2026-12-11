const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#nav');
const header = menuButton.closest('header');
const hero = document.querySelector('.hero');
const motionPreference = matchMedia('(prefers-reduced-motion: no-preference)');
const destinations = Array.from(navigation.querySelectorAll('a'), (link) => ({
  link,
  section: document.querySelector(link.hash),
}));

let currentLink = null;
let scrollFrame = 0;
let currentProgress;
let currentZoom;

function updateCurrentLink() {
  scrollFrame = 0;
  const scrollTop = Math.max(0, window.scrollY);
  const scrollLength = document.scrollingElement.scrollHeight - window.innerHeight;
  const progress = scrollLength > 0 ? Math.min(1, scrollTop / scrollLength) : 0;
  const zoomProgress = motionPreference.matches ? Math.min(1, scrollTop / Math.min(420, hero.offsetHeight * .75)) : 0;
  const readingLine = header.offsetHeight + 24;
  const active = destinations.find(({ section }) => {
    const { top, bottom } = section.getBoundingClientRect();
    return top <= readingLine && bottom > readingLine;
  });
  const nextProgress = progress.toFixed(4);
  const nextZoom = (1 + zoomProgress * .055).toFixed(4);
  if (nextProgress !== currentProgress) {
    header.style.setProperty('--reading-progress', nextProgress);
    currentProgress = nextProgress;
  }
  if (nextZoom !== currentZoom) {
    hero.style.setProperty('--hero-zoom', nextZoom);
    currentZoom = nextZoom;
  }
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
  if (menuButton.getAttribute('aria-expanded') === 'true') {
    menuButton.setAttribute('aria-expanded', 'false');
  }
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
motionPreference.addEventListener('change', scheduleCurrentLink);
new ResizeObserver(scheduleCurrentLink).observe(document.body);
scheduleCurrentLink();

const sectionObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    if (motionPreference.matches) entry.target.classList.add('enter-view');
    sectionObserver.unobserve(entry.target);
  }
}, { threshold: .16 });

document.querySelectorAll('.section > .shell').forEach((section) => {
  sectionObserver.observe(section);
});

const machine = document.querySelector('.machine');
const machinePhoto = machine.querySelector('img');
if (machinePhoto.complete && machinePhoto.naturalWidth) {
  sectionObserver.observe(machine);
} else {
  machinePhoto.addEventListener('load', () => sectionObserver.observe(machine), { once: true });
}

const heroMedia = hero.querySelector('.hero-media');
const heroPhoto = heroMedia.querySelector('.hero-photo');

if (!heroPhoto.complete) {
  heroMedia.classList.add('is-loading');
  const finishLoading = () => heroMedia.classList.remove('is-loading');
  heroPhoto.addEventListener('load', finishLoading, { once: true });
  heroPhoto.addEventListener('error', finishLoading, { once: true });
}

function setLightPosition(element, { clientX, clientY }) {
  const { left, top } = element.getBoundingClientRect();
  element.style.setProperty('--light-x', `${clientX - left}px`);
  element.style.setProperty('--light-y', `${clientY - top}px`);
}

function trackPointerLight(element) {
  let frame = 0;
  let position;
  element.addEventListener('pointermove', (event) => {
    if (!motionPreference.matches || event.pointerType !== 'mouse') return;
    position = event;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      setLightPosition(element, position);
    });
  });
  element.addEventListener('pointerleave', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    element.style.removeProperty('--light-x');
    element.style.removeProperty('--light-y');
  });
}

trackPointerLight(hero);
const indicationGrid = document.querySelector('.indication-grid');
indicationGrid.querySelectorAll('article').forEach(trackPointerLight);
let highlightedCard;
let highlightTimer;
indicationGrid.addEventListener('pointerup', (event) => {
  const card = event.target.closest('article');
  if (!card || event.pointerType !== 'touch') return;
  clearTimeout(highlightTimer);
  highlightedCard?.classList.remove('is-touched');
  highlightedCard = card;
  setLightPosition(card, event);
  card.classList.add('is-touched');
  highlightTimer = setTimeout(() => {
    card.classList.remove('is-touched');
    card.style.removeProperty('--light-x');
    card.style.removeProperty('--light-y');
  }, 380);
});

const reviews = document.querySelector('[data-review-carousel]');
const reviewList = reviews.querySelector('.review-list');
const reviewItems = Array.from(reviewList.children);
const reviewControls = reviews.querySelector('.review-controls');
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
  if (index !== reviewPage) reviewList.dataset.direction = index > reviewPage ? 'next' : 'previous';
  reviewPage = (index + pages) % pages;
  const first = firstReviewOnPage();
  const end = Math.min(first + reviewsPerPage, reviewItems.length);
  reviewItems.forEach((item, itemIndex) => {
    const active = itemIndex >= first && itemIndex < end;
    const slot = active ? itemIndex - first : itemIndex % reviewsPerPage;
    item.style.setProperty('--review-slot', slot + 1);
    item.hidden = !active;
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

function pauseReviews() {
  reviewPaused = true;
  clearTimeout(reviewTimer);
}

reviewControls.hidden = false;
reviewList.classList.add('is-paginated');
showReviews(0);

function stepReviews(step) {
  pauseReviews();
  showReviews(reviewPage + step, true);
}

reviewControls.addEventListener('click', (event) => {
  const step = event.target.closest('[data-review-step]');
  if (!step) return;
  stepReviews(Number(step.dataset.reviewStep));
});

let swipeStart;
let lastSwipe = -Infinity;
reviewList.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  swipeStart = event;
});
reviewList.addEventListener('pointercancel', () => {
  swipeStart = undefined;
});
reviewList.addEventListener('pointerup', (event) => {
  if (!swipeStart || swipeStart.pointerId !== event.pointerId) return;
  const dx = event.clientX - swipeStart.clientX;
  const dy = event.clientY - swipeStart.clientY;
  swipeStart = undefined;
  if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
  lastSwipe = performance.now();
  stepReviews(dx < 0 ? 1 : -1);
});
reviewList.addEventListener('click', (event) => {
  if (performance.now() - lastSwipe < 350) event.preventDefault();
}, true);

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
  if (!reviews.contains(event.relatedTarget)) pauseReviews();
});
motionPreference.addEventListener('change', (event) => {
  if (!event.matches) pauseReviews();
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
