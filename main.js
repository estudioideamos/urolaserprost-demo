const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#nav');
const header = menuButton.closest('header');
const navLinks = navigation.querySelector('.nav-links');
const hero = document.querySelector('.hero');
const motionPreference = matchMedia('(prefers-reduced-motion: no-preference)');
const smoothWheelPreference = matchMedia('(any-pointer: fine) and (any-hover: hover) and (prefers-reduced-motion: no-preference)');
let wheelScroll;
let wheelScript;

function syncWheelScroll() {
  if (!smoothWheelPreference.matches) {
    wheelScroll?.destroy();
    wheelScroll = undefined;
    return;
  }
  if (wheelScroll) return;
  if (window.Lenis) {
    wheelScroll = new window.Lenis({
      autoRaf: true,
      smoothWheel: true,
      wheelMultiplier: .72,
      duration: 1.16,
      syncTouch: false,
      stopInertiaOnNavigate: true,
    });
  } else if (!wheelScript) {
    wheelScript = document.createElement('script');
    wheelScript.src = 'assets/lenis-1-3-32.js';
    wheelScript.addEventListener('load', syncWheelScroll, { once: true });
    document.head.append(wheelScript);
  }
}

window.addEventListener('load', () => {
  syncWheelScroll();
  smoothWheelPreference.addEventListener('change', syncWheelScroll);
}, { once: true });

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
  const compactHeader = header.classList.contains('is-compact');
  header.classList.toggle('is-compact', scrollTop > (compactHeader ? 24 : 56));
  const scrollLength = document.scrollingElement.scrollHeight - window.innerHeight;
  const progress = scrollLength > 0 ? Math.min(1, scrollTop / scrollLength) : 0;
  const zoomProgress = motionPreference.matches ? Math.min(1, scrollTop / Math.min(420, hero.offsetHeight * .75)) : 0;
  const readingLine = header.offsetHeight + 34;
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
  const showIndicator = !compactMenu.matches && navLinks.contains(nextLink);
  navLinks.toggleAttribute('data-active-link', showIndicator);
  if (showIndicator) {
    const padding = parseFloat(getComputedStyle(nextLink).paddingInlineStart);
    const position = `${nextLink.offsetLeft + padding}px`;
    const width = `${nextLink.offsetWidth - 2 * padding}px`;
    if (position !== navLinks.style.getPropertyValue('--nav-indicator-position') || width !== navLinks.style.getPropertyValue('--nav-indicator-width')) {
      navLinks.style.setProperty('--nav-indicator-position', position);
      navLinks.style.setProperty('--nav-indicator-width', width);
    }
  }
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
const layoutObserver = new ResizeObserver(scheduleCurrentLink);
layoutObserver.observe(document.body);
layoutObserver.observe(header);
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
const machineTrigger = machine.querySelector('.machine-trigger');
const machineDialog = document.querySelector('#machine-dialog');
if (typeof machineDialog.showModal === 'function') {
  const detailPhoto = machineDialog.querySelector('img');
  machineTrigger.hidden = false;
  machineTrigger.addEventListener('click', () => {
    wheelScroll?.reset();
    if (!detailPhoto.hasAttribute('src')) detailPhoto.src = machinePhoto.src;
    machineDialog.showModal();
  });
  machineDialog.addEventListener('close', () => machineTrigger.focus({ preventScroll: true }));
  machineDialog.addEventListener('click', (event) => {
    if (event.target !== machineDialog) return;
    const { left, right, top, bottom } = machineDialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) machineDialog.close();
  });
}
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
let reviewTransition;

function firstReviewOnPage() {
  return Math.max(0, Math.min(reviewPage * reviewsPerPage, reviewItems.length - reviewsPerPage));
}

