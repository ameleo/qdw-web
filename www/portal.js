// SPDX-License-Identifier: MPL-2.0

// The desktop portal: the desktops the signed-in user may open, with their state kept live.
// The same page serves a broker and a server reached directly; only how one signs in differs,
// and that stays behind /auth/login.

import { button, fill, icon, language } from "./ui.js";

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
const lang = language(WORDS);
const T = WORDS[lang];
document.title = T.title;

fill(T);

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
  user: "", // the signed-in user's name, from /auth/session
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
    const link = nativeLink(desktop);
    if (link) {
      const native = button({ text: T.native, variant: "secondary", label: T.openInNative(name), href: link });
      native.dataset.focus = `native:${desktop.id}`;
      action.append(native);
    }
  } else {
    action.append(button({ text: T.unavailable, disabled: true }));
  }

  item.append(visual, info, action);
  return item;
}

// The native client's link to `desktop`, if it may open it: the one whoever serves the portal
// gives (`native_url`), a qdwc: link only; or, from a broker that only says the client may
// (`native_client`, before 0.3.0), the broker's own link.
function nativeLink(desktop) {
  if (typeof desktop.native_url === "string") {
    return /^qdwc:\/\//i.test(desktop.native_url) ? desktop.native_url : null;
  }
  if (desktop.native_client === true) {
    return `qdwc://connect?broker=${encodeURIComponent(location.origin)}&vm=${encodeURIComponent(desktop.id)}`;
  }
  return null;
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
  $("user").hidden = !state.signedIn || !state.user;
  $("user").textContent = state.user;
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

// Who is signed in, for the header.
fetch("/auth/session", { cache: "no-store" })
  .then((response) => (response.ok ? response.json() : null))
  .then((session) => {
    if (typeof session?.name === "string") {
      state.user = session.name;
      render();
    }
  })
  .catch(() => {});
