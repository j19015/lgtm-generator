"""GitHub のソーシャルプレビュー画像（1280x640）を作る。

使い方: python3 scripts/social-preview.py
出力: docs/images/social-preview.png（GitHub のソーシャルプレビュー）と
      docs/images/banner-light.png・banner-dark.png（README の先頭）

必要なもの: Pillow、Inter と JetBrains Mono のフォント（Debian/Ubuntu なら fonts-inter と fonts-jetbrains-mono）。
フォントの場所は環境変数 INTER_BOLD・JETBRAINS_MONO で変えられる。Anton は public/fonts のもの（OFL）を使う。
色はサイトにそろえる（紙とインクの2色に、承認の緑）。サイトの OGP 画像は scripts/og-image.py。
"""

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs/images/social-preview.png"

LIGHT = dict(paper=(244, 242, 236), ink=(20, 20, 19), muted=(116, 112, 102), sunk=(233, 230, 220), accent=(23, 121, 74), check=(244, 242, 236))
# pages/style.css のダークの色
DARK = dict(paper=(18, 18, 17), ink=(237, 235, 228), muted=(141, 137, 126), sunk=(32, 32, 29), accent=(76, 195, 138), check=(18, 18, 17))

W, H = 1280, 640
ANTON = str(ROOT / "public/fonts/Anton-Regular.ttf")
INTER_BOLD = os.environ.get("INTER_BOLD", "/usr/share/fonts/opentype/inter/Inter-Bold.otf")
MONO = os.environ.get("JETBRAINS_MONO", "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf")


def draw(c: dict) -> Image.Image:
    PAPER, INK, MUTED, SUNK, ACCENT = c["paper"], c["ink"], c["muted"], c["sunk"], c["accent"]
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    # GitHub は端を切ることがあるので、枠は内側に引く
    m = 48
    d.rectangle([m, m, W - m - 1, H - m - 1], outline=INK, width=1)

    pad = 104
    mono = ImageFont.truetype(MONO, 22)
    d.text((pad, 92), "lgtmkit", font=mono, fill=MUTED)
    label = "images for code review"
    d.text((W - pad - d.textlength(label, font=mono), 92), label, font=mono, fill=MUTED)

    # 大きな LGTM と承認のチェック
    big = ImageFont.truetype(ANTON, 250)
    top = 120
    d.text((pad - 6, top), "LGTM", font=big, fill=INK)
    x0, y0, x1, y1 = d.textbbox((pad - 6, top), "LGTM", font=big)
    s = 88
    bx, by = x1 + 34, y1 - s
    d.rounded_rectangle([bx, by, bx + s, by + s], radius=8, fill=ACCENT)
    d.line(
        [(bx + s * 0.28, by + s * 0.52), (bx + s * 0.44, by + s * 0.67), (bx + s * 0.73, by + s * 0.35)],
        fill=c["check"],
        width=9,
        joint="curve",
    )

    head = ImageFont.truetype(INTER_BOLD, 44)
    d.text((pad, y1 + 44), "LGTM images for your pull requests.", font=head, fill=INK)

    # 入口をコードの見た目で並べる
    chip = ImageFont.truetype(MONO, 21)
    x = pad
    y = y1 + 122
    for word in ["Web", "Chrome extension", "MCP server", "API"]:
        tw = d.textlength(word, font=chip)
        d.rounded_rectangle([x, y - 6, x + tw + 24, y + 30], radius=4, fill=SUNK)
        d.text((x + 12, y), word, font=chip, fill=INK)
        x += tw + 24 + 12

    url = "lgtmkit.com"
    d.text((W - pad - d.textlength(url, font=chip), y), url, font=chip, fill=MUTED)

    return img


def main() -> None:
    OUT.parent.mkdir(parents=True, exist_ok=True)
    light = draw(LIGHT)
    light.save(OUT)
    # README の先頭用。GitHub の枠に収まるよう、外側の余白を詰める
    light.crop((40, 40, W - 40, H - 40)).save(OUT.parent / "banner-light.png")
    draw(DARK).crop((40, 40, W - 40, H - 40)).save(OUT.parent / "banner-dark.png")
    print(OUT.parent)


if __name__ == "__main__":
    main()
