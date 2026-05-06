/* ============================================================
   events.js — Villa Nova · Connexion API OpenAgenda
   WCAG 2.1 AA — aria-live · aria-busy · aria-pressed · focus
   ============================================================
   Remplacer avant utilisation :
   - TON_UID     → UID numérique de l'agenda (URL openagenda.com)
   - TA_CLE_API  → Clé publique (openagenda.com/settings/api)
   ============================================================ */

const CONFIG = {
  AGENDA_UID      : '72855',
  API_KEY         : 'a958c0f5cf4a415a943636c31f5539f2',
  BASE_URL        : 'https://api.openagenda.com/v2',
  EVENTS_PER_PAGE : 6,
};

/* ── Catégories ─────────────────────────────────────────────── */
const CATEGORIES = [
  { label: 'Tous',        slug: null,          free: false },
  { label: 'Concerts',    slug: 'concert',     free: false },
  { label: 'Expositions', slug: 'exposition',  free: false },
  { label: 'Théâtre',     slug: 'theatre',     free: false },
  { label: 'Cinéma',      slug: 'cinema',      free: false },
  { label: 'Gratuit',     slug: null,          free: true  },
];

/* ── État global ────────────────────────────────────────────── */
let state = {
  activeCategory : null,
  onlyFree       : false,
  currentAfter   : null,
  isLoading      : false,
  lastFocusedPill: null,   // pour restaurer le focus après chargement
};

/* ============================================================
   FETCH
   ============================================================ */
async function fetchEvents({ categorySlug = null, onlyFree = false, after = null } = {}) {
  const params = new URLSearchParams({
    key      : CONFIG.API_KEY,
    size     : CONFIG.EVENTS_PER_PAGE,
    lang     : 'fr',
    sort     : 'timingsWithFeatured.asc',
    relative : 'current,upcoming',
  });
  if (categorySlug) params.append('keyword', categorySlug);
  if (onlyFree)     params.append('priceFilter', 'free');
  if (after)        params.append('after', after);

  const response = await fetch(
    `${CONFIG.BASE_URL}/agendas/${CONFIG.AGENDA_UID}/events?${params}`
  );
  if (!response.ok) throw new Error(`Erreur API ${response.status} : ${response.statusText}`);
  return response.json();
}

/* ============================================================
   RENDER — Carte événement
   ============================================================ */
function renderEventCard(event) {
  const title    = event.title?.fr    || event.title?.en    || 'Sans titre';
  const location = event.location?.name || 'Lieu non précisé';
  const uid      = event.uid;

  const imageBase  = event.image?.base || '';
  const imageFile  = event.image?.filename || '';
  const imageSrc   = imageBase
    ? `${imageBase}${imageFile}`
    : 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=600&q=75';

  const firstTiming = event.timings?.[0];
  const dateLabel   = firstTiming ? formatDate(firstTiming.begin, firstTiming.end) : 'Date à confirmer';

  const isFree     = !event.conditions?.fr || event.conditions.fr.trim() === '';
  const priceLabel = isFree ? 'Gratuit' : (event.conditions?.fr || 'Voir tarifs');
  const category   = capitalize(event.keywords?.fr?.[0] || event.keywords?.en?.[0] || 'Événement');

  return `
    <article class="event-card" role="listitem" data-uid="${uid}">
      <a href="event.html?uid=${uid}" class="card-img-link">
        <picture>
          <source
            srcset="${imageSrc}?w=400&fm=webp 400w, ${imageSrc}?w=600&fm=webp 600w"
            sizes="(max-width:600px) 100vw, (max-width:900px) 50vw, 33vw"
            type="image/webp"
          />
          <img
            src="${imageSrc}?w=600"
            alt="${escapeHtml(title)}"
            loading="lazy" width="600" height="450"
            class="card-img"
          />
        </picture>
        <span class="card-tag">${escapeHtml(category)}</span>
      </a>
      <div class="card-body">
        <p class="card-date">${dateLabel}</p>
        <h3 class="card-title">
          <a href="event.html?uid=${uid}">${escapeHtml(title)}</a>
        </h3>
        <p class="card-place">${escapeHtml(location)}</p>
        <div class="card-footer">
          <span class="card-price${isFree ? ' free' : ''}">${escapeHtml(priceLabel)}</span>
          <a href="event.html?uid=${uid}" class="card-link"
             aria-label="Voir l'événement ${escapeHtml(title)}">→</a>
        </div>
      </div>
    </article>`;
}

