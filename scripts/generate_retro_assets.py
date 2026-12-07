"""Generate the retro EVM-1989 CRT SVG banners committed under assets/.

The SVGs use only system monospace fonts, shapes and a SMIL cursor blink, so they render safely
inside GitHub's <img> sandbox (no scripts, no external fonts, no external requests).
Run: python scripts/generate_retro_assets.py
"""

from pathlib import Path
from xml.sax.saxutils import escape

ROOT = Path(__file__).resolve().parents[1]
ASSETS_DIR = ROOT / "assets"

BG = "#070a06"
PHOSPHOR = "#33ff66"
PHOSPHOR_DIM = "#1f9c41"
AMBER = "#ffb000"
RED = "#b3201b"
GOLD = "#f5c518"
BEZEL = "#1a1d16"
FONT = "'Courier New', Courier, 'Lucida Console', monospace"


def star_points(cx, cy, outer, inner):
    import math

    points = []
    for index in range(10):
        radius = outer if index % 2 == 0 else inner
        angle = -math.pi / 2 + index * math.pi / 5
        points.append(f"{cx + radius * math.cos(angle):.1f},{cy + radius * math.sin(angle):.1f}")
    return " ".join(points)


def text(x, y, size, fill, content, weight="normal", anchor="start", extra=""):
    return (
        f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" '
        f'fill="{fill}" text-anchor="{anchor}" {extra}>{escape(content)}</text>'
    )


def render_header_svg():
    width, height = 1000, 320
    title = "Shubhankar Thapliyal - Technical Lead and Microsoft Certified Forward Deployed Engineer"
    desc = (
        "Retro EVM-1989 CRT terminal banner: Azure DevOps, Terraform, Ansible and Agentic AI "
        "engineering from New Delhi."
    )
    stripes = "".join(
        f'<rect x="96" y="{y}" width="808" height="1.5" fill="{PHOSPHOR_DIM}" opacity="0.55"/>'
        for y in range(40, 52, 3)
    )
    lines = [
        text(70, 124, 54, PHOSPHOR, "SHUBHANKAR", "bold", extra='filter="url(#glow)"'),
        text(70, 178, 54, PHOSPHOR, "THAPLIYAL", "bold", extra='filter="url(#glow)"'),
        text(70, 216, 21, AMBER, "TECHNICAL LEAD :: MICROSOFT CERTIFIED FDE :: WIPRO", "bold"),
        text(70, 244, 18, PHOSPHOR_DIM, "AZURE / AWS / TERRAFORM / ANSIBLE / AGENTIC AI / MCP"),
        text(70, 288, 20, PHOSPHOR, "C:\\> BOOT DESK.EXE"),
    ]
    return f"""<svg width="{width}" height="{height}" viewBox="0 0 {width} {height}" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="t d">
  <title id="t">{escape(title)}</title>
  <desc id="d">{escape(desc)}</desc>
  <style>
    .cursor {{ animation: blink 1.1s steps(1) infinite; }}
    .sweep {{ animation: sweep 5s linear infinite; }}
    .ok-light {{ animation: pulse 2s ease-in-out infinite; }}
    @keyframes blink {{ 50% {{ opacity: 0; }} }}
    @keyframes sweep {{ from {{ transform: translateY(0); }} to {{ transform: translateY(274px); }} }}
    @keyframes pulse {{ 50% {{ opacity: 0.35; }} }}
    @media (prefers-reduced-motion: reduce) {{
      .cursor, .sweep, .ok-light {{ animation: none; }}
      .sweep {{ opacity: 0; }}
    }}
  </style>
  <defs>
    <pattern id="scan" width="4" height="4" patternUnits="userSpaceOnUse">
      <rect width="4" height="2" fill="#000000" opacity="0.28"/>
    </pattern>
    <radialGradient id="vignette" cx="50%" cy="50%" r="75%">
      <stop offset="55%" stop-color="#000000" stop-opacity="0"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0.65"/>
    </radialGradient>
    <filter id="glow" x="-10%" y="-30%" width="120%" height="160%">
      <feGaussianBlur stdDeviation="2.2" result="b"/>
      <feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <clipPath id="screen"><rect x="16" y="16" width="968" height="288" rx="14"/></clipPath>
  </defs>
  <rect width="{width}" height="{height}" rx="22" fill="{BEZEL}"/>
  <rect x="6" y="6" width="{width - 12}" height="{height - 12}" rx="18" stroke="{GOLD}" stroke-opacity="0.55" stroke-width="2"/>
  <g clip-path="url(#screen)">
    <rect x="16" y="16" width="968" height="288" fill="{BG}"/>
    <rect x="16" y="16" width="968" height="38" fill="{RED}"/>
    {stripes}
    <rect x="388" y="24" width="224" height="22" fill="{RED}"/>
    {text(500, 41, 16, GOLD, "EVM-1989 TERMINAL", "bold", "middle")}
    <polygon points="{star_points(48, 35, 12, 5)}" fill="{GOLD}"/>
    {text(952, 41, 14, GOLD, "ЭВМ «СОЮЗ-1989»", "bold", "end")}
    {chr(10).join("    " + line for line in lines)}
    <rect class="cursor" x="290" y="272" width="12" height="20" fill="{PHOSPHOR}"/>
    <rect class="sweep" x="16" y="16" width="968" height="14" fill="{PHOSPHOR}" opacity="0.07"/>
    <circle class="ok-light" cx="640" cy="282" r="6" fill="{PHOSPHOR}"/>
    {text(654, 288, 15, PHOSPHOR, "SYSTEM OK", "bold")}
    <polygon points="{star_points(900, 200, 64, 26)}" fill="{RED}" opacity="0.92"/>
    <polygon points="{star_points(900, 200, 40, 16)}" fill="none" stroke="{GOLD}" stroke-width="3"/>
    {text(900, 290, 15, AMBER, "MEM 640K OK", "bold", "middle")}
    <rect x="16" y="16" width="968" height="288" fill="url(#scan)"/>
    <rect x="16" y="16" width="968" height="288" fill="url(#vignette)"/>
  </g>
  <rect x="16" y="16" width="968" height="288" rx="14" stroke="#000000" stroke-width="3"/>
</svg>
"""


def main():
    ASSETS_DIR.mkdir(parents=True, exist_ok=True)
    target = ASSETS_DIR / "gh-readme-header.svg"
    target.write_text(render_header_svg(), encoding="utf-8", newline="\n")
    print(f"Wrote {target.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
