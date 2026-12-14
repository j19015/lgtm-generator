"""lgtmkit のマーク（緑の丸に肉球）を Pillow で描く。public/favicon.svg と同じ形。

拡張のアイコン（extension/icons、肉球の承認スタンプ）と色と構成をそろえ、サイトの favicon、README のバナーのロゴをそろえる。
形を変えるときは public/favicon.svg の数字も同じに直す（32x32 の座標で書いてある）。

使い方: python3 scripts/mark.py
出力: public/apple-touch-icon.png（180x180、iPhone のホーム画面）
"""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
GREEN = (23, 121, 74)
PAPER = (244, 242, 236)

# 指の4つ: 中心 x, 中心 y, 横の半径, 縦の半径, 傾き（度、時計回り）
TOES = [(8.6, 14, 2.5, 3.1, -18), (12.9, 9.2, 2.5, 3.2, -6), (19.1, 9.2, 2.5, 3.2, 6), (23.4, 14, 2.5, 3.1, 18)]
# 手のひら: favicon.svg の path と同じ3次ベジェ（始点, 制御点1, 制御点2, 終点）
PAD = [
    ((16, 15.6), (12.8, 15.6), (9.1, 19.2), (9.1, 22.2)),
    ((9.1, 22.2), (9.1, 24.4), (10.8, 25.4), (12.7, 25.4)),
    ((12.7, 25.4), (14.1, 25.4), (14.9, 24.8), (16, 24.8)),
    ((16, 24.8), (17.1, 24.8), (17.9, 25.4), (19.3, 25.4)),
    ((19.3, 25.4), (21.2, 25.4), (22.9, 24.4), (22.9, 22.2)),
    ((22.9, 22.2), (22.9, 19.2), (19.2, 15.6), (16, 15.6)),
]


def _bezier(p0, p1, p2, p3, n=24):
    for i in range(n):
        t = i / n
        u = 1 - t
        yield tuple(u**3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3))


def paw_mark(size: int, bg=GREEN, fg=PAPER, round_bg: bool = True) -> Image.Image:
    """size x size の RGBA。4 倍で描いて縮める。round_bg=False なら背景を四角に塗る（ホーム画面用）。"""
    k = 4
    n = size * k
    u = n / 32
    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if round_bg:
        d.ellipse([0, 0, n - 1, n - 1], fill=bg + (255,))
    else:
        d.rectangle([0, 0, n, n], fill=bg + (255,))
    for cx, cy, rx, ry, angle in TOES:
        w, h = round(rx * 2 * u), round(ry * 2 * u)
        toe = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(toe).ellipse([0, 0, w - 1, h - 1], fill=fg + (255,))
        # SVG の rotate は時計回り、Pillow の rotate は反時計回り
        toe = toe.rotate(-angle, resample=Image.BICUBIC, expand=True)
        img.alpha_composite(toe, (round(cx * u - toe.size[0] / 2), round(cy * u - toe.size[1] / 2)))
    points = [(x * u, y * u) for seg in PAD for x, y in _bezier(*seg)]
    d.polygon(points, fill=fg + (255,))
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    # iPhone は角を丸めて切り抜くので、背景は四角のまま塗り、肉球を少し小さく真ん中に置く
    size = 180
    icon = Image.new("RGB", (size, size), GREEN)
    inner = paw_mark(round(size * 0.86), round_bg=False)
    icon.paste(inner, ((size - inner.size[0]) // 2, (size - inner.size[1]) // 2), inner)
    out = ROOT / "public/apple-touch-icon.png"
    icon.save(out)
    print(out)


if __name__ == "__main__":
    main()
