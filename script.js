const navigation = document.querySelector('#navigation');
const navToggle = document.querySelector('.nav-toggle');
const mobileLayout = matchMedia('(max-width: 760px)');

function closeNavigation() {
  navigation.classList.remove('open');
  navToggle.setAttribute('aria-expanded', 'false');
}

function updateNavigation() {
  navToggle.hidden = !mobileLayout.matches;
  closeNavigation();
}

navToggle.closest('header').classList.add('compact-nav');
updateNavigation();
mobileLayout.addEventListener('change', updateNavigation);
navToggle.addEventListener('click', () => {
  navToggle.setAttribute('aria-expanded', String(navigation.classList.toggle('open')));
});
navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNavigation));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && navigation.classList.contains('open')) {
    closeNavigation();
    navToggle.focus();
  }
});

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  document.documentElement.classList.add('motion-ready');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08 });
  document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
  document.addEventListener('focusin', event => {
    event.target.closest('[data-reveal]')?.classList.add('visible');
  });
}

const hero = document.querySelector('.hero');
const artwork = document.querySelector('.hero-art');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

hero.addEventListener('pointermove', event => {
  if (reducedMotion.matches || !finePointer.matches) return;
  const bounds = hero.getBoundingClientRect();
  const offsetX = (event.clientX - bounds.left) / bounds.width - 0.5;
  const offsetY = (event.clientY - bounds.top) / bounds.height - 0.5;
  artwork.style.setProperty('--art-x', `${offsetX * 36}px`);
  artwork.style.setProperty('--art-y', `${offsetY * 28}px`);
});

hero.addEventListener('pointerleave', () => {
  artwork.style.removeProperty('--art-x');
  artwork.style.removeProperty('--art-y');
});

const readingProgress = document.querySelector('.reading-progress');
let progressFrame;
function scheduleProgress() {
  if (progressFrame !== undefined) return;
  progressFrame = requestAnimationFrame(() => {
    const page = document.documentElement;
    const scrollableHeight = page.scrollHeight - page.clientHeight;
    readingProgress.style.setProperty('--reading', scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0);
    progressFrame = undefined;
  });
}

window.addEventListener('scroll', scheduleProgress, { passive: true });
window.addEventListener('resize', scheduleProgress);
window.addEventListener('load', scheduleProgress);
scheduleProgress();

const filters = [...document.querySelectorAll('[data-filter]')];
const menuCards = [...document.querySelectorAll('.menu-card')];
const book = document.querySelector('#menu-items');
const bookStatus = document.querySelector('#menu-filter-status');
const pageLabel = document.querySelector('#book-pages');
const singlePage = matchMedia('(max-width: 700px)');
let activeFilter = filters[0];
let filteredCards = menuCards;
let firstPage = 0;
let pageTurn;

function showPages(direction = 0) {
  pageTurn?.cancel();
  const step = singlePage.matches ? 1 : 2;
  const pages = filteredCards.slice(firstPage, firstPage + step);
  menuCards.forEach(card => { card.hidden = !pages.includes(card); });
  book.classList.toggle('book-blank', step === 2 && pages.length === 1);

  book.classList.toggle('can-turn-left', firstPage > 0);
  book.classList.toggle('can-turn-right', firstPage + step < filteredCards.length);

  const start = firstPage + 1;
  const end = firstPage + pages.length;
  const range = start === end ? String(start) : start + '–' + end;
  pageLabel.textContent = range + ' / ' + filteredCards.length;
  bookStatus.textContent = activeFilter.textContent + '. ' +
    (start === end ? 'Page ' : 'Pages ') + range + ' of ' + filteredCards.length + '.';

  if (direction && !reducedMotion.matches) {
    const leaf = direction > 0 ? pages.at(-1) : pages[0];
    const hinge = step === 1 ? direction : leaf === pages[0] ? -1 : 1;
    const origin = hinge > 0 ? 'left center' : 'right center';
    pageTurn = leaf.animate([
      { transform: 'rotateY(' + (-hinge * 86) + 'deg)', opacity: 0.7, filter: 'brightness(.78)', transformOrigin: origin },
      { transform: 'rotateY(' + (-hinge * 22) + 'deg)', opacity: 1, filter: 'brightness(.94)', transformOrigin: origin, offset: .56 },
      { transform: 'rotateY(0deg)', opacity: 1, filter: 'none', transformOrigin: origin }
    ], { duration: 580, easing: 'cubic-bezier(.24,.64,.28,1)' });
  }

  scheduleProgress();
}

