// SPDX-License-Identifier: MPL-2.0

// Package qdwweb is the console page of qemu-dbus-webrtc, for a connection broker written in Go:
// the same files as the Rust crate of this repository, embedded at build time, so that a broker
// serves the page of the version it depends on, rather than one a host sends it.
//
// The page is static files, served next to each other under the VM's path, with no inline
// script or style: serve them with the Policy header, as the server does.
package qdwweb

import (
	_ "embed"
	"slices"
)

// A File is a file of the page.
type File struct {
	// Path is relative to the VM's page, without a leading "/": "index.html".
	Path string
	// ContentType is its media type, with its charset.
	ContentType string
	Content     string
}

var (
	//go:embed index.html
	indexHTML string
	//go:embed app.js
	appJS string
	//go:embed app.css
	appCSS string
	//go:embed policy.txt
	policy string
)

// The page's files, its HTML first: the order of the Rust crate's FILES.
var files = []File{
	{Path: "index.html", ContentType: "text/html; charset=utf-8", Content: indexHTML},
	{Path: "app.js", ContentType: "text/javascript; charset=utf-8", Content: appJS},
	{Path: "app.css", ContentType: "text/css; charset=utf-8", Content: appCSS},
}

// Files returns the page's files, its HTML first.
func Files() []File {
	return slices.Clone(files)
}

// Lookup returns a file of the page by its path: "" is its HTML.
func Lookup(path string) (File, bool) {
	if path == "" {
		path = "index.html"
	}
	for _, f := range files {
		if f.Path == path {
			return f, true
		}
	}
	return File{}, false
}

// Policy returns the page's Content Security Policy, the value of the header to serve every file
// with: its own script and style only, the guest pointer's images as data URLs, connections to
// its own origin only (the signalling WebSocket), and no framing. The Rust crate's POLICY.
func Policy() string {
	return policy
}
