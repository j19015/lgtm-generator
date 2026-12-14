"""GitHub のソーシャルプレビュー画像（1280x640）と README のバナーを作る。

使い方: python3 scripts/social-preview.py
出力: docs/images/social-preview.png（GitHub のソーシャルプレビュー）と
      docs/images/banner-light.png・banner-dark.png（README の先頭）

左に名前と一行の説明、右に「PR のレビューに貼るとこうなる」の見本を置く。
見本はレビューの画面（承認のコメントに LGTM 画像）と、その後ろに重ねた別の画像、
サイトでコピーしたときと同じ COPIED のスタンプ。写真はクレジットが要るので使わない。

必要なもの: Pillow、Inter と JetBrains Mono のフォント（Debian/Ubuntu なら fonts-inter と fonts-jetbrains-mono）。
フォントのフォルダは環境変数 INTER_DIR・JETBRAINS_MONO_DIR で変えられる。Anton は public/fonts のもの（OFL）を使う。
色はサイトにそろえる（紙とインクの2色に、承認の緑。グラデーションと影は使わない）。サイトの OGP 画像は scripts/og-image.py。
"""

import os
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from mark import paw_mark

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "docs/images/social-preview.png"

# pages/style.css の色
LIGHT = dict(
    paper=(244, 242, 236), ink=(20, 20, 19), muted=(116, 112, 102), sunk=(233, 230, 220),
    line=(214, 210, 198), grid=(234, 231, 223), card=(250, 249, 245), accent=(23, 121, 74), on_accent=(244, 242, 236),
)
DARK = dict(
    paper=(18, 18, 17), ink=(237, 235, 228), muted=(141, 137, 126), sunk=(32, 32, 29),
    line=(52, 51, 47), grid=(28, 28, 26), card=(24, 24, 22), accent=(76, 195, 138), on_accent=(18, 18, 17),
)

W, H = 1280, 640
S = 2  # 2 倍で描いて縮め、線と丸の縁をなめらかにする

INTER_DIR = Path(os.environ.get("INTER_DIR", "/usr/share/fonts/opentype/inter"))
MONO_DIR = Path(os.environ.get("JETBRAINS_MONO_DIR", "/usr/share/fonts/truetype/jetbrains-mono"))
ANTON = str(ROOT / "public/fonts/Anton-Regular.ttf")
INTER_BOLD = str(INTER_DIR / "Inter-Bold.otf")
INTER_SEMIBOLD = str(INTER_DIR / "Inter-SemiBold.otf")
INTER_MEDIUM = str(INTER_DIR / "Inter-Medium.otf")
MONO = str(MONO_DIR / "JetBrainsMono-Regular.ttf")
MONO_MEDIUM = str(MONO_DIR / "JetBrainsMono-Medium.ttf")

WORDS = ["Web", "Chrome extension", "MCP server", "API"]


def font(path: str, size: float) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, round(size * S))


def px(*v: float) -> list[int]:
    return [round(x * S) for x in v]


def check_box(d: ImageDraw.ImageDraw, x: float, y: float, s: float, fill, stroke, radius: float = 0.22) -> None:
    """角の丸い四角にチェック（承認の印）。"""
    d.rounded_rectangle(px(x, y, x + s, y + s), radius=round(s * radius * S), fill=fill)
    d.line(
        [(S * (x + s * 0.28), S * (y + s * 0.52)), (S * (x + s * 0.43), S * (y + s * 0.66)), (S * (x + s * 0.72), S * (y + s * 0.34))],
        fill=stroke,
        width=max(1, round(s * 0.1 * S)),
        joint="curve",
    )


def text_center(d: ImageDraw.ImageDraw, cx: float, cy: float, text: str, f: ImageFont.FreeTypeFont, fill) -> tuple[float, float]:
    """文字の見た目の外形を (cx, cy) の中央に置き、高さの半分と幅を返す。"""
    x0, y0, x1, y1 = d.textbbox((0, 0), text, font=f)
    d.text((S * cx - (x0 + x1) / 2, S * cy - (y0 + y1) / 2), text, font=f, fill=fill)
    return (y1 - y0) / S / 2, (x1 - x0) / S


