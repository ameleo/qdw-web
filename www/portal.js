// SPDX-License-Identifier: MPL-2.0

// The desktop portal: the desktops the signed-in user may open, with their state kept live.
// The same page serves a broker and a server reached directly; only how one signs in differs,
// and that stays behind /auth/login.

"use strict";
const $ = (id) => document.getElementById(id);

// ---------------------------------------------------------------------------------------------
// The page's words, in the browser's language when the page has it, English otherwise.
const WORDS = {
  en: {
    title: "Remote desktops",
    logout: "Sign out",
    resources: "Resources",
    desktops: "Desktops",
    favorites: "Favorites",
    refresh: "Refresh",
    refreshing: "Refreshing…",
    retry: "Try again",
    loading: "Loading your desktops…",
    signInTitle: "Access your desktops",
    signInText: "Sign in with your account.",
    signInFailed: "Sign-in failed. Try again.",
    signIn: "Sign in",
    unassignedTitle: "Account not recognized",
    unassignedText: "This account is not recognized. Contact your administrator.",
    signInAgain: "Sign in again",
    errorTitle: "Desktops unavailable",
    errorText: "Your desktops cannot be loaded right now.",
    interrupted: "Live status updates interrupted. Reconnecting…",
    search: "Search desktops",
    clearSearch: "Clear search",
    availableOnly: "Available only",
    noResults: "No results",
    clearFilters: "Clear filters",
    noFavorites: "No favorites",
    noFavoritesText: "Use a desktop's star to add it to your favorites.",
    showDesktops: "Show desktops",
    noDesktops: "No desktop assigned",
    noDesktopsText: "Contact your administrator to get access to a remote desktop.",
    favoriteFor: (name) => `Favorite: ${name}`,
    addFavorite: "Add to favorites",
    removeFavorite: "Remove from favorites",
    power: {
      running: "Running", stopped: "Stopped", paused: "Paused",
      starting: "Starting", stopping: "Stopping", unknown: "Unknown state",
    },
    browser: "Browser",
    openInBrowser: (name) => `Open ${name} in the browser`,
    native: "Native app",
    openInNative: (name) => `Open ${name} in the native app`,
    unavailable: "Connection unavailable",
  },
  fr: {
    title: "Bureaux distants",
    logout: "Déconnexion",
    resources: "Ressources",
    desktops: "Bureaux",
    favorites: "Favoris",
    refresh: "Actualiser",
    refreshing: "Actualisation…",
    retry: "Réessayer",
    loading: "Chargement de vos bureaux…",
    signInTitle: "Accéder à vos bureaux",
    signInText: "Connectez-vous avec votre compte.",
    signInFailed: "La connexion a échoué. Réessayez.",
    signIn: "Se connecter",
    unassignedTitle: "Compte non reconnu",
    unassignedText: "Ce compte n’est pas reconnu. Contactez votre administrateur.",
    signInAgain: "Se reconnecter",
    errorTitle: "Catalogue indisponible",
    errorText: "Impossible de charger vos bureaux pour le moment.",
    interrupted: "Actualisation des états interrompue. Reconnexion en cours…",
    search: "Rechercher un bureau",
    clearSearch: "Effacer la recherche",
    availableOnly: "Disponibles uniquement",
    noResults: "Aucun résultat",
    clearFilters: "Effacer les filtres",
    noFavorites: "Aucun favori",
    noFavoritesText: "Utilisez l’étoile d’un bureau pour l’ajouter à vos favoris.",
    showDesktops: "Voir les bureaux",
    noDesktops: "Aucun bureau attribué",
    noDesktopsText: "Contactez votre administrateur pour obtenir l’accès à un bureau distant.",
    favoriteFor: (name) => `Favori pour ${name}`,
    addFavorite: "Ajouter aux favoris",
    removeFavorite: "Retirer des favoris",
    power: {
      running: "Allumé", stopped: "Éteint", paused: "En pause",
      starting: "Démarrage en cours", stopping: "Arrêt en cours", unknown: "État inconnu",
    },
    browser: "Navigateur",
    openInBrowser: (name) => `Ouvrir ${name} dans le navigateur`,
    native: "Application native",
    openInNative: (name) => `Ouvrir ${name} dans l’application native`,
    unavailable: "Connexion indisponible",
  },
};
const lang = (navigator.languages || [navigator.language]).map((l) => l.slice(0, 2).toLowerCase())
  .find((l) => l in WORDS) || "en";
