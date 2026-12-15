"""サイトの OGP 画像（public/og.png、1200x630）を作る。

使い方: python3 scripts/og-image.py
必要なもの: Pillow と JetBrains Mono のフォント（Debian/Ubuntu なら fonts-jetbrains-mono）。
フォントの場所は環境変数 JETBRAINS_MONO で変えられる。Anton は public/fonts のもの（OFL）を使う。

Slack はリンクの画像を右側に正方形で切り抜いて小さく出し、X は 2:1、Facebook や LinkedIn は
1.91:1 で出す。どこで切られても読めるよう、中身は中央の 630x630 の中（さらに内側に余白）に
まとめ、端には何も置かない。小さい文字は縮小で読めなくなるので入れない。
"""

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/og.png"

PAPER = (244, 242, 236)
INK = (20, 20, 19)
MUTED = (116, 112, 102)
ACCENT = (23, 121, 74)

W, H = 1200, 630
ANTON = str(ROOT / "public/fonts/Anton-Regular.ttf")
MONO = os.environ.get("JETBRAINS_MONO", "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf")


def check_box(d: ImageDraw.ImageDraw, x: float, y: float, s: float, fill, stroke) -> None:
    """サイトのロゴと同じ、角の丸い四角にチェック。"""
    d.rounded_rectangle([x, y, x + s, y + s], radius=s * 0.22, fill=fill)
    d.line(
        [(x + s * 0.28, y + s * 0.52), (x + s * 0.43, y + s * 0.66), (x + s * 0.72, y + s * 0.34)],
        fill=stroke,
        width=round(s * 0.1),
        joint="curve",
    )


def draw() -> Image.Image:
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)

    big = ImageFont.truetype(ANTON, 190)
    url_size = 34
    url = ImageFont.truetype(MONO, url_size)

    # LGTM と承認のチェックを1行にし、まとめて中央に置く
    _, ty0, tw, ty1 = d.textbbox((0, 0), "LGTM", font=big)
    th = ty1 - ty0
    s = 84
    gap = 24
    row_w = tw + gap + s

    label = "lgtmkit.com"
    lw = d.textlength(label, font=url)
    line_gap = 40
    block_h = th + line_gap + url_size

    x = (W - row_w) / 2
    y = (H - block_h) / 2
    d.text((x, y - ty0), "LGTM", font=big, fill=INK)
    check_box(d, x + tw + gap, y + th - s, s, ACCENT, PAPER)

    d.text(((W - lw) / 2, y + th + line_gap), label, font=url, fill=MUTED)
    return img


def main() -> None:
    draw().save(OUT)
    print(OUT)


if __name__ == "__main__":
    main()
