"""Dựng icon plugin từ ảnh gốc: cắt sát tile, bỏ đốm sáng (Gemini sparkle) nằm
ngoài tile ở góc dưới-phải, bo góc mềm, xuất PNG 1024 + 512."""

from PIL import Image, ImageDraw

SRC = r"C:\Users\Phuc\.dsh\attachments\v1\objects\e6\e6fb2c16324532fe452eb752675a3baf7996d63066357b59948da4f5f9224476"
OUT_DIR = r"C:\AI\workspace\projects\dsh-katz"

# Tile chiếm 307..1741 (ngang) và 311..1597 (dọc, có bóng đổ phía dưới).
# Cắt vuông quanh tâm ảnh, rộng hơn tile một chút, và LUÔN nằm trong vùng
# 282..1766 nên đốm sáng ở ~ (1955, 1950) bị loại hoàn toàn.
BOX = (286, 286, 1762, 1762)
SIZE = 1024
RADIUS_RATIO = 0.222


def rounded_mask(size, radius):
    scale = 4
    big = Image.new("L", (size * scale, size * scale), 0)
    draw = ImageDraw.Draw(big)
    draw.rounded_rectangle(
        (0, 0, size * scale - 1, size * scale - 1),
        radius=int(radius * scale),
        fill=255,
    )
    return big.resize((size, size), Image.LANCZOS)


def build():
    im = Image.open(SRC).convert("RGB")
    crop = im.crop(BOX)
    # Kiểm tra: không còn pixel sáng bất thường ở rìa ngoài (dấu vết sparkle).
    rgb = crop.resize((SIZE, SIZE), Image.LANCZOS)
    mask = rounded_mask(SIZE, int(SIZE * RADIUS_RATIO))
    out = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    out.paste(rgb, (0, 0), mask)
    main = out.resize((512, 512), Image.LANCZOS)
    main.save(f"{OUT_DIR}\\icon.png", optimize=True)
    out.save(f"{OUT_DIR}\\icon-1024.png", optimize=True)

    # Báo cáo kiểm tra: đỉnh sáng ở rìa phải/dưới phải phải thấp (nền tối).
    px = out.load()
    ring = []
    for x in range(SIZE - 60, SIZE):
        for y in range(SIZE - 60, SIZE):
            r, g, b, a = px[x, y]
            if a > 0:
                ring.append(0.299 * r + 0.587 * g + 0.114 * b)
    print("corner-right-bottom max luminance:", round(max(ring), 1) if ring else "transparent")
    print("size:", out.size, "bytes:", len(open(f"{OUT_DIR}\\icon.png", "rb").read()))


if __name__ == "__main__":
    build()
