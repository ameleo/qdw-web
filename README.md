# qdw-web

![CodeRabbit Pull Request Reviews](https://img.shields.io/coderabbit/prs/github/ameleo/qdw-web?utm_source=oss&utm_medium=github&utm_campaign=ameleo%2Fqdw-web&labelColor=171717&color=FF570A&link=https%3A%2F%2Fcoderabbit.ai&label=CodeRabbit+Reviews)

The browser pages of [qemu-dbus-webrtc](https://github.com/ameleo/qemu-dbus-webrtc), served by
the qemu-dbus-webrtc server itself (direct access) or by a connection broker:

- the console (`index.html`, `app.js`, `app.css`): the page a user opens to see and use a VM;
- the portal (`portal.html`, `portal.js`, `portal.css`): the desktops the user may open, the same
  page in both cases, only signing in differs.

They are the static files of `www/`, with no build step. Every file there is served, but names
starting with "." or "_"; its media type comes from its extension in `types.txt`. The pages run
their own script and style only, under a fixed Content Security Policy (`policy.txt`) that whoever
serves them sends with every file.

## Use

Both packages embed the same files at build time, so a server or a broker serves the page of the
version it depends on.

Rust (the qemu-dbus-webrtc server):

```toml
qdw-web = { git = "https://github.com/ameleo/qdw-web", tag = "v0.1.0" }
```

```rust
let file = qdw_web::file(path)?;   // "" is index.html
// serve file.content (bytes) as file.content_type, with qdw_web::POLICY as Content-Security-Policy
```

Go (a connection broker):

```sh
go get github.com/ameleo/qdw-web@v0.1.0
```

```go
import qdwweb "github.com/ameleo/qdw-web"

f, ok := qdwweb.Lookup(path) // "" is index.html
// serve f.Content as f.ContentType, with qdwweb.Policy() as Content-Security-Policy
```

Serve every file with the policy, and with `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff` and `Referrer-Policy: no-referrer`, as the server does.

## Portal

Whoever serves the portal answers these routes, on the origin that serves the page:

| Route | Answer |
|---|---|
| `GET /portal/` | `portal.html`; `/portal/<file>` the other files of `www/` |
| `GET /portal/desktop/<vm>/` | the console (`index.html`) for that VM; its files and `signal` below it |
| `GET /api/portal/vms` | `200` and a JSON array of desktops; `401` when nobody is signed in; `403` when the account has no place here |
| `GET /api/portal/vms/events` | a WebSocket; each message is the whole array again, when it changes |
| `GET /auth/login` | the sign-in, which comes back to `/portal/`, or to `/portal/?login` when it failed |
| `POST /auth/logout` | ends the session; the page then loads `/portal/` again |

A desktop is `{"id": "…", "name": "…", "ready": true, "power": "running", "native_client": true}`:
`ready` when it can be opened now, `power` one of `running`, `stopped`, `paused`, `starting`,
`stopping` or `unknown` (missing is `unknown`), and `native_client` when the native client may
open it too, by `qdwc://connect?broker=<origin>&vm=<id>`.

The portal uses PatternFly 6.7.0 (MIT): its base style sheet without Font Awesome, the Button,
TextInputGroup and Spinner components, and the Red Hat fonts (SIL OFL 1.1), under
`www/patternfly/` as published; its icons are Font Awesome Free 5.15.4 paths (CC BY 4.0) as
`@patternfly/react-icons` ships them. Their licenses are in `licenses/`.

## Compatibility

The page speaks the signalling of qemu-dbus-webrtc (`qdw.v1`, `crates/protocol/proto/qdw.proto`
in the server's repository). Within `qdw.v1`, messages only gain fields, which older peers
ignore. Each release says in [CHANGELOG.md](CHANGELOG.md) the server version it needs at least:
a broker serving this page must run with hosts that recent.

## License

[Mozilla Public License 2.0](LICENSE).