const T = WORDS[lang];
document.documentElement.lang = lang;
document.title = T.title;

// ---------------------------------------------------------------------------------------------
// Icons: [width, height, path], as @patternfly/react-icons 6.7.0 (MIT) ships them.
// Font Awesome Free 5.15.4 by @fontawesome - https://fontawesome.com
// License - https://fontawesome.com/license/free (Icons: CC BY 4.0), licenses/FontAwesome-Free-5.txt
const ICONS = {
  "arrow-right": [448, 512, "M190.5 66.9l22.2-22.2c9.4-9.4 24.6-9.4 33.9 0L441 239c9.4 9.4 9.4 24.6 0 33.9L246.6 467.3c-9.4 9.4-24.6 9.4-33.9 0l-22.2-22.2c-9.5-9.5-9.3-25 .4-34.3L311.4 296H24c-13.3 0-24-10.7-24-24v-32c0-13.3 10.7-24 24-24h287.4L190.9 101.2c-9.8-9.3-10-24.8-.4-34.3z"],
  "check-circle": [512, 512, "M504 256c0 136.967-111.033 248-248 248S8 392.967 8 256 119.033 8 256 8s248 111.033 248 248zM227.314 387.314l184-184c6.248-6.248 6.248-16.379 0-22.627l-22.627-22.627c-6.248-6.249-16.379-6.249-22.628 0L216 308.118l-70.059-70.059c-6.248-6.248-16.379-6.248-22.628 0l-22.627 22.627c-6.248 6.248-6.248 16.379 0 22.627l104 104c6.249 6.249 16.379 6.249 22.628.001z"],
  "cube": [512, 512, "M239.1 6.3l-208 78c-18.7 7-31.1 25-31.1 45v225.1c0 18.2 10.3 34.8 26.5 42.9l208 104c13.5 6.8 29.4 6.8 42.9 0l208-104c16.3-8.1 26.5-24.8 26.5-42.9V129.3c0-20-12.4-37.9-31.1-44.9l-208-78C262 2.2 250 2.2 239.1 6.3zM256 68.4l192 72v1.1l-192 78-192-78v-1.1l192-72zm32 356V275.5l160-65v133.9l-160 80z"],
  "desktop": [576, 512, "M528 0H48C21.5 0 0 21.5 0 48v320c0 26.5 21.5 48 48 48h192l-16 48h-72c-13.3 0-24 10.7-24 24s10.7 24 24 24h272c13.3 0 24-10.7 24-24s-10.7-24-24-24h-72l-16-48h192c26.5 0 48-21.5 48-48V48c0-26.5-21.5-48-48-48zm-16 352H64V64h448v288z"],
  "exclamation-circle": [512, 512, "M504 256c0 136.997-111.043 248-248 248S8 392.997 8 256C8 119.083 119.043 8 256 8s248 111.083 248 248zm-248 50c-25.405 0-46 20.595-46 46s20.595 46 46 46 46-20.595 46-46-20.595-46-46-46zm-43.673-165.346l7.418 136c.347 6.364 5.609 11.346 11.982 11.346h48.546c6.373 0 11.635-4.982 11.982-11.346l7.418-136c.375-6.874-5.098-12.654-11.982-12.654h-63.383c-6.884 0-12.356 5.78-11.981 12.654z"],
  "minus-circle": [512, 512, "M256 8C119 8 8 119 8 256s111 248 248 248 248-111 248-248S393 8 256 8zM124 296c-6.6 0-12-5.4-12-12v-56c0-6.6 5.4-12 12-12h264c6.6 0 12 5.4 12 12v56c0 6.6-5.4 12-12 12H124z"],
  "outlined-question-circle": [512, 512, "M256 8C119.043 8 8 119.083 8 256c0 136.997 111.043 248 248 248s248-111.003 248-248C504 119.083 392.957 8 256 8zm0 448c-110.532 0-200-89.431-200-200 0-110.495 89.472-200 200-200 110.491 0 200 89.471 200 200 0 110.53-89.431 200-200 200zm107.244-255.2c0 67.052-72.421 68.084-72.421 92.863V300c0 6.627-5.373 12-12 12h-45.647c-6.627 0-12-5.373-12-12v-8.659c0-35.745 27.1-50.034 47.579-61.516 17.561-9.845 28.324-16.541 28.324-29.579 0-17.246-21.999-28.693-39.784-28.693-23.189 0-33.894 10.977-48.942 29.969-4.057 5.12-11.46 6.071-16.666 2.124l-27.824-21.098c-5.107-3.872-6.251-11.066-2.644-16.363C184.846 131.491 214.94 112 261.794 112c49.071 0 101.45 38.304 101.45 88.8zM298 368c0 23.159-18.841 42-42 42s-42-18.841-42-42 18.841-42 42-42 42 18.841 42 42z"],
  "outlined-star": [576, 512, "M528.1 171.5L382 150.2 316.7 17.8c-11.7-23.6-45.6-23.9-57.4 0L194 150.2 47.9 171.5c-26.2 3.8-36.7 36.1-17.7 54.6l105.7 103-25 145.5c-4.5 26.3 23.2 46 46.4 33.7L288 439.6l130.7 68.7c23.2 12.2 50.9-7.4 46.4-33.7l-25-145.5 105.7-103c19-18.5 8.5-50.8-17.7-54.6zM388.6 312.3l23.7 138.4L288 385.4l-124.3 65.3 23.7-138.4-100.6-98 139-20.2 62.2-126 62.2 126 139 20.2-100.6 98z"],
  "pause-circle": [512, 512, "M256 8C119 8 8 119 8 256s111 248 248 248 248-111 248-248S393 8 256 8zm-16 328c0 8.8-7.2 16-16 16h-48c-8.8 0-16-7.2-16-16V176c0-8.8 7.2-16 16-16h48c8.8 0 16 7.2 16 16v160zm112 0c0 8.8-7.2 16-16 16h-48c-8.8 0-16-7.2-16-16V176c0-8.8 7.2-16 16-16h48c8.8 0 16 7.2 16 16v160z"],
  "search": [512, 512, "M505 442.7L405.3 343c-4.5-4.5-10.6-7-17-7H372c27.6-35.3 44-79.7 44-128C416 93.1 322.9 0 208 0S0 93.1 0 208s93.1 208 208 208c48.3 0 92.7-16.4 128-44v16.3c0 6.4 2.5 12.5 7 17l99.7 99.7c9.4 9.4 24.6 9.4 33.9 0l28.3-28.3c9.4-9.4 9.4-24.6.1-34zM208 336c-70.7 0-128-57.2-128-128 0-70.7 57.2-128 128-128 70.7 0 128 57.2 128 128 0 70.7-57.2 128-128 128z"],
  "sign-in-alt": [512, 512, "M416 448h-84c-6.6 0-12-5.4-12-12v-40c0-6.6 5.4-12 12-12h84c17.7 0 32-14.3 32-32V160c0-17.7-14.3-32-32-32h-84c-6.6 0-12-5.4-12-12V76c0-6.6 5.4-12 12-12h84c53 0 96 43 96 96v192c0 53-43 96-96 96zm-47-201L201 79c-15-15-41-4.5-41 17v96H24c-13.3 0-24 10.7-24 24v96c0 13.3 10.7 24 24 24h136v96c0 21.5 26 32 41 17l168-168c9.3-9.4 9.3-24.6 0-34z"],
  "sign-out-alt": [512, 512, "M497 273L329 441c-15 15-41 4.5-41-17v-96H152c-13.3 0-24-10.7-24-24v-96c0-13.3 10.7-24 24-24h136V88c0-21.4 25.9-32 41-17l168 168c9.3 9.4 9.3 24.6 0 34zM192 436v-40c0-6.6-5.4-12-12-12H96c-17.7 0-32-14.3-32-32V160c0-17.7 14.3-32 32-32h84c6.6 0 12-5.4 12-12V76c0-6.6-5.4-12-12-12H96c-53 0-96 43-96 96v192c0 53 43 96 96 96h84c6.6 0 12-5.4 12-12z"],
  "star": [576, 512, "M259.3 17.8L194 150.2 47.9 171.5c-26.2 3.8-36.7 36.1-17.7 54.6l105.7 103-25 145.5c-4.5 26.3 23.2 46 46.4 33.7L288 439.6l130.7 68.7c23.2 12.2 50.9-7.4 46.4-33.7l-25-145.5 105.7-103c19-18.5 8.5-50.8-17.7-54.6L382 150.2 316.7 17.8c-11.7-23.6-45.6-23.9-57.4 0z"],
  "sync-alt": [512, 512, "M370.72 133.28C339.458 104.008 298.888 87.962 255.848 88c-77.458.068-144.328 53.178-162.791 126.85-1.344 5.363-6.122 9.15-11.651 9.15H24.103c-7.498 0-13.194-6.807-11.807-14.176C33.933 94.924 134.813 8 256 8c66.448 0 126.791 26.136 171.315 68.685L463.03 40.97C478.149 25.851 504 36.559 504 57.941V192c0 13.255-10.745 24-24 24H345.941c-21.382 0-32.09-25.851-16.971-40.971l41.75-41.749zM32 296h134.059c21.382 0 32.09 25.851 16.971 40.971l-41.75 41.75c31.262 29.273 71.835 45.319 114.876 45.28 77.418-.07 144.315-53.144 162.787-126.849 1.344-5.363 6.122-9.15 11.651-9.15h57.304c7.498 0 13.194 6.807 11.807 14.176C478.067 417.076 377.187 504 256 504c-66.448 0-126.791-26.136-171.315-68.685L48.97 471.03C33.851 486.149 8 475.441 8 454.059V320c0-13.255 10.745-24 24-24z"],
  "times": [352, 512, "M242.72 256l100.07-100.07c12.28-12.28 12.28-32.19 0-44.48l-22.24-22.24c-12.28-12.28-32.19-12.28-44.48 0L176 189.28 75.93 89.21c-12.28-12.28-32.19-12.28-44.48 0L9.21 111.45c-12.28 12.28-12.28 32.19 0 44.48L109.28 256 9.21 356.07c-12.28 12.28-12.28 32.19 0 44.48l22.24 22.24c12.28 12.28 32.2 12.28 44.48 0L176 322.72l100.07 100.07c12.28 12.28 32.2 12.28 44.48 0l22.24-22.24c12.28-12.28 12.28-32.19 0-44.48L242.72 256z"],
};
const SVG = "http://www.w3.org/2000/svg";

