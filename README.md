# qdw-web

![CodeRabbit Pull Request Reviews](https://img.shields.io/coderabbit/prs/github/ameleo/qdw-web?utm_source=oss&utm_medium=github&utm_campaign=ameleo%2Fqdw-web&labelColor=171717&color=FF570A&link=https%3A%2F%2Fcoderabbit.ai&label=CodeRabbit+Reviews)

The browser console of [qemu-dbus-webrtc](https://github.com/ameleo/qemu-dbus-webrtc): the page a
user opens to see and use a VM, served by the qemu-dbus-webrtc server itself (direct access) or by
a connection broker.

The page is the static files of `www/` (`index.html`, `app.js`, `app.css`), with no build step
and no dependency. Every file there is served, but names starting with "." or "_"; its media type
comes from its extension in `types.txt`. It runs its own script and style only, under a fixed Content Security Policy
(`policy.txt`) that whoever serves it sends with every file.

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

## Compatibility

The page speaks the signalling of qemu-dbus-webrtc (`qdw.v1`, `crates/protocol/proto/qdw.proto`
in the server's repository). Within `qdw.v1`, messages only gain fields, which older peers
ignore. Each release says in [CHANGELOG.md](CHANGELOG.md) the server version it needs at least:
a broker serving this page must run with hosts that recent.

## License

[Mozilla Public License 2.0](LICENSE).
