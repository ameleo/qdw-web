# Changelog

## Unreleased

### Changed

- **The signalling follows the page's scheme**: WSS from an HTTPS page, as before, and WS from a
  page served in HTTP, so that a broker developed on this machine no longer rewrites `app.js`.

## 0.1.0 — 2026-12-17

The console page of qemu-dbus-webrtc 0.9.0, moved from its `crates/web` with its history, as a
repository of its own that the server and a connection broker both depend on.

### Added

- **A Go package** (`github.com/ameleo/qdw-web`) embedding the same files, for brokers written in
  Go: `Files`, `Lookup` and `Policy`, the Rust crate's `FILES`, `file` and `POLICY`.
- **`policy.txt`**: the Content Security Policy, one text for both packages.

Needs qemu-dbus-webrtc 0.9.0 or later.
