// SPDX-License-Identifier: MPL-2.0

//! The console page of qemu-dbus-webrtc: the server serves it to its viewers, and a connection
//! broker serves this same page, from the version it depends on, rather than one a host sends it.
//! This crate and the Go package of the same repository embed the same files.
//!
//! The page is the static files of `www/`, served next to each other under the VM's path
//! (`/vm/<uuid>/`), with no inline script or style: its Content Security Policy, `POLICY`, is the
//! same whatever the version.

/// A file of the page.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct File {
    /// Relative to the VM's page, without a leading "/": "index.html".
    pub path: &'static str,
    /// Its media type, with its charset for text.
    pub content_type: &'static str,
    pub content: &'static [u8],
}

/// The page's files: those of `www/` (but names starting with "." or "_"), `index.html` first,
/// then by path. The Go package serves the same, in the same order.
pub static FILES: &[File] = include!(concat!(env!("OUT_DIR"), "/files.rs"));

/// The page's Content Security Policy: its own script and style only, the guest pointer's
/// images as data URLs, connections to its own origin only (the signalling WebSocket), and no
/// framing. The same text as the Go package's `Policy`, both from `policy.txt`.
pub const POLICY: &str = include_str!("../policy.txt");

/// A file of the page by its path: "" is its HTML.
pub fn file(path: &str) -> Option<&'static File> {
    let path = if path.is_empty() { "index.html" } else { path };
    FILES.iter().find(|file| file.path == path)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The HTML's elements: each tag's name and attributes, lowercase names, values unquoted.
    fn tags(html: &str) -> Vec<(String, Vec<(String, String)>)> {
        let mut tags = Vec::new();
        let mut rest = html;
        while let Some(start) = rest.find('<') {
            rest = &rest[start + 1..];
            if let Some(comment) = rest.strip_prefix("!--") {
                rest = comment.split_once("-->").map_or("", |(_, after)| after);
                continue;
            }
            if !rest.starts_with(|c: char| c.is_ascii_alphabetic()) {
                continue;
            }
            let end = rest
                .find(|c: char| c.is_whitespace() || c == '>' || c == '/')
                .unwrap_or(rest.len());
            let name = rest[..end].to_ascii_lowercase();
            rest = &rest[end..];
            let mut attributes = Vec::new();
            loop {
                rest = rest.trim_start_matches(|c: char| c.is_whitespace() || c == '/');
                if rest.is_empty() || rest.starts_with('>') {
                    break;
                }
                let end = rest
                    .find(|c: char| c.is_whitespace() || c == '=' || c == '>' || c == '/')
                    .unwrap_or(rest.len());
                let attribute = rest[..end].to_ascii_lowercase();
                rest = rest[end..].trim_start();
                let mut value = String::new();
                if let Some(after) = rest.strip_prefix('=') {
                    let after = after.trim_start();
                    let (text, left) = match after.chars().next() {
                        Some(quote @ ('"' | '\'')) => {
                            after[1..].split_once(quote).unwrap_or((&after[1..], ""))
                        }
                        _ => after.split_at(
                            after
                                .find(|c: char| c.is_whitespace() || c == '>')
                                .unwrap_or(after.len()),
                        ),
                    };
                    value = text.to_owned();
                    rest = left;
                }
                attributes.push((attribute, value));
            }
            tags.push((name, attributes));
        }
        tags
    }

    /// The text of every file with the given extension, with its path.
    fn texts(extension: &str) -> Vec<(&'static str, &'static str)> {
        let texts: Vec<_> = FILES
            .iter()
            .filter(|f| f.path.ends_with(extension))
            .map(|f| (f.path, std::str::from_utf8(f.content).unwrap()))
            .collect();
        assert!(!texts.is_empty(), "no {extension} file");
        texts
    }

    /// Inline script or style would need the policy to name them: none is allowed, nor event
    /// handler or style attributes, wherever they are written, in any page.
    #[test]
    fn no_inline_script_or_style() {
        for (page, html) in texts(".html") {
            let elements = tags(html);
            assert!(elements.iter().all(|(name, _)| name != "style"), "{page}");
            for (name, attributes) in &elements {
                for (attribute, _) in attributes {
                    assert!(
                        attribute != "style" && !attribute.starts_with("on"),
                        "{page}: <{name} {attribute}=…>"
                    );
                }
            }
            // Each script is a file: its element is empty.
            let mut rest = html;
            while let Some(start) = rest.find("<script") {
                let element = &rest[start..];
                let open = element.find('>').unwrap() + 1;
                assert!(
                    element[open..].starts_with("</script>"),
                    "{page}: an inline script"
                );
                assert!(
                    element[..open].contains(" src="),
                    "{page}: a script without src"
                );
                rest = &element[open..];
            }
        }
        // The parser sees through any whitespace.
        let sample = tags("<div\n  onclick=\"x()\"\tstyle='a'>");
        assert_eq!(sample[0].1[0].0, "onclick");
        assert_eq!(sample[0].1[1], ("style".into(), "a".into()));
    }

    /// Every file a page refers to is one of the files; a link (`<a href>`) leads to a page of
    /// the same site, a path from its root, never another origin.
    #[test]
    fn every_file_the_html_names() {
        let mut pages = Vec::new();
        for (page, html) in texts(".html") {
            let mut named = Vec::new();
            for (name, attributes) in tags(html) {
                for (attribute, value) in attributes {
                    if name == "a" && attribute == "href" {
                        assert!(same_site(&value), "{page}: a link out of the site: {value}");
                    } else if attribute == "src" || attribute == "href" {
                        assert!(file(&value).is_some(), "{page}: {value}");
                        named.push(value);
                    }
                }
            }
            named.sort();
            pages.push((page, named));
        }
        let style = |name: &str| format!("patternfly/{name}.css");
        assert_eq!(
            pages,
            [
                ("index.html", vec!["app.css".into(), "app.js".into()]),
                (
                    "login.html",
                    vec![
                        "login.js".into(),
                        style("base"),
                        style("button"),
                        style("form-control"),
                        style("form"),
                        style("helper-text"),
                        "portal.css".into(),
                    ]
                ),
                (
                    "portal.html",
                    vec![
                        style("base"),
                        style("button"),
                        style("spinner"),
                        style("text-input-group"),
                        "portal.css".into(),
                        "portal.js".into(),
                    ]
                ),
            ]
        );
        assert!(file("../index.html").is_none());
    }

    /// Every module a script imports (`from "./…"`) is one of the files, beside it.
    #[test]
    fn every_module_a_script_imports() {
        let mut imported = Vec::new();
        for (script, js) in texts(".js") {
            for part in js.split(" from \"").skip(1) {
                let target = &part[..part.find('"').unwrap()];
                let name = target
                    .strip_prefix("./")
                    .unwrap_or_else(|| panic!("{script}: {target}"));
                assert!(file(name).is_some(), "{script}: {target}");
                imported.push((script, name));
            }
        }
        assert_eq!(
            imported,
            [
                ("app.js", "ui.js"),
                ("login.js", "ui.js"),
                ("portal.js", "ui.js"),
            ],
            "the pages' modules"
        );
    }

    /// Every `url()` of a style sheet is one of the files, but those of PatternFly's base that
    /// no rule the pages use reaches: its icon font and the backgrounds of its page component,
    /// left out.
    #[test]
    fn every_file_the_styles_name() {
        const LEFT_OUT: [&str; 5] = [
            "patternfly/assets/pficon/pf-v6-pficon.woff2",
            "patternfly/assets/images/Felt-Bkg-Generic-Dark.svg",
            "patternfly/assets/images/Felt-Bkg-Generic-Light.svg",
            "patternfly/assets/images/PF-Bkg-Generic-Dark.svg",
            "patternfly/assets/images/PF-Bkg-Generic-Light.svg",
        ];
        let mut fonts = 0;
        for (sheet, css) in texts(".css") {
            let directory = sheet.rsplit_once('/').map_or("", |(d, _)| d);
            for part in css.split("url(").skip(1) {
                let target = part[..part.find(')').unwrap()].trim_matches(['"', '\'', ' ']);
                if target.starts_with("data:") {
                    continue;
                }
                let relative = target.strip_prefix("./").unwrap_or(target);
                assert!(!relative.contains(".."), "{sheet}: {target}");
                let path = match directory {
                    "" => relative.to_owned(),
                    d => format!("{d}/{relative}"),
                };
                if LEFT_OUT.contains(&path.as_str()) {
                    assert!(file(&path).is_none(), "{path} is shipped now");
                } else {
                    assert!(file(&path).is_some(), "{sheet}: {target}");
                    fonts += usize::from(path.ends_with(".woff2"));
                }
            }
        }
        assert_eq!(fonts, 6, "the Red Hat fonts");
    }

    /// Whether a link leads to a page of the same site: a path from its root, as browsers read
    /// it (URL standard): tabs and newlines dropped, and in an https URL a backslash taken for a
    /// slash, so that neither `/\host/` nor `/<tab>/host/` reaches another host.
    fn same_site(value: &str) -> bool {
        let path: String = value
            .chars()
            .filter(|c| !matches!(c, '\t' | '\n' | '\r'))
            .collect::<String>()
            .replace('\\', "/");
        path.starts_with('/') && !path.starts_with("//")
    }

    /// The same-site rule refuses what browsers would read as another host.
    #[test]
    fn a_link_that_browsers_read_off_site_is_refused() {
        assert!(same_site("/portal/"));
        for off in [
            "//example.org/",
            "/\\example.org/",
            "/\t/example.org/",
            "https://example.org/",
        ] {
            assert!(!same_site(off), "{off:?}");
        }
    }

    /// The console's HTML first, then the others by path, each once; the pages' files among
    /// them, each with its media type.
    #[test]
    fn the_files() {
        assert_eq!(FILES[0].path, "index.html");
        assert!(FILES[1..].windows(2).all(|w| w[0].path < w[1].path));
        for (path, content_type) in [
            ("index.html", "text/html; charset=utf-8"),
            ("app.js", "text/javascript; charset=utf-8"),
            ("app.css", "text/css; charset=utf-8"),
            ("portal.html", "text/html; charset=utf-8"),
            ("portal.js", "text/javascript; charset=utf-8"),
            ("portal.css", "text/css; charset=utf-8"),
            ("login.html", "text/html; charset=utf-8"),
            ("login.js", "text/javascript; charset=utf-8"),
            ("ui.js", "text/javascript; charset=utf-8"),
            (
                "patternfly/assets/fonts/RedHatText/RedHatTextVF.woff2",
                "font/woff2",
            ),
        ] {
            let file = file(path).unwrap();
            assert_eq!(file.content_type, content_type);
            assert!(!file.content.is_empty());
        }
        assert!(file("types.txt").is_none() && file("www/app.js").is_none());
    }

    /// A header's value: one line, no edge spaces (policy.txt must end without a newline).
    #[test]
    fn the_policy_is_one_line() {
        assert!(!POLICY.contains(['\n', '\r']));
        assert_eq!(POLICY, POLICY.trim());
    }

    /// Scripts and styles from the page's own origin only: no hash, nonce or 'unsafe-…' source.
    #[test]
    fn the_policy_allows_nothing_inline() {
        let directive = |name: &str| -> Vec<&str> {
            POLICY
                .split(';')
                .map(|d| d.split_whitespace().collect::<Vec<_>>())
                .find(|d| d.first() == Some(&name))
                .unwrap_or_else(|| panic!("{name}"))[1..]
                .to_vec()
        };
        assert_eq!(directive("default-src"), ["'none'"]);
        assert_eq!(directive("script-src"), ["'self'"]);
        assert_eq!(directive("style-src"), ["'self'"]);
        assert_eq!(directive("font-src"), ["'self'"]);
        assert_eq!(directive("frame-ancestors"), ["'none'"]);
    }
}