/* ── Squelettes de chargement ──────────────────────────────── */
function renderSkeleton() {
  return Array(6).fill(0).map(() => `
    <div class="event-card event-card--skeleton" aria-hidden="true" role="presentation">
      <div class="skeleton-img"></div>
      <div class="card-body">
        <div class="skeleton-line skeleton-line--short"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line skeleton-line--medium"></div>
      </div>
    </div>`).join('');
}

/* ── État vide ─────────────────────────────────────────────── */
function renderEmpty() {
  return `
    <div class="events-empty" role="status">
      <p class="events-empty-icon" aria-hidden="true">📅</p>
      <p class="events-empty-title">Aucun événement trouvé</p>
      <p class="events-empty-desc">Essaie une autre catégorie ou reviens bientôt.</p>
    </div>`;
}

/* ── État erreur ───────────────────────────────────────────── */
function renderError(message) {
  return `
    <div class="events-empty" role="alert" aria-live="assertive">
      <p class="events-empty-icon" aria-hidden="true">⚠</p>
      <p class="events-empty-title">Impossible de charger les événements</p>
      <p class="events-empty-desc">${escapeHtml(message)}</p>
      <button class="btn btn-outline" onclick="loadEvents()">Réessayer</button>
    </div>`;
}

/* ============================================================
   LOAD — Chargement et affichage
   ============================================================ */
async function loadEvents({ append = false } = {}) {
  if (state.isLoading) return;

  const grid      = document.getElementById('events-grid');
  const moreBtn   = document.getElementById('load-more-btn');
  const statusEl  = document.getElementById('events-status'); // aria-live region
  if (!grid) return;

  state.isLoading = true;

  /* ── WCAG : aria-busy indique le chargement en cours ──────── */
  grid.setAttribute('aria-busy', 'true');
  if (moreBtn) { moreBtn.disabled = true; moreBtn.setAttribute('aria-busy', 'true'); }

  /* ── Annoncer aux lecteurs d'écran ─────────────────────────── */
  if (statusEl) statusEl.textContent = 'Chargement des événements…';

  if (!append) {
    grid.innerHTML = renderSkeleton();
    state.currentAfter = null;
  }

  try {
    const data   = await fetchEvents({
      categorySlug : state.activeCategory,
      onlyFree     : state.onlyFree,
      after        : state.currentAfter,
    });
    const events = data.events || [];
    const after  = data.after  || null;

    if (!append) {
      grid.innerHTML = events.length > 0
        ? events.map(renderEventCard).join('')
        : renderEmpty();
    } else {
      if (events.length > 0) {
        grid.insertAdjacentHTML('beforeend', events.map(renderEventCard).join(''));
      }
    }

    state.currentAfter = after;

    /* ── WCAG : annoncer le résultat ──────────────────────────── */
    if (statusEl) {
      const count = grid.querySelectorAll('.event-card:not(.event-card--skeleton)').length;
      statusEl.textContent = events.length === 0
        ? 'Aucun événement trouvé.'
        : `${count} événement${count > 1 ? 's' : ''} affiché${count > 1 ? 's' : ''}.`;
    }

    /* ── Bouton "Voir plus" ────────────────────────────────────── */
    if (moreBtn) {
      moreBtn.style.display = after ? 'inline-flex' : 'none';
    }

    /* ── WCAG : restaurer le focus sur la première nouvelle carte ─
       (uniquement si chargement "append" = pagination)          ── */
    if (append && events.length > 0) {
      const cards  = grid.querySelectorAll('.event-card');
      const newCard = cards[cards.length - events.length];
      const firstLink = newCard?.querySelector('a');
      firstLink?.focus({ preventScroll: false });
    }

  } catch (error) {
    console.error('Erreur events.js :', error);
    grid.innerHTML = renderError(error.message);
    if (statusEl) statusEl.textContent = 'Erreur lors du chargement des événements.';
  } finally {
    state.isLoading = false;
    grid.setAttribute('aria-busy', 'false');
    if (moreBtn) { moreBtn.disabled = false; moreBtn.removeAttribute('aria-busy'); }
  }
}

