use std::{env, fs, path::Path};
fn main() {
    println!("cargo:rerun-if-changed=ui/dist");
    let dir = env::var("OUT_DIR").unwrap();
    // Headless builds never require Node. A release with an interface includes all assets.
    for file in ["atlas.js", "index.html", "app.css", "app.js"] {
        let path = Path::new("ui/dist").join(file);
        fs::write(
            Path::new(&dir).join(file),
            fs::read(path).unwrap_or_default(),
        )
        .unwrap();
    }
}
