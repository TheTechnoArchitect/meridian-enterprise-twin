#!/usr/bin/env python3
"""Bundle the Meridian Enterprise Twin into one self-contained HTML file."""
import base64
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src"
ASSETS = ROOT / "assets"
DIST = ROOT / "dist"
DIST.mkdir(exist_ok=True)


def b64(path: Path) -> str:
    return base64.b64encode(path.read_bytes()).decode("ascii")


def font_css() -> str:
    manrope = b64(ASSETS / "Manrope-normal.woff2")
    serif = b64(ASSETS / "InstrumentSerif-normal.woff2")
    serif_i = b64(ASSETS / "InstrumentSerif-italic.woff2")
    return (
        "@font-face{font-family:'Manrope';font-style:normal;font-weight:400 800;font-display:swap;"
        f"src:url(data:font/woff2;base64,{manrope}) format('woff2');}}\n"
        "@font-face{font-family:'Instrument Serif';font-style:normal;font-weight:400;font-display:swap;"
        f"src:url(data:font/woff2;base64,{serif}) format('woff2');}}\n"
        "@font-face{font-family:'Instrument Serif';font-style:italic;font-weight:400;font-display:swap;"
        f"src:url(data:font/woff2;base64,{serif_i}) format('woff2');}}\n"
    )


def main():
    template = (SRC / "index.template.html").read_text()
    styles = (SRC / "styles.css").read_text() + "\n" + (SRC / "styles-2.css").read_text()
    scripts = "\n".join(
        (SRC / name).read_text()
        for name in [
            "world.js", "data.js", "ui.js", "engine.js", "charts.js",
            "views-market.js", "views-sim.js", "views-capital.js", "views-exec.js", "app.js",
        ]
    )
    html = (
        template
        .replace("/*__FONTS__*/", font_css())
        .replace("/*__STYLES__*/", styles)
        .replace("/*__SCRIPTS__*/", scripts.replace("</script>", "<\\/script>"))
    )
    out = DIST / "index.html"
    out.write_text(html)
    size = out.stat().st_size
    print(f"Built {out} ({size/1024:.1f} KB)")


if __name__ == "__main__":
    main()
