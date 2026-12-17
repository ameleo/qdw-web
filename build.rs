// SPDX-License-Identifier: MPL-2.0

//! Lists the files of `www/` for the crate, as the Go package's `//go:embed www` does: every
//! file, recursively, but those whose name, or a directory's on their path, starts with "." or
//! "_"; `index.html` first, then by path. Each file's media type comes from its extension in
//! `types.txt`, and a file whose extension is not there fails the build.

use std::fmt::Write;
use std::path::Path;

fn main() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR"));
    println!("cargo::rerun-if-changed=www");
    println!("cargo::rerun-if-changed=types.txt");
    let types = std::fs::read_to_string(root.join("types.txt")).expect("types.txt");
    let types: Vec<(&str, &str)> = types
        .lines()
        .filter(|line| !line.is_empty() && !line.starts_with('#'))
        .map(|line| {
            line.split_once(' ')
                .expect("an extension, a space, a media type")
        })
        .collect();

    let mut paths = Vec::new();
    walk(&root.join("www"), "", &mut paths);
    paths.sort_by(|a, b| (a != "index.html", a).cmp(&(b != "index.html", b)));
    assert!(
        paths.first().is_some_and(|p| p == "index.html"),
        "www/index.html"
    );

    let mut out = String::from("&[\n");
    for path in &paths {
        let extension = path.rsplit_once('.').map(|(_, e)| e).unwrap_or("");
        let content_type = types
            .iter()
            .find(|(e, _)| *e == extension)
            .unwrap_or_else(|| panic!("www/{path}: no media type for .{extension} in types.txt"))
            .1;
        let file = root.join("www").join(path);
        writeln!(
            out,
            "    File {{ path: {path:?}, content_type: {content_type:?}, \
             content: include_bytes!({:?}) }},",
            file.to_str().expect("a UTF-8 path"),
        )
        .unwrap();
    }
    out.push(']');
    let target = Path::new(&std::env::var("OUT_DIR").unwrap()).join("files.rs");
    std::fs::write(target, out).unwrap();
}

/// The files under `dir`, as paths relative to `www/` joined with "/".
fn walk(dir: &Path, prefix: &str, paths: &mut Vec<String>) {
    for entry in std::fs::read_dir(dir).expect("www/") {
        let entry = entry.unwrap();
        let name = entry.file_name().into_string().expect("a UTF-8 file name");
        if name.starts_with('.') || name.starts_with('_') {
            continue;
        }
        let path = format!("{prefix}{name}");
        if entry.file_type().unwrap().is_dir() {
            walk(&entry.path(), &format!("{path}/"), paths);
        } else {
            paths.push(path);
        }
    }
}
