// SPDX-License-Identifier: MPL-2.0

package qdwweb

import (
	"os"
	"regexp"
	"strings"
	"testing"
)

// The Go package serves the files the Rust crate serves, in its order, with its media types.
func TestSameFilesAsTheCrate(t *testing.T) {
	source, err := os.ReadFile("src/lib.rs")
	if err != nil {
		t.Fatal(err)
	}
	entry := regexp.MustCompile(`path: "([^"]+)",\s*content_type: "([^"]+)",\s*content: include_str!\("\.\./([^"]+)"\)`)
	var crate []File
	for _, m := range entry.FindAllStringSubmatch(string(source), -1) {
		if m[1] != m[3] {
			t.Fatalf("the crate serves %s as %s", m[3], m[1])
		}
		crate = append(crate, File{Path: m[1], ContentType: m[2]})
	}
	got := Files()
	if len(crate) == 0 || len(got) != len(crate) {
		t.Fatalf("%d files here, %d in the crate", len(got), len(crate))
	}
	for i, f := range got {
		if f.Path != crate[i].Path || f.ContentType != crate[i].ContentType {
			t.Errorf("file %d: %s %s here, %s %s in the crate", i, f.Path, f.ContentType, crate[i].Path, crate[i].ContentType)
		}
		if f.Content == "" {
			t.Errorf("%s is empty", f.Path)
		}
	}
}

func TestLookup(t *testing.T) {
	html, ok := Lookup("")
	if !ok || html.Path != "index.html" {
		t.Fatalf(`Lookup("") = %v, %v`, html.Path, ok)
	}
	if f, ok := Lookup("app.js"); !ok || f.ContentType != "text/javascript; charset=utf-8" {
		t.Fatalf("app.js: %v, %v", f, ok)
	}
	for _, path := range []string{"policy.txt", "web.go", "/index.html", "../index.html"} {
		if _, ok := Lookup(path); ok {
			t.Errorf("%q is served", path)
		}
	}
}

// Files gives a copy: a caller that changes it changes nothing here.
func TestFilesIsACopy(t *testing.T) {
	Files()[0].Content = ""
	if html, _ := Lookup(""); html.Content == "" {
		t.Fatal("the page's HTML was changed through Files")
	}
}

// A header's value: one line, no edge spaces.
func TestPolicyIsOneLine(t *testing.T) {
	p := Policy()
	if p == "" || strings.ContainsAny(p, "\r\n") || p != strings.TrimSpace(p) {
		t.Fatalf("policy %q", p)
	}
	if !strings.HasPrefix(p, "default-src 'none';") || !strings.Contains(p, "frame-ancestors 'none'") {
		t.Fatalf("policy %q", p)
	}
}