function icon(name) {
  const [width, height, d] = ICONS[name];
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "pf-v6-svg");
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("fill", "currentColor");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("d", d);
  svg.append(path);
  return svg;
}

for (const element of document.querySelectorAll("[data-icon]")) element.replaceChildren(icon(element.dataset.icon));
for (const element of document.querySelectorAll("[data-text]")) element.textContent = T[element.dataset.text];
for (const element of document.querySelectorAll("[data-label]")) element.setAttribute("aria-label", T[element.dataset.label]);
for (const element of document.querySelectorAll("[data-placeholder]")) element.placeholder = T[element.dataset.placeholder];

// A PatternFly button, as @patternfly/react-core writes it: a link when it has an href.
function button({ text, variant = "primary", start, end, href, disabled, label, onClick }) {
  const element = document.createElement(href ? "a" : "button");
  element.className = `pf-v6-c-button pf-m-${variant}`;
  if (href) element.href = href;
  else element.type = "button";
  if (disabled) element.disabled = true;
  if (label) element.setAttribute("aria-label", label);
  if (onClick) element.addEventListener("click", onClick);
  const part = (className, child) => {
    const span = document.createElement("span");
    span.className = className;
    span.append(child);
    return span;
  };
  if (start) element.append(part("pf-v6-c-button__icon pf-m-start", icon(start)));
  element.append(part("pf-v6-c-button__text", text));
  if (end) element.append(part("pf-v6-c-button__icon pf-m-end", icon(end)));
  return element;
}

