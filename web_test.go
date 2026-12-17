// SPDX-License-Identifier: MPL-2.0

package qdwweb

import (
	"io/fs"
	"os"
	"path"
	"strings"
	"testing"
)

// Every file of www/ on disk, but names starting with "." or "_" (the rule of //go:embed and
// of the crate's build.rs), index.html first, then by path, each with its media type.
func TestTheFiles(t *testing.T) {
	var want []string
	err := fs.WalkDir(os.DirFS("www"), ".", func(name string, entry fs.DirEntry, err error) error {
		if err != nil {
			return err
		}
		base := path.Base(name)
		if name != "." && (strings.HasPrefix(base, ".") || strings.HasPrefix(base, "_")) {
			if entry.IsDir() {
				return fs.SkipDir
			}
			return nil
		}
		if !entry.IsDir() {
			want = append(want, name)
		}
		return nil
	})
	if err != nil {
		t.Fatal(err)
	}
	got := Files()
	if len(got) != len(want) || got[0].Path != "index.html" {
		t.Fatalf("%d files, %d in www/, the first %s", len(got), len(want), got[0].Path)
	}
	for i := 2; i < len(got); i++ {
		if got[i-1].Path >= got[i].Path {
			t.Errorf("%s before %s", got[i-1].Path, got[i].Path)
		}
	}
	for _, name := range want {
		if f, ok := Lookup(name); !ok || f.ContentType == "" || f.Content == "" {
			t.Errorf("www/%s: %v, %v", name, f.ContentType, ok)
		}
	}
	for name, mediaType := range map[string]string{
		"index.html": "text/html; charset=utf-8",
		"app.js":     "text/javascript; charset=utf-8",
		"app.css":    "text/css; charset=utf-8",
	} {
		if f, _ := Lookup(name); f.ContentType != mediaType {
			t.Errorf("%s: %q", name, f.ContentType)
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
	for _, path := range []string{"policy.txt", "types.txt", "www/app.js", "web.go", "/index.html", "../index.html"} {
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
