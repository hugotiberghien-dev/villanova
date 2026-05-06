/* ============================================================
   event-detail.js — Villa Nova · Fiche détaillée d'un événement
   ============================================================
   Récupère l'UID depuis l'URL (?uid=12345678)
   et charge les données complètes de l'événement depuis l'API.
   ============================================================ */

const CONFIG_DETAIL = {
  AGENDA_UID : '72855',     // ← même valeur que dans events.js
  API_KEY    : 'a958c0f5cf4a415a943636c31f5539f2',  // ← même valeur que dans events.js
  BASE_URL   : 'https://api.openagenda.com/v2',
};

/* ============================================================
   FETCH — Récupération d'un événement par UID
   ============================================================ */
async function fetchEventByUid(eventUid) {
  const url = `${CONFIG_DETAIL.BASE_URL}/agendas/${CONFIG_DETAIL.AGENDA_UID}/events/${eventUid}?key=${CONFIG_DETAIL.API_KEY}&lang=fr`;

  const response = await fetch(url);

  if (response.status === 404) {
    throw new Error('Événement introuvable. Il a peut-être été supprimé ou modifié.');
  }
  if (!response.ok) {
    throw new Error(`Erreur API : ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.event;
}

/* ============================================================
   RENDER — Remplissage dynamique de la page
   ============================================================ */
function renderEventDetail(event) {
  const title    = event.title?.fr    || event.title?.en    || 'Sans titre';
  const desc     = event.description?.fr || event.description?.en || '';
  const longdesc = event.longDescription?.fr || event.longDescription?.en || '';
  const location = event.location?.name    || 'Lieu non précisé';
  const address  = event.location?.address || '';
  const isFree   = !event.conditions?.fr || event.conditions.fr.trim() === '';
  const price    = isFree ? 'Gratuit' : (event.conditions?.fr || 'Voir tarifs');
  const category = capitalize(event.keywords?.fr?.[0] || event.keywords?.en?.[0] || 'Événement');

  // Image
  const imageBase = event.image?.base || '';
  const imageFile = event.image?.filename || '';
  const imageSrc  = imageBase
    ? `${imageBase}${imageFile}`
    : 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?w=1400&q=80';

  // Date
  const firstTiming = event.timings?.[0];
  const dateLabel   = firstTiming ? formatDateFull(firstTiming.begin, firstTiming.end) : 'Date à confirmer';
  const timeLabel   = firstTiming ? formatTime(firstTiming.begin, firstTiming.end) : '';

  // ── Mise à jour du <title> de la page ─────────────────────
  document.title = `${title} · Villa Nova`;

  // ── Meta description dynamique ─────────────────────────────
  let metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', `${title} — ${dateLabel} — ${location}`);

  // ── Hero ───────────────────────────────────────────────────
  setEl('event-hero-img',     'src',         `${imageSrc}?w=1400&q=80`);
  setEl('event-hero-img',     'alt',         `Visuel de l'événement ${title}`);
  setEl('event-hero-title',   'textContent', title);
  setEl('event-tag',          'textContent', category);
  setEl('event-hero-date',    'textContent', `${dateLabel}${timeLabel ? ' · ' + timeLabel : ''}`);
  setEl('event-hero-location','textContent', location);

  // Masquer le badge "Gratuit" si payant
  const badge = document.getElementById('event-hero-badge');
  if (badge) badge.style.display = isFree ? 'inline' : 'none';

  // ── Breadcrumb ─────────────────────────────────────────────
  setEl('breadcrumb-event', 'textContent', title);

  // ── Description ────────────────────────────────────────────
  const descEl = document.getElementById('event-description');
  if (descEl) {
    // Utiliser longDescription si disponible, sinon description courte
    const content = longdesc || desc;
    // Convertir les retours à la ligne en paragraphes
    descEl.innerHTML = content
      ? content.split('\n').filter(Boolean).map(p => `<p>${escapeHtml(p)}</p>`).join('')
      : '<p>Aucune description disponible.</p>';
  }

  // ── Sidebar — infos ────────────────────────────────────────
  setEl('info-price-value', 'textContent', price);
  const priceEl = document.getElementById('info-price-value');
  if (priceEl) priceEl.className = `info-price-value${isFree ? ' free' : ''}`;

  setEl('info-date',     'textContent', dateLabel);
  setEl('info-time',     'textContent', timeLabel || '—');
  setEl('info-location', 'innerHTML',   `${escapeHtml(location)}${address ? '<br>' + escapeHtml(address) : ''}`);

  // ── Liens de partage ───────────────────────────────────────
  const pageUrl   = encodeURIComponent(window.location.href);
  const pageTitle = encodeURIComponent(title);

  const fbBtn = document.getElementById('share-facebook');
  if (fbBtn) fbBtn.href = `https://www.facebook.com/sharer/sharer.php?u=${pageUrl}`;

  const twBtn = document.getElementById('share-twitter');
  if (twBtn) twBtn.href = `https://twitter.com/intent/tweet?url=${pageUrl}&text=${pageTitle}`;

  const copyBtn = document.getElementById('share-copy');
  if (copyBtn) {
    copyBtn.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(window.location.href);
        copyBtn.textContent = '✓';
        setTimeout(() => { copyBtn.textContent = '⎘'; }, 2000);
      } catch {
        copyBtn.textContent = '!';
      }
    });
  }

  // ── Afficher le contenu, masquer le loader ─────────────────
  document.getElementById('event-loading')?.remove();
  document.getElementById('event-main-content')?.removeAttribute('hidden');
}