/* ============================================================
   FILTRES — Pills
   WCAG : aria-pressed · gestion focus clavier
   ============================================================ */
function initFilters() {
  const pillsList = document.getElementById('filter-pills');
  if (!pillsList) return;

  /* ── Générer les pills dynamiquement ─────────────────────── */
  pillsList.innerHTML = CATEGORIES.map((cat, i) => `
    <li>
      <button
        class="pill${i === 0 ? ' active' : ''}${cat.free ? ' pill-free' : ''}"
        aria-pressed="${i === 0 ? 'true' : 'false'}"
        data-slug="${cat.slug || ''}"
        data-free="${cat.free}"
      >${escapeHtml(cat.label)}</button>
    </li>`).join('');

  /* ── Navigation clavier entre pills (flèches gauche/droite) ─ */
  pillsList.addEventListener('keydown', (e) => {
    const pills = [...pillsList.querySelectorAll('.pill')];
    const current = document.activeElement;
    const idx = pills.indexOf(current);
    if (idx === -1) return;

    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      pills[(idx + 1) % pills.length].focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      pills[(idx - 1 + pills.length) % pills.length].focus();
    }
  });

  /* ── Clic sur une pill ───────────────────────────────────── */
  pillsList.addEventListener('click', (e) => {
    const btn = e.target.closest('.pill');
    if (!btn) return;

    /* WCAG aria-pressed : mettre à jour tous les boutons ──────── */
    pillsList.querySelectorAll('.pill').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    btn.classList.add('active');
    btn.setAttribute('aria-pressed', 'true');

    state.activeCategory = btn.dataset.slug || null;
    state.onlyFree       = btn.dataset.free === 'true';
    state.lastFocusedPill = btn;

    loadEvents();
  });
}

/* ============================================================
   RECHERCHE
   ============================================================ */
function initSearch() {
  const form = document.getElementById('search-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const quoi = form.querySelector('#quoi')?.value.trim() || '';

    // Réinitialiser les pills
    document.querySelectorAll('.pill').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    document.querySelector('.pill[data-slug=""]')?.classList.add('active');
    document.querySelector('.pill[data-slug=""]')?.setAttribute('aria-pressed', 'true');

    state.activeCategory = quoi || null;
    state.onlyFree       = false;

    document.getElementById('evenements')?.scrollIntoView({ behavior: 'smooth' });
    loadEvents();
  });
}

/* ============================================================
   UTILITAIRES
   ============================================================ */
function formatDate(begin, end) {
  if (!begin) return '';
  const opts  = { day: 'numeric', month: 'long', year: 'numeric' };
  const start = new Date(begin);
  const finish = end ? new Date(end) : null;
  const startStr = start.toLocaleDateString('fr-FR', opts);
  if (!finish || start.toDateString() === finish.toDateString()) {
    const time = start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return `${startStr} · ${time}`;
  }
  return `${start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} – ${finish.toLocaleDateString('fr-FR', opts)}`;
}

function capitalize(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

/* ============================================================
   INIT
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  initFilters();
  initSearch();
  loadEvents();
});