// ---------------------------------------------------------------------------------------------
// Favorites, for this browser tab only.
const FAVORITES = "qdw-portal-favorites";

function readFavorites() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(FAVORITES) ?? "[]");
    if (Array.isArray(stored)) return new Set(stored.filter((value) => typeof value === "string"));
  } catch {
    // The portal still works with browser storage disabled.
  }
  return new Set();
}

function saveFavorites(favorites) {
  try {
    sessionStorage.setItem(FAVORITES, JSON.stringify([...favorites]));
  } catch {
    // Favorites stay in memory when this browser disables storage.
  }
}

// ---------------------------------------------------------------------------------------------
// The page's state. The search box holds the search itself.
const state = {
  vms: [],
  status: "loading", // loading, signin, unassigned, error, ready
  signedIn: false,
  view: "desktops", // desktops, favorites
  availableOnly: false,
  favorites: readFavorites(),
  refreshing: false,
  interrupted: false,
};

const normalize = (value) => value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase(lang);

const POWER = {
  running: "check-circle",
  stopped: "minus-circle",
  paused: "pause-circle",
  starting: "sync-alt",
  stopping: "sync-alt",
  unknown: "outlined-question-circle",
};

function card(desktop) {
  const favorite = state.favorites.has(desktop.id);
  const power = Object.hasOwn(POWER, desktop.power) ? desktop.power : "unknown";
  const name = String(desktop.name);
  const item = document.createElement("li");
  item.className = "portal-desktop";

  const visual = document.createElement("div");
  visual.className = "portal-desktop-visual";
  const mark = document.createElement("span");
  mark.className = "portal-desktop-icon";
  mark.append(icon("desktop"));
  const star = document.createElement("button");
  star.type = "button";
  star.className = "portal-favorite";
  star.dataset.focus = `favorite:${desktop.id}`;
  star.setAttribute("aria-label", T.favoriteFor(name));
  star.setAttribute("aria-pressed", String(favorite));
  star.title = favorite ? T.removeFavorite : T.addFavorite;
  star.append(icon(favorite ? "star" : "outlined-star"));
  star.addEventListener("click", () => toggleFavorite(desktop.id));
  visual.append(mark, star);

  const info = document.createElement("div");
  info.className = "portal-desktop-info";
  const title = document.createElement("h2");
  title.textContent = name;
  const status = document.createElement("p");
  status.className = "portal-desktop-status";
  status.dataset.power = power;
  status.append(icon(POWER[power]), T.power[power]);
  info.append(title, status);

  const action = document.createElement("div");
  action.className = "portal-desktop-action";
  if (desktop.ready) {
    const open = button({
      text: T.browser, end: "arrow-right", label: T.openInBrowser(name),
      href: `/portal/desktop/${encodeURIComponent(desktop.id)}/`,
    });
    open.target = "_blank";
    open.rel = "noopener noreferrer";
    open.dataset.focus = `open:${desktop.id}`;
    action.append(open);
    if (desktop.native_client) {
      const native = button({
        text: T.native, variant: "secondary", label: T.openInNative(name),
        href: `qdwc://connect?broker=${encodeURIComponent(location.origin)}&vm=${encodeURIComponent(desktop.id)}`,
      });
      native.dataset.focus = `native:${desktop.id}`;
      action.append(native);
    }
  } else {
    action.append(button({ text: T.unavailable, disabled: true }));
  }

  item.append(visual, info, action);
  return item;
}

