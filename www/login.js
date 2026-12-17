// SPDX-License-Identifier: MPL-2.0

// The sign-in of a server reached directly: a user and a password, posted to /auth/login, then
// the portal. A broker signs in its own way and does not serve this page.

import { fill, language } from "./ui.js";

const $ = (id) => document.getElementById(id);

const WORDS = {
  en: {
    title: "Sign in",
    user: "User",
    password: "Password",
    signIn: "Sign in",
    signingIn: "Signing in…",
    wrongPassword: "Wrong user or password.",
    unavailable: "Sign-in is unavailable right now. Try again later.",
  },
  fr: {
    title: "Connexion",
    user: "Utilisateur",
    password: "Mot de passe",
    signIn: "Se connecter",
    signingIn: "Connexion…",
    wrongPassword: "Utilisateur ou mot de passe incorrect.",
    unavailable: "La connexion est indisponible pour le moment. Réessayez plus tard.",
  },
};
const T = WORDS[language(WORDS)];
document.title = T.title;
fill(T);

const PORTAL = "/portal/";

function busy(on) {
  $("submit").disabled = on;
  $("submit-text").textContent = on ? T.signingIn : T.signIn;
}

function fail(text, wrong) {
  $("error-text").textContent = text;
  $("error").hidden = false;
  for (const id of ["user", "password"]) $(id).setAttribute("aria-invalid", String(wrong));
  if (wrong) {
    $("password").value = "";
    $("password").focus();
  }
}

// The policy forbids the form's own submission (form-action 'none'): the script posts it.
$("form").addEventListener("submit", async (event) => {
  event.preventDefault();
  busy(true);
  try {
    const response = await fetch("/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ user: $("user").value, password: $("password").value }),
      cache: "no-store",
    });
    if (response.ok) {
      location.assign(PORTAL);
      return;
    }
    fail(response.status === 401 ? T.wrongPassword : T.unavailable, response.status === 401);
  } catch {
    fail(T.unavailable, false);
  }
  busy(false);
});

busy(false);
$("user").focus();

// Already signed in: straight to the portal.
fetch("/auth/session", { cache: "no-store" })
  .then((response) => {
    if (response.ok) location.replace(PORTAL);
  })
  .catch(() => {});