/* ============================================================
   RENDER — État de chargement
   ============================================================ */
function showLoading() {
  const main = document.getElementById('event-main-content');
  if (main) main.setAttribute('hidden', '');

  const loader = document.createElement('div');
  loader.id = 'event-loading';
  loader.setAttribute('aria-live', 'polite');
  loader.setAttribute('aria-busy', 'true');
  loader.innerHTML = `
    <div class="event-page">
      <div class="container">
        <div class="event-layout">
          <div style="display:flex;flex-direction:column;gap:24px">
            <div class="skeleton-line" style="height:32px;width:60%"></div>
            <div class="skeleton-line" style="height:16px"></div>
            <div class="skeleton-line" style="height:16px"></div>
            <div class="skeleton-line" style="height:16px;width:80%"></div>
          </div>
          <div class="skeleton-img" style="height:300px"></div>
        </div>
      </div>
    </div>`;
  document.querySelector('main')?.insertBefore(loader, document.getElementById('event-main-content'));
}

/* ============================================================
   RENDER — Erreur
   ============================================================ */
function showError(message) {
  document.getElementById('event-loading')?.remove();
  const main = document.getElementById('event-main-content');
  if (main) {
    main.removeAttribute('hidden');
    main.innerHTML = `
      <div class="event-page">
        <div class="container" style="padding:80px 0;text-align:center">
          <p style="font-size:40px;margin-bottom:16px">⚠</p>
          <h1 style="font-size:22px;font-weight:700;margin-bottom:12px">Événement introuvable</h1>
          <p style="color:#6B7280;margin-bottom:32px">${escapeHtml(message)}</p>
          <a href="index.html" class="btn btn-primary">← Retour à l'agenda</a>
        </div>
      </div>`;
  }
}

/* ============================================================
   UTILITAIRES
   ============================================================ */
function setEl(id, prop, value) {
  const el = document.getElementById(id);
  if (!el) return;
  if (prop === 'innerHTML') { el.innerHTML = value; }
  else if (prop === 'src') { el.src = value; }
  else if (prop === 'alt') { el.alt = value; }
  else { el[prop] = value; }
}

function formatDateFull(begin, end) {
  if (!begin) return '';
  const opts  = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' };
  const start = new Date(begin);
  const finish = end ? new Date(end) : null;

  if (!finish || start.toDateString() === finish.toDateString()) {
    return start.toLocaleDateString('fr-FR', opts);
  }
  return `${start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })} – ${finish.toLocaleDateString('fr-FR', opts)}`;
}

function formatTime(begin, end) {
  if (!begin) return '';
  const fmt  = { hour: '2-digit', minute: '2-digit' };
  const s    = new Date(begin).toLocaleTimeString('fr-FR', fmt);
  const e    = end ? new Date(end).toLocaleTimeString('fr-FR', fmt) : null;
  return e ? `${s} → ${e}` : s;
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
   INIT — Point d'entrée
   ============================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  // Récupérer l'UID depuis l'URL : event.html?uid=12345678
  const params   = new URLSearchParams(window.location.search);
  const eventUid = params.get('uid');

  if (!eventUid) {
    showError("Aucun identifiant d'événement fourni dans l'URL.");
    return;
  }

  showLoading();

  try {
    const event = await fetchEventByUid(eventUid);
    renderEventDetail(event);
  } catch (error) {
    console.error('Erreur chargement fiche événement :', error);
    showError(error.message);
  }
});
