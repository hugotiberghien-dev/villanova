# Villa Nova — Plateforme culturelle

> Agenda culturel dynamique connecté à l'API OpenAgenda.  
> Projet réalisé dans le cadre du Bachelor IT — La Plateforme_, Marseille.

---

## Aperçu

Villa Nova est une plateforme web qui agrège et affiche les événements culturels d'une ville (concerts, expositions, théâtre, cinéma) en se connectant à l'API OpenAgenda. Les événements sont chargés dynamiquement, filtrables par catégorie, et consultables en détail sur une fiche dédiée.

---

## Structure du projet

```
villenova/
├── index.html          # Page d'accueil — liste des événements
├── event.html          # Fiche détaillée d'un événement
├── style.css           # Feuille de style compilée (charte Villa Nova)
├── style.scss          # Source SASS — variables, mixins, composants
├── events.js           # Connexion API, rendu dynamique, filtres, pagination
├── event-detail.js     # Chargement et affichage d'un événement par UID
└── runtrackJs/
    └── jour05/
        ├── job01/
        │   └── connexion.html    # Formulaire de connexion avec validation async
        └── job02/
            └── inscription.html  # Formulaire d'inscription avec sécurité front
```

---

## Technologies utilisées

| Technologie | Usage |
|---|---|
| HTML5 sémantique | Structure des pages (WCAG AA) |
| CSS / SASS | Charte graphique, responsive Mobile First |
| JavaScript ES6+ | Connexion API, DOM dynamique, validation |
| API OpenAgenda | Source des données événementielles |
| Google Fonts | Poppins (interface) + Lora (titres éditoriaux) |
| Lucide Icons | Iconographie SVG cohérente |

---

## Configuration API

Avant d'utiliser le projet, renseigner les deux identifiants OpenAgenda dans `events.js` **et** `event-detail.js` :

```javascript
const CONFIG = {
  AGENDA_UID : 'TON_UID',     // Identifiant numérique de l'agenda
  API_KEY    : 'TA_CLE_API',  // Clé publique OpenAgenda
  // ...
};
```

### Obtenir les identifiants

1. Créer un compte sur [openagenda.com](https://openagenda.com)
2. Créer un agenda — l'**UID** est visible dans l'URL et les paramètres
3. Générer une clé API sur [openagenda.com/settings/api](https://openagenda.com/settings/api)

---

## Lancer le projet

### Option 1 — VS Code + Live Server (recommandé)
```bash
# 1. Cloner le repo
git clone https://github.com/TON_PSEUDO/villenova.git
cd villenova

# 2. Ouvrir dans VS Code
code .

# 3. Installer l'extension Live Server
# 4. Clic droit sur index.html → "Open with Live Server"
```

### Option 2 — Ouvrir directement
Placer `index.html`, `event.html`, `style.css`, `events.js` et `event-detail.js`  
dans le **même dossier**, puis ouvrir `index.html` dans le navigateur.

> ⚠️ L'API OpenAgenda nécessite un serveur local (CORS). Utiliser Live Server ou un serveur HTTP simple.

---

## Charte graphique

| Token | Valeur | Usage | Ratio WCAG |
|---|---|---|---|
| `--red-btn` | `#C53720` | Boutons CTA | 5.33:1 ✓ AA |
| `--red-brand` | `#E8402A` | Marque, H1 ≥40px | 3.51:1 ✓ grand texte |
| `--black` | `#1A1A1A` | Titres, UI | 15.7:1 ✓ AAA |
| `--text` | `#4B5563` | Corps de texte | 6.1:1 ✓ AA |
| `--muted` | `#6B7280` | Dates, méta | 4.38:1 ✓ AA |
| `--green` | `#15803D` | Prix gratuit | 4.55:1 ✓ AA |
| `--beige-bg` | `#F2EDE8` | Fond page | — |

**Typographies :** Poppins 400/600/700 (interface) · Lora 700 (titres H1 éditoriaux)

---

## Accessibilité — WCAG 2.1 AA

- Structure sémantique HTML5 (`header`, `nav`, `main`, `article`, `aside`, `footer`)
- Hiérarchie des titres respectée (un seul `<h1>` par page)
- Tous les états interactifs stylisés : `:hover`, `:focus-visible`, `:active`, `disabled`
- `aria-live` pour annoncer les résultats de chargement aux lecteurs d'écran
- `aria-busy` pendant les requêtes API
- `aria-pressed` sur les filtres pills
- Navigation clavier complète (Tab, Shift+Tab, flèches sur les pills)
- Focus déplacé sur le premier champ invalide après soumission de formulaire
- Images avec `alt` descriptif + `width`/`height` pour éviter le CLS
- Format WebP avec fallback JPG via `<picture>`

---

## Éco-conception

- `loading="lazy"` sur toutes les images hors hero
- `loading="eager"` sur l'image hero (LCP)
- Format WebP via paramètre Unsplash `?fm=webp`
- `width` et `height` sur chaque `<img>` pour éviter les Layout Shifts
- `font-display: swap` sur les imports Google Fonts
- `preconnect` sur les domaines tiers (fonts.googleapis.com, fonts.gstatic.com)

---

## Sécurité front-end (formulaires)

- Validation asynchrone champ par champ (simulation délai réseau)
- Jamais d'`innerHTML` avec des données utilisateur → `textContent` uniquement (anti-XSS)
- Regex email RFC 5322 simplifiée
- Mot de passe : 8 car. min · 1 majuscule · 1 chiffre · 1 caractère spécial
- Attributs `autocomplete` natifs pour les gestionnaires de mots de passe
- `novalidate` sur les formulaires — validation HTML5 remplacée par JS contrôlé

---

## Auteur

**Hugo Tiberghien**  
Bachelor IT — Administration Systèmes, Réseaux & Cybersécurité  
La Plateforme_, Marseille · Promotion 2024–2027  
[github.com/hugotiberghien-dev](https://github.com/hugotiberghien-dev)

---

## Licence

Projet réalisé dans un cadre pédagogique — La Plateforme_, Marseille.