// The message in place of the list: sign-in, errors and empty lists.
function showState(title, iconName, ...children) {
  const section = $("state");
  const mark = document.createElement("div");
  mark.className = "portal-state-icon";
  mark.append(icon(iconName));
  const heading = document.createElement("h2");
  heading.textContent = title;
  section.replaceChildren(mark, heading, ...children);
  section.hidden = false;
}

function paragraph(text, alert) {
  const p = document.createElement("p");
  p.textContent = text;
  if (alert) p.setAttribute("role", "alert");
  return p;
}

function render() {
  const { status, vms, view } = state;
  const ready = status === "ready";
  // A list redrawn under the user keeps the focus on the same control.
  const focused = document.activeElement?.dataset?.focus;

  $("logout").hidden = !state.signedIn;
  $("layout").className = ready ? "portal-layout" : "portal-layout portal-layout-simple";
  $("nav").hidden = !ready;
  $("loading").hidden = status !== "loading";
  $("state").hidden = true;
  $("interrupted").hidden = !ready || !state.interrupted;
  $("toolbar").hidden = true;
  $("desktops").hidden = true;

  const favorites = vms.filter(({ id }) => state.favorites.has(id));
  const heading = ready && view === "favorites" ? T.favorites : T.title;
  $("heading").textContent = heading;
  $("count-desktops").textContent = vms.length;
  $("count-favorites").textContent = favorites.length;
  for (const [id, name] of [["nav-desktops", "desktops"], ["nav-favorites", "favorites"]]) {
    if (view === name) $(id).setAttribute("aria-current", "page");
    else $(id).removeAttribute("aria-current");
  }
  $("refresh").hidden = !ready;
  $("refresh").disabled = state.refreshing;
  $("refresh-text").textContent = state.refreshing ? T.refreshing : T.refresh;

  if (status === "signin") {
    // The server sends a failed sign-in back here with ?login.
    const failed = new URLSearchParams(location.search).has("login");
    showState(T.signInTitle, "desktop",
      failed ? paragraph(T.signInFailed, true) : paragraph(T.signInText),
      button({ text: T.signIn, start: "sign-in-alt", href: "/auth/login" }));
  } else if (status === "unassigned") {
    showState(T.unassignedTitle, "exclamation-circle",
      paragraph(T.unassignedText, true),
      button({ text: T.signInAgain, variant: "secondary", href: "/auth/login" }));
  } else if (status === "error") {
    showState(T.errorTitle, "exclamation-circle",
      paragraph(T.errorText, true),
      button({
        text: state.refreshing ? T.refreshing : T.retry, variant: "secondary", start: "sync-alt",
        disabled: state.refreshing, onClick: refresh,
      }));
  } else if (ready) {
    const source = view === "favorites" ? favorites : vms;
    const query = normalize($("search").value.trim());
    const shown = source
      .filter((desktop) => (!state.availableOnly || desktop.ready) && normalize(String(desktop.name)).includes(query))
      .sort((a, b) => String(a.name).localeCompare(String(b.name), lang, { numeric: true }) || String(a.id).localeCompare(String(b.id)));
    $("toolbar").hidden = source.length === 0;
    $("search-utilities").hidden = $("search").value === "";
    $("available").checked = state.availableOnly;
    if (shown.length > 0) {
      $("desktops").setAttribute("aria-label", heading);
      $("desktops").replaceChildren(...shown.map(card));
      $("desktops").hidden = false;
    } else if (source.length > 0) {
      showState(T.noResults, "desktop", button({ text: T.clearFilters, variant: "secondary", onClick: clearFilters }));
    } else if (view === "favorites" && vms.length > 0) {
      showState(T.noFavorites, "outlined-star", paragraph(T.noFavoritesText),
        button({ text: T.showDesktops, variant: "secondary", onClick: () => changeView("desktops") }));
    } else {
      showState(T.noDesktops, "desktop", paragraph(T.noDesktopsText));
    }
  }

  if (focused && document.activeElement === document.body) {
    document.querySelector(`[data-focus="${CSS.escape(focused)}"]`)?.focus();
  }
}

