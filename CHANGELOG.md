# Changelog

## 0.3.0 — 2026-12-17

The native client's link comes from whoever serves the portal.

### Added

- **`native_url`**: each desktop may give the link that opens it in the native client, which the
  portal's "Native app" button follows, a `qdwc:` link only. A broker gives
  `qdwc://connect?broker=…`, a server reached directly `qdwc://connect?server=…`: the portal
  no longer needs to know which serves it. `native_client: true` is still understood when
  `native_url` is absent, with the broker's link as before.

Needs qemu-dbus-webrtc 0.9.0 or later for the signalling. A broker that sends `native_client`
keeps its button as in 0.2.0.

## 0.2.0 — 2026-12-17

The desktop portal and the sign-in page of a server reached directly, beside the console.

### Added

- **The desktop portal** (`portal.html`, `portal.js`, `portal.css`): the desktops the signed-in
  user may open, their state kept live over a WebSocket, with search, an "available only" filter
  and favorites for the browser tab; in English and French. It is the broker's portal, written
  without a framework on PatternFly's own markup and style, so that the server reached directly
  and a broker serve the same page. Its pages share their icons, buttons and language in a
  module (`ui.js`).
- **The sign-in page of a server reached directly** (`login.html`, `login.js`): a user and a
  password, posted as JSON to `/auth/login`, then the portal; a user already signed in goes
  straight to the portal.
- **The portal's contract** in the README: the routes whoever serves the portal answers, the
  desktops' JSON, the session's cookie and the checks on `Origin`.
- **The portal shows who is signed in**, from `/auth/session`.
- **PatternFly 6.7.0 and the Red Hat fonts** under `www/patternfly/`, with their licenses and
  that of the Font Awesome icons in `licenses/`.

### Changed

- **The console is a module that imports `ui.js`**, as the portal and the sign-in page do: the
  three pages pick their language by one rule. Whoever serves the console serves `ui.js` beside
  `app.js`.
- **The policy allows the page's own fonts** (`font-src 'self'`).
- **The served files are those of `www/`**, listed at build time by both packages: every file
  there, in subdirectories too, but names starting with "." or "_", `index.html` first, then by
  path; each one's media type comes from its extension in `types.txt`, and an unknown extension
  fails the build. The page can now have fonts and images.
- **The Rust crate's file contents are bytes** (`content: &'static [u8]`), and `FILES` is a slice
  (`&'static [File]`): a breaking change for the server. The Go package keeps `Content` as a
  string, which holds any bytes.
- **The signalling follows the page's scheme**: WSS from an HTTPS page, as before, and WS from a
  page served in HTTP, so that a broker developed on this machine no longer rewrites `app.js`.

Needs qemu-dbus-webrtc 0.9.0 or later for the signalling. A server or a broker that serves the
pages itself serves `ui.js` too, and the portal's routes (README).

## 0.1.0 — 2026-12-17

The console page of qemu-dbus-webrtc 0.9.0, moved from its `crates/web` with its history, as a
repository of its own that the server and a connection broker both depend on.

### Added

- **A Go package** (`github.com/ameleo/qdw-web`) embedding the same files, for brokers written in
  Go: `Files`, `Lookup` and `Policy`, the Rust crate's `FILES`, `file` and `POLICY`.
- **`policy.txt`**: the Content Security Policy, one text for both packages.

Needs qemu-dbus-webrtc 0.9.0 or later.