function turnPage(direction) {
  const target = firstPage + direction * (singlePage.matches ? 1 : 2);
  if (target < 0 || target >= filteredCards.length) return;
  firstPage = target;
  showPages(direction);
  const pageTop = book.getBoundingClientRect().top;
  const headerBottom = navToggle.closest('header').getBoundingClientRect().bottom;
  if (pageTop < headerBottom) {
    book.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  }
}

book.addEventListener('click', event => {
  if (event.detail === 0 || window.getSelection()?.type === 'Range') return;
  const bounds = book.getBoundingClientRect();
  turnPage(event.clientX < bounds.left + bounds.width / 2 ? -1 : 1);
});

book.addEventListener('keydown', event => {
  if (event.target !== book || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  event.preventDefault();
  turnPage(event.key === 'ArrowLeft' ? -1 : 1);
});
singlePage.addEventListener('change', () => {
  if (!singlePage.matches) firstPage -= firstPage % 2;
  showPages();
});

filters.forEach((filter, index) => {
  filter.addEventListener('click', () => {
    if (filter === activeFilter) return;
    const direction = Math.sign(index - filters.indexOf(activeFilter));
    activeFilter = filter;
    const category = filter.dataset.filter;
    filteredCards = category === 'all' ? menuCards : menuCards.filter(card => card.dataset.category === category);
    firstPage = 0;
    filters.forEach(button => button.setAttribute('aria-pressed', String(button === filter)));
    showPages(direction);
  });
});

book.classList.add('menu-book');
book.tabIndex = 0;
book.setAttribute('role', 'group');
book.setAttribute('aria-labelledby', 'menu-title');
book.setAttribute('aria-describedby', 'book-guide');
document.querySelector('#book-guide').hidden = false;
document.querySelector('.filters').hidden = false;
showPages();

const actionDialog = document.querySelector('#action-dialog');
const dialogTitle = document.querySelector('#dialog-title');
const dialogText = document.querySelector('#dialog-text');
const dialogCall = actionDialog.querySelector('a[href^="tel:"]');
const shareMap = document.querySelector('#share-map');
const actionCopy = {
  reserve: ['Reserve a table', 'Call Roaste Cafe to check availability and book a table.'],
  order: ['Order online', 'Online ordering is unavailable in this preview. Call Roaste Cafe to ask about takeaway.'],
  share: ['Share the location', 'Open the cafe on Google Maps to share its location.']
};

function openAction(action) {
  [dialogTitle.textContent, dialogText.textContent] = actionCopy[action];
  dialogCall.hidden = action === 'share';
  shareMap.hidden = action !== 'share';
  actionDialog.showModal();
}

document.querySelectorAll('[data-open]').forEach(button => {
  button.addEventListener('click', () => openAction(button.dataset.open));
});

const photoDialog = document.querySelector('#photo-dialog');
const expandedPhoto = document.querySelector('#expanded-photo');
document.querySelectorAll('[data-photo]').forEach(button => {
  button.addEventListener('click', () => {
    expandedPhoto.style.backgroundImage = `url("assets/${button.dataset.photo}.jpg")`;
    expandedPhoto.setAttribute('aria-label', button.getAttribute('aria-label').replace('Enlarge ', 'Illustrative '));
    photoDialog.showModal();
  });
});

[actionDialog, photoDialog].forEach(dialog => {
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
});

const saveCafe = document.querySelector('#save-cafe');
const visitStatus = document.querySelector('#visit-status');
const saveKey = 'roaste-cafe-saved';
document.querySelector('.visit-tools').hidden = false;

function displaySaved(saved) {
  saveCafe.setAttribute('aria-pressed', String(saved));
  saveCafe.textContent = saved ? 'Remove saved cafe' : 'Save cafe';
}

try {
  displaySaved(localStorage.getItem(saveKey) === 'true');
} catch {
  saveCafe.hidden = true;
}

saveCafe.addEventListener('click', () => {
  const saved = saveCafe.getAttribute('aria-pressed') !== 'true';
  try {
    localStorage.setItem(saveKey, String(saved));
    displaySaved(saved);
    visitStatus.textContent = saved ? 'Cafe saved on this device.' : 'Cafe removed from saved places.';
  } catch {
    visitStatus.textContent = 'Saving is unavailable in this browser.';
  }
});

document.querySelector('#share-cafe').addEventListener('click', async () => {
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Roaste Cafe', url: shareMap.href });
    } else {
      await navigator.clipboard.writeText(shareMap.href);
      visitStatus.textContent = 'Location link copied.';
    }
  } catch (error) {
    if (error.name !== 'AbortError') openAction('share');
  }
});