// ---------------------------------------------------------------------------------------------
// The list, then its changes over a WebSocket; a lost socket loads the list again after 3 s.
let current;

function load(signal) {
  let socket;
  let timer;
  signal.addEventListener("abort", () => {
    clearTimeout(timer);
    socket?.close();
  });

  function show(machines) {
    state.vms = machines;
    state.signedIn = true;
    state.status = "ready";
  }

  function reconnect() {
    if (signal.aborted) return;
    state.interrupted = true;
    render();
    timer = setTimeout(once, 3000);
  }

  async function once() {
    try {
      const response = await fetch("/api/portal/vms", { signal, cache: "no-store" });
      if (signal.aborted) return;
      if (response.status === 401 || response.status === 403) {
        state.vms = [];
        state.signedIn = response.status === 403;
        state.status = response.status === 401 ? "signin" : "unassigned";
        return;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const machines = await response.json();
      if (signal.aborted) return;
      if (!Array.isArray(machines)) throw new Error("not a list");
      show(machines);

      const events = new URL("/api/portal/vms/events", location.origin);
      events.protocol = location.protocol === "https:" ? "wss:" : "ws:";
      const connection = new WebSocket(events);
      socket = connection;
      connection.onmessage = ({ data }) => {
        if (signal.aborted) return;
        try {
          const snapshot = JSON.parse(data);
          if (!Array.isArray(snapshot)) throw new Error("not a list");
          show(snapshot);
          state.interrupted = false;
          render();
        } catch {
          connection.close();
        }
      };
      connection.onclose = reconnect;
    } catch {
      if (signal.aborted) return;
      if (state.status !== "ready") state.status = "error";
      reconnect();
    } finally {
      if (!signal.aborted) {
        state.refreshing = false;
        render();
      }
    }
  }

  once();
}

function refresh() {
  current?.abort();
  current = new AbortController();
  state.refreshing = true;
  render();
  load(current.signal);
}

// ---------------------------------------------------------------------------------------------
function toggleFavorite(id) {
  if (state.favorites.has(id)) state.favorites.delete(id);
  else state.favorites.add(id);
  saveFavorites(state.favorites);
  render();
}

function clearFilters() {
  $("search").value = "";
  state.availableOnly = false;
  render();
}

function changeView(view) {
  state.view = view;
  clearFilters();
}

$("nav-desktops").addEventListener("click", () => changeView("desktops"));
$("nav-favorites").addEventListener("click", () => changeView("favorites"));
$("refresh").addEventListener("click", refresh);
$("search").addEventListener("input", render);
$("search-clear").addEventListener("click", () => {
  $("search").value = "";
  render();
  $("search").focus();
});
$("available").addEventListener("change", (event) => {
  state.availableOnly = event.target.checked;
  render();
});
// Signing out forgets the favorites, then shows the sign-in again.
$("logout").addEventListener("click", async () => {
  $("logout").disabled = true;
  saveFavorites(new Set());
  try {
    await fetch("/auth/logout", { method: "POST", cache: "no-store" });
  } catch {
    // The page loaded again shows whether the session is still there.
  } finally {
    location.assign("/portal/");
  }
});

render();
current = new AbortController();
load(current.signal);