function showReviews(index, announce = false) {
  const pages = Math.ceil(reviewItems.length / reviewsPerPage);
  const direction = Math.sign(index - reviewPage);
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
  if (direction && motionPreference.matches) {
    reviewTransition?.cancel();
    reviewTransition = reviewList.animate([
      { transform: `translateX(${direction * 28}px)`, opacity: .62 },
      { transform: 'translateX(0)', opacity: 1 },
    ], { duration: 310, easing: 'cubic-bezier(.22,.65,.3,1)' });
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

reviewControls.addEventListener('keydown', (event) => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  stepReviews(event.key === 'ArrowRight' ? 1 : -1);
});

let swipeStart;
let lastSwipe = -Infinity;
reviewList.addEventListener('pointerdown', (event) => {
  if (event.pointerType !== 'touch' || !event.isPrimary) return;
  swipeStart = event;
});

function clearReviewDrag() {
  swipeStart = undefined;
  reviewList.removeAttribute('data-dragging');
  reviewList.style.removeProperty('--review-drag');
}

reviewList.addEventListener('pointermove', (event) => {
  if (!swipeStart || swipeStart.pointerId !== event.pointerId || !motionPreference.matches) return;
  const dx = event.clientX - swipeStart.clientX;
  const dy = event.clientY - swipeStart.clientY;
  if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
  pauseReviews();
  reviewTransition?.cancel();
  reviewList.dataset.dragging = '';
  reviewList.style.setProperty('--review-drag', `${Math.max(-36, Math.min(36, dx * .34))}px`);
});
reviewList.addEventListener('pointercancel', clearReviewDrag);
reviewList.addEventListener('pointerup', (event) => {
  if (!swipeStart || swipeStart.pointerId !== event.pointerId) return;
  const dx = event.clientX - swipeStart.clientX;
  const dy = event.clientY - swipeStart.clientY;
  clearReviewDrag();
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
  if (!event.matches) {
    pauseReviews();
    reviewTransition?.cancel();
    clearReviewDrag();
  }
});
document.addEventListener('visibilitychange', scheduleReview);

const reviewObserver = new IntersectionObserver(([entry]) => {
  reviewVisible = entry.isIntersecting;
  scheduleReview();
}, { threshold: .25 });
reviewObserver.observe(reviews);

const copyStatus = document.querySelector('.copy-status');
let copyStatusTimer;
for (const button of document.querySelectorAll('.contact-copy')) {
  if (!navigator.clipboard?.writeText) break;
  const link = button.previousElementSibling;
  button.hidden = false;
  button.addEventListener('click', async () => {
    clearTimeout(copyStatusTimer);
    try {
      await navigator.clipboard.writeText(link.textContent.trim());
      copyStatus.textContent = link.protocol === 'tel:' ? 'Teléfono copiado.' : 'Correo copiado.';
    } catch {
      copyStatus.textContent = 'No se pudo copiar. Podés seleccionar el dato y copiarlo.';
    }
    copyStatusTimer = setTimeout(() => { copyStatus.textContent = ''; }, 3500);
  });
}

const guidePanel = document.querySelector('#guide-panel');
const guideTrigger = document.querySelector('.guide-trigger');
if (typeof guidePanel.showModal === 'function') {
  const guideArt = guidePanel.querySelector('.guide-art');
  const guidePhoto = guideArt.querySelector('img');
  guideArt.before(document.querySelector('#guide-sources'));
  guideTrigger.hidden = false;
  guideTrigger.addEventListener('click', () => {
    wheelScroll?.reset();
    if (!guidePhoto.hasAttribute('src')) {
      guidePhoto.srcset = guidePhoto.dataset.srcset;
      guidePhoto.src = guidePhoto.dataset.src;
    }
    guidePanel.showModal();
  });
  guidePanel.addEventListener('close', () => guideTrigger.focus({ preventScroll: true }));
  guidePanel.addEventListener('click', (event) => {
    if (event.target === guidePanel && event.clientX < guidePanel.getBoundingClientRect().left) guidePanel.close();
  });
}

const form = document.querySelector('#contact-form');
const status = document.querySelector('#contact-status');
const floatingWhatsApp = document.querySelector('.whatsapp-float');
const validatedFields = ['nombre', 'email', 'mensaje'].map(name => form.elements.namedItem(name));

function validateContactField(field) {
  let message = '';
  if (field.required && !field.value.trim()) {
    message = field.name === 'nombre' ? 'Ingresá tu nombre.' : 'Escribí un mensaje.';
  } else if (field.validity.typeMismatch) {
    message = 'Ingresá un correo electrónico válido.';
  }
  const error = document.getElementById(`${field.id}-error`);
  error.textContent = message;
  error.hidden = !message;
  if (message) field.setAttribute('aria-invalid', 'true');
  else field.removeAttribute('aria-invalid');
  return !message;
}

form.noValidate = true;
form.hidden = false;
const formActionObserver = new IntersectionObserver(([entry]) => {
  floatingWhatsApp.classList.toggle('is-secondary', entry.intersectionRatio >= .75);
}, { threshold: .75 });
formActionObserver.observe(form.querySelector('.form-submit'));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const invalidFields = validatedFields.filter(field => !validateContactField(field));
  if (invalidFields.length) {
    invalidFields[0].focus();
    return;
  }
  const fields = new FormData(form);
  const name = fields.get('nombre').trim();
  const message = fields.get('mensaje').trim();
  const email = fields.get('email').trim();
  const phone = fields.get('telefono').trim();
  const text = [
    `Hola, soy ${name}. Quisiera consultar con Uro Laser Prost.`,
    message,
    email && `Correo electrónico: ${email}`,
    phone && `Teléfono: ${phone}`,
  ].filter(Boolean).join('\n\n');
  const url = new URL('https://wa.me/5491158328989');
  url.searchParams.set('text', text);
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Volver a abrir WhatsApp';
  const title = document.createElement('strong');
  title.textContent = 'Tu mensaje está listo.';
  status.replaceChildren(title, 'Confirmá el envío en WhatsApp.', link);
  link.click();
});

form.addEventListener('input', (event) => {
  if (event.target.hasAttribute('aria-invalid')) validateContactField(event.target);
  status.replaceChildren();
});

for (const field of validatedFields) {
  field.addEventListener('blur', () => {
    if (field.value) validateContactField(field);
  });
}