def stamp(c: dict, word: str, size: float, angle: float) -> Image.Image:
    """サイトでコピーしたときに押すスタンプ（二重の丸にチェックと文字）。下は紙の色で塗る。"""
    n = round(size * S)
    layer = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    col = c["accent"] + (255,)
    w = max(2, round(n * 0.035))
    d.ellipse([0, 0, n - 1, n - 1], fill=c["paper"] + (255,))
    d.ellipse([w // 2, w // 2, n - w // 2 - 1, n - w // 2 - 1], outline=col, width=w)
    i = round(n * 0.075)
    d.ellipse([i, i, n - i - 1, n - i - 1], outline=col, width=max(1, w // 3))
    cx, cs, cy = n / 2, n * 0.2, n * 0.27
    d.line([(cx - cs * 0.5, cy + cs * 0.5), (cx - cs * 0.12, cy + cs * 0.85), (cx + cs * 0.55, cy + cs * 0.05)], fill=col, width=round(n * 0.05), joint="curve")
    fs = round(n * 0.2)
    while ImageFont.truetype(ANTON, fs).getlength(word) > n * 0.6:
        fs -= 1
    f = ImageFont.truetype(ANTON, fs)
    d.text((cx - f.getlength(word) / 2, n * 0.5), word, font=f, fill=col)
    return layer.rotate(angle, resample=Image.BICUBIC, expand=True)


def tile(c: dict, w: float, h: float, word: str, bg, fg, angle: float, outline=None) -> Image.Image:
    """後ろに重ねる LGTM 画像。回して貼るので別の層に描く。"""
    layer = Image.new("RGBA", (round(w * S), round(h * S)), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle(px(0, 0, w - 1, h - 1), radius=8 * S, fill=bg + (255,), outline=(outline + (255,)) if outline else None, width=S)
    text_center(d, w / 2, h / 2, word, font(ANTON, h * 0.34), fg + (255,))
    return layer.rotate(angle, resample=Image.BICUBIC, expand=True)


def paste(img: Image.Image, layer: Image.Image, cx: float, cy: float) -> None:
    img.paste(layer, (round(S * cx - layer.size[0] / 2), round(S * cy - layer.size[1] / 2)), layer)


def draw(c: dict) -> Image.Image:
    img = Image.new("RGB", (W * S, H * S), c["paper"])
    d = ImageDraw.Draw(img)

    # 右半分に薄い方眼（レビュー画面の見本の下地）
    step = 40
    for x in range(660, W + 1, step):
        d.line(px(x, 0, x, H), fill=c["grid"], width=S)
    for y in range(0, H + 1, step):
        d.line(px(660, y, W, y), fill=c["grid"], width=S)

    # 左: ロゴ、見出し、入口
    pad = 88
    # サイトの favicon・拡張のアイコンと同じ、緑の丸に肉球（scripts/mark.py）
    logo = paw_mark(42 * S)
    img.paste(logo, (S * pad, S * 111), logo)
    d.text((S * (pad + 56), S * 112), "lgtmkit", font=font(INTER_BOLD, 34), fill=c["ink"])

    head = font(INTER_BOLD, 52)
    d.text((S * (pad - 2), S * 222), "LGTM images", font=head, fill=c["ink"])
    d.text((S * (pad - 2), S * 286), "for your", font=head, fill=c["ink"])
    lead = d.textlength("for your ", font=head) / S
    d.text((S * (pad - 2 + lead), S * 286), "pull requests.", font=head, fill=c["accent"])

    d.text((S * pad, S * 384), "images for code review  ·  lgtmkit.com", font=font(MONO, 19), fill=c["muted"])

    chip = font(MONO, 18)
    x, y = pad, 470
    for word in WORDS:
        tw = d.textlength(word, font=chip) / S
        d.rounded_rectangle(px(x, y, x + tw + 24, y + 34), radius=5 * S, fill=c["paper"], outline=c["line"], width=S)
        d.text((S * (x + 12), S * (y + 7)), word, font=chip, fill=c["ink"])
        x += tw + 24 + 10

    # 右: 後ろに重ねた別の画像
    paste(img, tile(c, 180, 112, "SHIP IT", c["accent"], c["on_accent"], -8), 1132, 196)
    paste(img, tile(c, 168, 104, "LGTM!!", c["card"], c["ink"], 6, outline=c["line"]), 1140, 360)

    # 右: レビューの画面
    x0, y0, x1, y1 = 700, 112, 1080, 548
    d.rounded_rectangle(px(x0, y0, x1, y1), radius=12 * S, fill=c["card"], outline=c["line"], width=S)
    # タブ
    tab = font(INTER_MEDIUM, 15)
    tx = x0 + 22
    for i, name in enumerate(["Conversation", "Commits", "Files changed"]):
        d.text((S * tx, S * (y0 + 17)), name, font=tab, fill=c["ink"] if i == 0 else c["muted"])
        tw = d.textlength(name, font=tab) / S
        if i == 0:
            d.line(px(tx, y0 + 47, tx + tw, y0 + 47), fill=c["accent"], width=2 * S)
        tx += tw + 24
    d.line(px(x0, y0 + 48, x1, y0 + 48), fill=c["line"], width=S)

    # 承認の行
    ry = y0 + 70
    check_box(d, x0 + 22, ry, 26, c["accent"], c["on_accent"], radius=0.5)
    name = font(INTER_SEMIBOLD, 16)
    d.text((S * (x0 + 60), S * (ry + 3)), "you", font=name, fill=c["ink"])
    nw = d.textlength("you ", font=name) / S
    d.text((S * (x0 + 60 + nw), S * (ry + 3)), "approved these changes", font=font(INTER_MEDIUM, 16), fill=c["muted"])

    # 貼った LGTM 画像
    ix0, iy0, ix1, iy1 = x0 + 22, y0 + 116, x1 - 22, y1 - 62
    d.rounded_rectangle(px(ix0, iy0, ix1, iy1), radius=6 * S, fill=c["ink"])
    mx, my = (ix0 + ix1) / 2, (iy0 + iy1) / 2 - 10
    half, _ = text_center(d, mx, my, "LGTM", font(ANTON, 96), c["paper"])
    text_center(d, mx, my + half + 22, "LOOKS GOOD TO ME", font(MONO_MEDIUM, 13), c["paper"])

    d.text((S * (x0 + 22), S * (y1 - 42)), "![LGTM](https://lgtmkit.com/i/…)", font=font(MONO, 15), fill=c["muted"])

    # コピーしたときのスタンプ
    paste(img, stamp(c, "COPIED", 128, 12), x1 - 6, y1 - 74)

    return img.resize((W, H), Image.LANCZOS)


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
