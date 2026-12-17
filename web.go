// SPDX-License-Identifier: MPL-2.0

// Package qdwweb is the console page of qemu-dbus-webrtc, for a connection broker written in Go:
// the same files as the Rust crate of this repository, embedded at build time, so that a broker
// serves the page of the version it depends on, rather than one a host sends it.
//
// The page is the static files of www/, served next to each other under the VM's path, with no
// inline script or style: serve them with the Policy header, as the server does.
package qdwweb

import (
	"embed"
	"io/fs"
	"path"
	"slices"
	"strings"
)

// A File is a file of the page.
type File struct {
	// Path is relative to the VM's page, without a leading "/": "index.html".
	Path string
	// ContentType is its media type, with its charset for text.
	ContentType string
	// Content is the file's bytes (a Go string holds any bytes).
	Content string
}

var (
	// Every file of www/ but names starting with "." or "_", as the crate's build.rs lists them.
	//go:embed www
	www embed.FS
	//go:embed types.txt
	typesText string
	//go:embed policy.txt
	policy string
)

// The page's files: index.html first, then by path, the order of the Rust crate's FILES.
var files = load()

func load() []File {
	types := map[string]string{}
	for _, line := range strings.Split(typesText, "\n") {
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		extension, mediaType, ok := strings.Cut(line, " ")
		if !ok {
			panic("types.txt: " + line)
		}
		types[extension] = mediaType
	}
	root, err := fs.Sub(www, "www")
	if err != nil {
		panic(err)
	}
	var out []File
	err = fs.WalkDir(root, ".", func(name string, entry fs.DirEntry, err error) error {
		if err != nil || entry.IsDir() {
			return err
		}
		mediaType, ok := types[strings.TrimPrefix(path.Ext(name), ".")]
		if !ok {
			panic("www/" + name + ": no media type in types.txt")
		}
		content, err := fs.ReadFile(root, name)
		if err != nil {
			return err
		}
		out = append(out, File{Path: name, ContentType: mediaType, Content: string(content)})
		return nil
	})
	if err != nil {
		panic(err)
	}
	slices.SortFunc(out, func(a, b File) int {
		if (a.Path == "index.html") != (b.Path == "index.html") {
			if a.Path == "index.html" {
				return -1
			}
			return 1
		}
		return strings.Compare(a.Path, b.Path)
	})
	if len(out) == 0 || out[0].Path != "index.html" {
		panic("www/index.html")
	}
	return out
}

// Files returns the page's files, its HTML first, then the others by path.
func Files() []File {
	return slices.Clone(files)
}

// Lookup returns a file of the page by its path: "" is its HTML.
func Lookup(name string) (File, bool) {
	if name == "" {
		name = "index.html"
	}
	for _, f := range files {
		if f.Path == name {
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
