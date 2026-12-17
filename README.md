# qdw-web

![CodeRabbit Pull Request Reviews](https://img.shields.io/coderabbit/prs/github/ameleo/qdw-web?utm_source=oss&utm_medium=github&utm_campaign=ameleo%2Fqdw-web&labelColor=171717&color=FF570A&link=https%3A%2F%2Fcoderabbit.ai&label=CodeRabbit+Reviews)

The browser pages of [qemu-dbus-webrtc](https://github.com/ameleo/qemu-dbus-webrtc), served by
the qemu-dbus-webrtc server itself (direct access) or by a connection broker:

- the console (`index.html`, `app.js`, `app.css`): the page a user opens to see and use a VM;
- the portal (`portal.html`, `portal.js`, `portal.css`): the desktops the user may open, the same
  page in both cases, only signing in differs;
- the sign-in page of a server reached directly (`login.html`, `login.js`).

They are the static files of `www/`, with no build step. Every file there is served, but names
starting with "." or "_"; its media type comes from its extension in `types.txt`. The pages run
their own script and style only, under a fixed Content Security Policy (`policy.txt`) that whoever
serves them sends with every file.

## Use

Both packages embed the same files at build time, so a server or a broker serves the page of the
version it depends on.

Rust (the qemu-dbus-webrtc server):

```toml
qdw-web = { git = "https://github.com/ameleo/qdw-web", tag = "v0.2.0" }
```

```rust
let file = qdw_web::file(path)?;   // "" is index.html
// serve file.content (bytes) as file.content_type, with qdw_web::POLICY as Content-Security-Policy
```

Go (a connection broker):

```sh
go get github.com/ameleo/qdw-web@v0.2.0
```

```go
import qdwweb "github.com/ameleo/qdw-web"

f, ok := qdwweb.Lookup(path) // "" is index.html
// serve f.Content as f.ContentType, with qdwweb.Policy() as Content-Security-Policy
```

Serve every file with the policy, and with `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`, as the server does.

## Portal

The portal (`portal.html`) is the same page whoever serves it; only signing in differs. A broker
signs users in its own way (OpenID Connect, say); a server reached directly serves the sign-in
page of this repository (`login.html`), a user and a password.

### Contract

Whoever serves the portal answers these routes, on the origin that serves the page. They change
only in a release that says so in [CHANGELOG.md](CHANGELOG.md).

| Route | Answer |
|---|---|
| `GET /portal/` | `portal.html` |
| `GET /portal/<file>` | the other files of `www/` |
| `GET /portal/desktop/<vm>/` | the console (`index.html`) for that VM; its files and its signalling (`…/signal`, a WebSocket) below it |
| `GET /api/portal/vms` | `200` and the desktops, a JSON array; `401` when nobody is signed in; `403` when the account has no place here |
| `GET /api/portal/vms/events` | a WebSocket; each text message is the whole array again, when it changes |
| `GET /auth/session` | `200` and `{"name": "…"}`, the signed-in user's name as the header shows it; `401` when nobody is signed in |
| `GET /auth/login` | the sign-in; it comes back to `/portal/` once signed in, or to `/portal/?login` when it failed. A server reached directly answers with a redirection to `/portal/login.html` |
| `POST /auth/login` | a server reached directly only: `{"user": "…", "password": "…"}` as `application/json`; `204` and the session's cookie when they are right, `401` when they are not or the user must wait (the same answer, which tells nothing more) |
| `POST /auth/logout` | ends the session: `204`, or a redirection; the page then loads `/portal/` again |

A desktop is `{"id": "…", "name": "…", "ready": true, "power": "running", "native_url": "qdwc://…"}`:
`ready` when it can be opened now, `power` one of `running`, `stopped`, `paused`, `starting`,
`stopping` or `unknown` (missing is `unknown`), and `native_url`, when the native client may open
it too, the link that opens it there: `qdwc://connect?broker=<origin>&vm=<id>` from a broker,
`qdwc://connect?server=<origin>&vm=<id>` from a server reached directly. The portal shows a
`qdwc:` link only. `native_client: true`, which said the same before 0.3.0 with the broker's link
left to the portal, is still understood when `native_url` is absent.

The session is a cookie the pages never read: `HttpOnly`, `Secure`, `SameSite=Strict`, `Path=/`
(a `__Host-` name fits). The pages send their requests from their own origin and never cross
origins, so whoever serves them refuses a `POST` and a WebSocket whose `Origin` is not its own,
and answers the API (`/api/…`, `/auth/…`) with `Cache-Control: no-store`.

### Third-party files

The portal uses PatternFly 6.7.0 (MIT): its base style sheet without Font Awesome, the Button,
TextInputGroup, Spinner, Form, FormControl and HelperText components, and the Red Hat fonts (SIL OFL 1.1), under
`www/patternfly/` as published; its icons are Font Awesome Free 5.15.4 paths (CC BY 4.0) as
`@patternfly/react-icons` ships them. Their licenses are in `licenses/`.

## Compatibility

The page speaks the signalling of qemu-dbus-webrtc (`qdw.v1`, `crates/protocol/proto/qdw.proto`
in the server's repository). Within `qdw.v1`, messages only gain fields, which older peers
ignore. Each release says in [CHANGELOG.md](CHANGELOG.md) the server version it needs at least:
a broker serving this page must run with hosts that recent.

## License

[Mozilla Public License 2.0](LICENSE).
