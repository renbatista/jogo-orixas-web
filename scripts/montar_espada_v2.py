"""Processa sprites gerados (chroma magenta -> alfa binário) e monta folhas/GIF da espada de Ogum."""
from collections import deque
import json
import math
from pathlib import Path
import sys
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / 'assets' / 'sprites' / 'espada-v2'
OUT_DIR.mkdir(parents=True, exist_ok=True)

CELL = 160
ANCHOR_X = 80
ANCHOR_Y = 146
# Altura de referência do corpo (pés até o topo da cabeça na guarda) em pixels.
TARGET_BODY_H = 92

# Paleta oficial de Ogum (docs/paletas.md)
COR_BRANCO = (255, 255, 255, 255)
COR_OSSO = (232, 227, 213, 255)      # #E8E3D5
COR_VERDE_VIVO = (47, 163, 107, 255) # #2FA36B
COR_VERDE_MATA = (30, 107, 79, 255)  # #1E6B4F
COR_AZUL_OGUM = (18, 53, 91, 255)    # #12355B
COR_CONTORNO = (12, 20, 34, 255)

# Timing variável do combo em 3 atos (12 quadros, em ms):
# prepara devagar, corta rápido em 1-2 quadros, segura a pose final.
TIMING_COMBO_MS = [
    155, 65, 90, 210,  # Ato 1: corte cruzado direita
    150, 65, 90, 215,  # Ato 2: corte cruzado esquerda (forma X)
    185, 70, 105, 270, # Ato 3: corte reto vertical no meio (fecha o X)
]
IMPACTO_COMBO = [1, 5, 9]


def is_magenta(r, g, b):
    """Detecta fundo chroma magenta (#FF00FF) tolerando compressão JPEG."""
    return (r > 160 and b > 140 and g < 115 and (r - g) > 75 and (b - g) > 65) or (
        r > 195 and b > 180 and g < 145 and (r - g) > 55 and (b - g) > 45
    )


def remove_magenta_bg(img: Image.Image) -> Image.Image:
    """Remove fundo magenta via flood-fill a partir das bordas e limpa halo magenta com alfa binário."""
    rgba = img.convert('RGBA')
    w, h = rgba.size
    px = rgba.load()

    visited = bytearray(w * h)
    q = deque()

    def seed(x, y):
        idx = y * w + x
        if not visited[idx]:
            r, g, b, _ = px[x, y]
            if is_magenta(r, g, b):
                visited[idx] = 1
                q.append((x, y))

    for x in range(w):
        seed(x, 0)
        seed(x, h - 1)
    for y in range(h):
        seed(0, y)
        seed(w - 1, y)

    while q:
        x, y = q.popleft()
        px[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    r, g, b, _ = px[nx, ny]
                    if is_magenta(r, g, b):
                        visited[idx] = 1
                        q.append((nx, ny))

    # Também remove ilhas internas totalmente magenta (entre braços/pernas/espada).
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a and r > 185 and b > 170 and g < 95 and (r - g) > 95 and (b - g) > 85:
                px[x, y] = (0, 0, 0, 0)

    # Remove 1px de franja magenta restante na borda externa do personagem e neutraliza spill rosa.
    to_clear = []
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if not a:
                continue
            adj_transp = False
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if nx < 0 or nx >= w or ny < 0 or ny >= h or px[nx, ny][3] == 0:
                    adj_transp = True
                    break
            if adj_transp:
                if (r > 130 and b > 115 and g < 110 and (r - g) > 30 and (b - g) > 25):
                    to_clear.append((x, y))
                elif r > g + 22 and b > g + 18:
                    # Descontamina borda escura tingida de rosa pelo JPEG
                    nr = min(r, max(g + 8, int(g * 0.9 + 10)))
                    nb = min(b, max(g + 12, int(g * 0.95 + 14)))
                    px[x, y] = (nr, g, nb, 255)
            else:
                px[x, y] = (r, g, b, 255)
    for x, y in to_clear:
        px[x, y] = (0, 0, 0, 0)

    return rgba


def extract_connected_components(rgba: Image.Image, expected: int):
    """Extrai os N personagens por componentes conexos 2D (sem cortar lâminas que avancem em X)."""
    w, h = rgba.size
    px = rgba.load()
    labels = [-1] * (w * h)
    comps = []  # lista de (area, sum_x, sum_y, min_x, min_y, max_x, max_y, pixels)

    for y in range(h):
        row_off = y * w
        for x in range(w):
            idx = row_off + x
            if labels[idx] != -1 or px[x, y][3] == 0:
                continue
            cid = len(comps)
            q = deque([(x, y)])
            labels[idx] = cid
            pixels = []
            sum_x = sum_y = 0
            min_x = max_x = x
            min_y = max_y = y
            while q:
                cx, cy = q.popleft()
                pixels.append((cx, cy))
                sum_x += cx
                sum_y += cy
                if cx < min_x: min_x = cx
                if cx > max_x: max_x = cx
                if cy < min_y: min_y = cy
                if cy > max_y: max_y = cy
                for nx, ny in (
                    (cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1),
                    (cx - 1, cy - 1), (cx + 1, cy - 1), (cx - 1, cy + 1), (cx + 1, cy + 1),
                ):
                    if 0 <= nx < w and 0 <= ny < h:
                        nidx = ny * w + nx
                        if labels[nidx] == -1 and px[nx, ny][3] > 0:
                            labels[nidx] = cid
                            q.append((nx, ny))
            comps.append({
                'area': len(pixels),
                'cx': sum_x / len(pixels),
                'cy': sum_y / len(pixels),
                'bbox': [min_x, min_y, max_x, max_y],
                'pixels': pixels,
            })

    if len(comps) < expected:
        # Fallback caso dois sprites tenham se tocado em 2D: recorte uniforme por coluna
        step = w / expected
        frames = []
        for i in range(expected):
            crop = rgba.crop((int(round(i * step)), 0, int(round((i + 1) * step)), h))
            bb = crop.getbbox()
            frames.append(crop.crop(bb) if bb else Image.new('RGBA', (16, 16), (0, 0, 0, 0)))
        return frames

    # Seleciona os N maiores componentes principais (os N personagens)
    comps.sort(key=lambda c: c['area'], reverse=True)
    mains = comps[:expected]
    extras = comps[expected:]

    # Anexa fragmentos soltos (ex.: pixel solto de detalhe) ao personagem mais próximo
    for ex in extras:
        if ex['area'] < 4:
            continue
        best = min(mains, key=lambda m: math.hypot(m['cx'] - ex['cx'], m['cy'] - ex['cy']))
        # Só anexa se estiver perto do bbox do personagem
        bx0, by0, bx1, by1 = best['bbox']
        if bx0 - 40 <= ex['cx'] <= bx1 + 40 and by0 - 40 <= ex['cy'] <= by1 + 40:
            best['pixels'].extend(ex['pixels'])
            best['bbox'][0] = min(bx0, ex['bbox'][0])
            best['bbox'][1] = min(by0, ex['bbox'][1])
            best['bbox'][2] = max(bx1, ex['bbox'][2])
            best['bbox'][3] = max(by1, ex['bbox'][3])

    mains.sort(key=lambda m: m['cx'])
    frames = []
    for m in mains:
        x0, y0, x1, y1 = m['bbox']
        out = Image.new('RGBA', (x1 - x0 + 1, y1 - y0 + 1), (0, 0, 0, 0))
        opx = out.load()
        for cx, cy in m['pixels']:
            opx[cx - x0, cy - y0] = px[cx, cy]
        frames.append(out)
    return frames


def split_horizontal_frames(rgba: Image.Image, expected: int):
    return extract_connected_components(rgba, expected)


def split_grid_frames(rgba: Image.Image, cols: int, rows: int):
    """Separa quadros de uma grade cols x rows usando componentes conexos por linha."""
    w, h = rgba.size
    row_h = h / rows
    frames = []
    for r in range(rows):
        y0 = int(round(r * row_h))
        y1 = int(round((r + 1) * row_h))
        strip = rgba.crop((0, y0, w, y1))
        frames.extend(extract_connected_components(strip, cols))
    return frames


def foot_center_x(frame: Image.Image) -> float:
    """Estima o centro horizontal dos pés (faixa inferior de 18% do sprite)."""
    w, h = frame.size
    px = frame.load()
    y0 = max(0, int(h * 0.82))
    xs = []
    for y in range(y0, h):
        for x in range(w):
            if px[x, y][3] > 0:
                xs.append(x)
    if not xs:
        return w / 2
    return (min(xs) + max(xs)) / 2


def measure_standing_height(frame: Image.Image) -> int:
    """Mede altura do corpo na faixa central dos pés (evita contar a lâmina levantada no cálculo da escala)."""
    w, h = frame.size
    px = frame.load()
    cx = foot_center_x(frame)
    # Faixa horizontal ao redor da cabeça/tronco (±22% da altura)
    half_band = max(12, int(h * 0.14))
    x0 = max(0, int(cx - half_band))
    x1 = min(w, int(cx + half_band))
    top = h
    bot = 0
    for y in range(h):
        for x in range(x0, x1):
            if px[x, y][3] > 0:
                if y < top:
                    top = y
                if y > bot:
                    bot = y
    return max(16, bot - top + 1)


def enforce_binary_alpha(img: Image.Image, threshold: int = 128) -> Image.Image:
    """Garante alfa estritamente binário (0 ou 255) e remove qualquer resíduo magenta."""
    out = img.convert('RGBA')
    px = out.load()
    w, h = out.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a < threshold or (r > 170 and b > 155 and g < 90 and (r - g) > 75):
                px[x, y] = (0, 0, 0, 0)
            else:
                # Limpa leve spill magenta nas bordas após redução
                if r > g + 35 and b > g + 30 and g < 110:
                    r = min(r, g + 15)
                    b = min(b, g + 18)
                px[x, y] = (r, g, b, 255)
    return out


def place_in_cell(frame: Image.Image, scale: float) -> Image.Image:
    """Reduz com preservação de nitidez, aplica alfa binário e ancora os pés em (ANCHOR_X, ANCHOR_Y)."""
    w, h = frame.size
    nw = max(1, int(round(w * scale)))
    nh = max(1, int(round(h * scale)))

    # Garante que cabe dentro de CELL x CELL (se uma espada muito alta passar, reduz levemente só esse quadro)
    max_h = ANCHOR_Y - 2
    max_w = CELL - 4
    if nh > max_h or nw > max_w:
        fit = min(max_h / nh, max_w / nw)
        nw = max(1, int(round(nw * fit)))
        nh = max(1, int(round(nh * fit)))

    # Redução com BOX mantém cores sólidas de pixel art sem halo de Lanczos;
    # seguida de alfa binário estrito.
    resized = frame.resize((nw, nh), Image.Resampling.BOX)
    resized = enforce_binary_alpha(resized, threshold=110)

    fx = foot_center_x(resized)
    paste_x = int(round(ANCHOR_X - fx))
    paste_y = ANCHOR_Y - nh

    # Clamp seguro dentro da célula
    paste_x = max(2, min(CELL - nw - 2, paste_x))
    paste_y = max(2, min(CELL - nh - 2, paste_y))

    cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
    cell.alpha_composite(resized, (paste_x, paste_y))
    return cell


def build_strip(cells):
    sheet = Image.new('RGBA', (CELL * len(cells), CELL), (0, 0, 0, 0))
    for i, cell in enumerate(cells):
        sheet.alpha_composite(cell, (i * CELL, 0))
    return sheet


def build_grid(rows_of_cells):
    cols = len(rows_of_cells[0])
    rows = len(rows_of_cells)
    sheet = Image.new('RGBA', (CELL * cols, CELL * rows), (0, 0, 0, 0))
    for r, row in enumerate(rows_of_cells):
        for c, cell in enumerate(row):
            sheet.alpha_composite(cell, (c * CELL, r * CELL))
    return sheet


def draw_pixel_crescent(
    size: int,
    cx: float,
    cy: float,
    radius: float,
    thickness: float,
    start_deg: float,
    end_deg: float,
    squash_x: float = 1.0,
    squash_y: float = 1.0,
    tilt_deg: float = 0.0,
    sparks: int = 14,
) -> Image.Image:
    """Desenha um arco crescente largo em pixel art nítido na paleta de Ogum (branco + verde + azul-escuro)."""
    grid = size // 2
    img = Image.new('RGBA', (grid, grid), (0, 0, 0, 0))
    px = img.load()

    gcx = cx / 2.0
    gcy = cy / 2.0
    gr = radius / 2.0
    gt = thickness / 2.0
    tilt = math.radians(tilt_deg)
    cos_t = math.cos(-tilt)
    sin_t = math.sin(-tilt)

    a0 = math.radians(start_deg)
    a1 = math.radians(end_deg)
    span = a1 - a0

    for y in range(grid):
        for x in range(grid):
            dx0 = x - gcx
            dy0 = y - gcy
            rx = (dx0 * cos_t - dy0 * sin_t) / squash_x
            ry = (dx0 * sin_t + dy0 * cos_t) / squash_y
            dist = math.hypot(rx, ry)
            ang = math.atan2(ry, rx)

            rel = (ang - a0) % (2 * math.pi)
            if span < 0:
                rel = (a0 - ang) % (2 * math.pi)
                t = rel / abs(span)
            else:
                t = rel / span
            if t < 0.0 or t > 1.0:
                continue

            # Crescente assimétrico: ponta de ataque grossa e afiada, cauda afinando com estrias pixel art
            taper = (math.sin(t * math.pi) ** 0.62) * (0.45 + 0.55 * (t ** 0.45))
            # Ondulação energética discreta na borda interna
            ripple = 1.0 + 0.14 * math.sin(t * 22.0)
            local_thick = gt * taper * ripple
            if local_thick < 0.7:
                continue

            delta = gr - dist
            if -1.1 <= delta <= local_thick:
                norm = max(0.0, min(1.0, (delta + 1.1) / (local_thick + 1.1)))
                # Núcleo branco brilhante + osso + franja verde viva + verde mata + azul-escuro de Ogum
                if norm < 0.36:
                    px[x, y] = COR_BRANCO
                elif norm < 0.52:
                    px[x, y] = COR_OSSO
                elif norm < 0.72:
                    px[x, y] = COR_VERDE_VIVO
                elif norm < 0.87:
                    px[x, y] = COR_VERDE_MATA
                else:
                    # Cauda com leve dither pixel art
                    if (x + y) % 3 == 0 and norm > 0.94:
                        continue
                    px[x, y] = COR_AZUL_OGUM

    # Faíscas e gotas de energia da paleta de Ogum ao longo do arco
    for i in range(sparks):
        f = (i + 0.4) / sparks
        ang = a0 + span * f
        rad = gr + ((i % 3) - 1.0) * (gt * 0.48)
        sx = rad * math.cos(ang) * squash_x
        sy = rad * math.sin(ang) * squash_y
        wx = gcx + (sx * math.cos(tilt) - sy * math.sin(tilt))
        wy = gcy + (sx * math.sin(tilt) + sy * math.cos(tilt))
        ix, iy = int(round(wx)), int(round(wy))
        col = COR_BRANCO if i % 3 == 0 else (COR_VERDE_VIVO if i % 3 == 1 else COR_AZUL_OGUM)
        if 1 <= ix < grid - 2 and 1 <= iy < grid - 2:
            px[ix, iy] = col
            if i % 2 == 0:
                px[ix + 1, iy] = COR_AZUL_OGUM

    return img.resize((size, size), Image.Resampling.NEAREST)


def build_slash_arcs_sheet() -> Image.Image:
    """Gera folha 4 direções (south, east, north, west) x 3 golpes (tamanhos crescentes) de arcos de Ogum."""
    east_row = [
        # Ato 1: corte cruzado diagonal descendente (\) — médio
        draw_pixel_crescent(CELL, 72, 92, radius=64, thickness=34, start_deg=-112, end_deg=48, squash_x=1.18, squash_y=0.92, tilt_deg=14, sparks=14),
        # Ato 2: corte cruzado reverso ascendente (/) formando o X — médio-grande
        draw_pixel_crescent(CELL, 72, 90, radius=70, thickness=40, start_deg=118, end_deg=-64, squash_x=1.22, squash_y=0.96, tilt_deg=-14, sparks=18),
        # Ato 3: grande corte reto vertical central fechando o X — grande e pesado
        draw_pixel_crescent(CELL, 76, 84, radius=76, thickness=50, start_deg=-124, end_deg=76, squash_x=0.94, squash_y=1.12, tilt_deg=0, sparks=22),
    ]
    west_row = [im.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for im in east_row]

    south_row = [
        draw_pixel_crescent(CELL, 80, 92, radius=66, thickness=34, start_deg=-22, end_deg=168, squash_x=1.15, squash_y=0.78, tilt_deg=16, sparks=14),
        draw_pixel_crescent(CELL, 80, 92, radius=72, thickness=40, start_deg=202, end_deg=12, squash_x=1.18, squash_y=0.82, tilt_deg=-16, sparks=18),
        draw_pixel_crescent(CELL, 80, 84, radius=76, thickness=48, start_deg=-108, end_deg=108, squash_x=0.68, squash_y=1.14, tilt_deg=0, sparks=22),
    ]

    north_row = [
        draw_pixel_crescent(CELL, 80, 76, radius=64, thickness=34, start_deg=198, end_deg=-18, squash_x=1.15, squash_y=0.74, tilt_deg=-14, sparks=14),
        draw_pixel_crescent(CELL, 80, 76, radius=70, thickness=40, start_deg=-18, end_deg=198, squash_x=1.18, squash_y=0.78, tilt_deg=14, sparks=18),
        draw_pixel_crescent(CELL, 80, 76, radius=76, thickness=48, start_deg=-118, end_deg=68, squash_x=0.68, squash_y=1.12, tilt_deg=0, sparks=22),
    ]

    return build_grid([south_row, east_row, north_row, west_row])


def make_combo_gif(frames_12, east_arcs, out_path: Path):
    """Monta GIF animado do piloto leste com timing variável e arco de corte de Ogum nos impactos."""
    bg_color = (26, 32, 44, 255)
    gif_frames = []
    durations = []

    for i, char_cell in enumerate(frames_12):
        canvas = Image.new('RGBA', (CELL, CELL), bg_color)
        # Sombra firme sob os pés
        draw = ImageDraw.Draw(canvas)
        draw.ellipse((ANCHOR_X - 28, ANCHOR_Y - 5, ANCHOR_X + 28, ANCHOR_Y + 7), fill=(10, 14, 22, 180))

        # Pequeno avanço horizontal do corpo nos quadros de impacto
        lunge = 0
        if i in (1, 2):
            lunge = 5
        elif i in (5, 6):
            lunge = 8
        elif i in (9, 10):
            lunge = 11

        canvas.alpha_composite(char_cell, (lunge, 0))

        # Arco de corte sincronizado com impacto + rastro rápido formando o X no Ato 2
        if i == 1:
            canvas.alpha_composite(east_arcs[0], (lunge + 8, 0))
        elif i == 2:
            faded = east_arcs[0].copy()
            faded.putalpha(faded.getchannel('A').point(lambda a: int(a * 0.45)))
            canvas.alpha_composite(faded, (lunge + 10, 0))
        elif i == 5:
            # Rastro leve do Ato 1 + arco do Ato 2 formando o X
            ghost1 = east_arcs[0].copy()
            ghost1.putalpha(ghost1.getchannel('A').point(lambda a: int(a * 0.35)))
            canvas.alpha_composite(ghost1, (lunge + 8, 0))
            canvas.alpha_composite(east_arcs[1], (lunge + 10, 0))
        elif i == 6:
            faded = east_arcs[1].copy()
            faded.putalpha(faded.getchannel('A').point(lambda a: int(a * 0.45)))
            canvas.alpha_composite(faded, (lunge + 12, 0))
        elif i == 9:
            canvas.alpha_composite(east_arcs[2], (lunge + 10, -4))
        elif i == 10:
            faded = east_arcs[2].copy()
            faded.putalpha(faded.getchannel('A').point(lambda a: int(a * 0.50)))
            canvas.alpha_composite(faded, (lunge + 12, -2))

        gif_frames.append(canvas.convert('P', palette=Image.Palette.ADAPTIVE, colors=128))
        durations.append(TIMING_COMBO_MS[i])

    gif_frames[0].save(
        out_path,
        save_all=True,
        append_images=gif_frames[1:],
        duration=durations,
        loop=0,
        optimize=False,
    )


def verify_binary_alpha(path: Path):
    im = Image.open(path).convert('RGBA')
    alphas = set(im.getchannel('A').get_flattened_data())
    non_bin = alphas - {0, 255}
    if non_bin:
        raise AssertionError(f'{path.name} tem alfa não-binário: {sorted(non_bin)[:10]}')
    return im.size, len(alphas)


def complete_top_blade_tip(frame: Image.Image) -> Image.Image:
    """Se a lâmina vertical tocou a borda superior (y=0), completa uma ponta afilada em pixel art."""
    w, h = frame.size
    px = frame.load()
    top_xs = [x for x in range(w) if px[x, 0][3] > 0]
    if not top_xs:
        return frame
    x0, x1 = min(top_xs), max(top_xs)
    blade_w = x1 - x0 + 1
    if blade_w > 60 or blade_w < 6:
        return frame
    extra_h = max(14, int(blade_w * 1.15))
    out = Image.new('RGBA', (w, h + extra_h), (0, 0, 0, 0))
    out.alpha_composite(frame, (0, extra_h))
    opx = out.load()
    cx = (x0 + x1) / 2.0
    for dy in range(extra_h):
        # t=0 na ponta (y=0), t=1 na junção com a lâmina (y=extra_h-1)
        t = (dy + 1) / extra_h
        half = max(0.5, (blade_w / 2.0) * t)
        lx = int(round(cx - half))
        rx = int(round(cx + half))
        for x in range(max(0, lx), min(w, rx + 1)):
            if x == lx or x == rx or dy == 0:
                opx[x, dy] = (32, 46, 68, 255)
            elif x < cx:
                opx[x, dy] = (232, 240, 248, 255)
            else:
                opx[x, dy] = (154, 182, 212, 255)
    return out


def make_north_walk_fallback(north_guard_cells):
    """Fallback temporário para caminhada norte (6 quadros) derivado da guarda norte enquanto cota de imagem reseta."""
    offsets = [(0, -2), (-2, 0), (0, -3), (2, 0), (0, -2), (1, 0)]
    out = []
    for i, (dx, dy) in enumerate(offsets):
        src = north_guard_cells[i % len(north_guard_cells)]
        cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
        cell.alpha_composite(src, (dx, dy))
        out.append(cell)
    return out


def make_north_combo_fallback(north_guard_cells):
    """Fallback temporário para combo norte (12 quadros) com inclinações/avanços derivados da guarda norte."""
    # (dx, dy, flip) por quadro para leitura clara dos 3 atos até regenerar combo norte
    spec = [
        (-5, 2, False), (4, -4, False), (7, -5, False), (3, -2, False),
        (5, 2, True), (-4, -4, True), (-7, -5, True), (-3, -2, True),
        (0, -6, False), (0, -8, False), (0, 2, False), (0, 0, False),
    ]
    out = []
    for i, (dx, dy, flip) in enumerate(spec):
        src = north_guard_cells[i % len(north_guard_cells)]
        if flip:
            src = src.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
        cell = Image.new('RGBA', (CELL, CELL), (0, 0, 0, 0))
        # Clamp para manter dentro da célula
        nx = max(-10, min(10, dx))
        ny = max(-10, min(6, dy))
        cell.alpha_composite(src, (nx, ny))
        out.append(cell)
    return out


def process_strip(path: Path, count: int, fix_top_tip_first: bool = False):
    rgba = remove_magenta_bg(Image.open(path))
    raw_frames = split_horizontal_frames(rgba, count)
    if fix_top_tip_first and raw_frames:
        raw_frames[0] = complete_top_blade_tip(raw_frames[0])
    heights = sorted(measure_standing_height(f) for f in raw_frames)
    ref_h = heights[len(heights) // 2]
    scale = TARGET_BODY_H / ref_h
    return [place_in_cell(f, scale) for f in raw_frames]


def process_grid(path: Path, cols: int, rows: int):
    rgba = remove_magenta_bg(Image.open(path))
    raw_frames = split_grid_frames(rgba, cols, rows)
    heights = sorted(measure_standing_height(f) for f in raw_frames)
    ref_h = heights[len(heights) // 2]
    scale = TARGET_BODY_H / ref_h
    return [place_in_cell(f, scale) for f in raw_frames]


def run_etapa1(master_path: Path, act1_path: Path, act2_path: Path, act3_path: Path):
    master_rgba = remove_magenta_bg(Image.open(master_path))
    master_crop = master_rgba.crop(master_rgba.getbbox())
    body_h = measure_standing_height(master_crop)
    master_scale = TARGET_BODY_H / body_h
    master_cell = place_in_cell(master_crop, master_scale)

    combo_cells = []
    for act_path in (act1_path, act2_path, act3_path):
        combo_cells.extend(process_strip(act_path, 4))

    master_out = OUT_DIR / 'piloto-master-leste.png'
    combo_out = OUT_DIR / 'piloto-combo-leste-12f.png'
    arcs_out = OUT_DIR / 'arco-corte-ogum.png'
    gif_out = OUT_DIR / 'piloto-combo-leste-preview.gif'

    master_cell.save(master_out)
    build_strip(combo_cells).save(combo_out)
    arcs_sheet = build_slash_arcs_sheet()
    arcs_sheet.save(arcs_out)

    east_arcs = [arcs_sheet.crop((c * CELL, 1 * CELL, (c + 1) * CELL, 2 * CELL)) for c in range(3)]
    make_combo_gif(combo_cells, east_arcs, gif_out)

    for p in (master_out, combo_out, arcs_out):
        sz, _ = verify_binary_alpha(p)
        print(f'OK {p.name}: {sz[0]}x{sz[1]} (alfa binário)')

    manifest = {
        'celula': [CELL, CELL],
        'ancora': [ANCHOR_X, ANCHOR_Y],
        'alturaCorpoPx': TARGET_BODY_H,
        'piloto': {
            'master': master_out.name,
            'comboLeste': combo_out.name,
            'previewGif': gif_out.name,
            'quadros': 12,
            'timingMs': TIMING_COMBO_MS,
            'impactos': IMPACTO_COMBO,
        },
        'arcos': {
            'arquivo': arcs_out.name,
            'direcoes': ['south', 'east', 'north', 'west'],
            'colunas': 3,
            'celula': [CELL, CELL],
            'ancora': [ANCHOR_X, ANCHOR_Y],
        },
    }
    (OUT_DIR / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print('Manifesto gravado em', OUT_DIR / 'manifest.json')


def run_etapa2(art_dir: Path):
    def find_latest(prefix: str) -> Path:
        matches = sorted(art_dir.glob(f'{prefix}_*.jpg'))
        if not matches:
            raise FileNotFoundError(f'Não encontrado {prefix}_*.jpg em {art_dir}')
        return matches[-1]

    guarda_leste = process_strip(find_latest('guarda_leste_4f'), 4)
    guarda_sul = process_strip(find_latest('guarda_sul_4f'), 4)
    guarda_norte = process_strip(find_latest('guarda_norte_4f'), 4)
    guarda_oeste = [c.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for c in guarda_leste]

    andando_leste = process_grid(find_latest('andando_leste_6f'), 3, 2)
    andando_sul = process_grid(find_latest('andando_sul_6f'), 3, 2)
    andando_oeste = [c.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for c in andando_leste]
    andando_norte = make_north_walk_fallback(guarda_norte)

    combo_leste = (
        process_strip(find_latest('combo_leste_ato1'), 4)
        + process_strip(find_latest('combo_leste_ato2'), 4)
        + process_strip(find_latest('combo_leste_ato3'), 4)
    )
    combo_sul = (
        process_strip(find_latest('combo_sul_ato1'), 4)
        + process_strip(find_latest('combo_sul_ato2'), 4)
        + process_strip(find_latest('combo_sul_ato3'), 4, fix_top_tip_first=True)
    )
    combo_oeste = [c.transpose(Image.Transpose.FLIP_LEFT_RIGHT) for c in combo_leste]
    combo_norte = make_north_combo_fallback(guarda_norte)

    guarda_out = OUT_DIR / 'protagonista-espada-guarda-4dir.png'
    andando_out = OUT_DIR / 'protagonista-espada-andando-4dir.png'
    combo_out = OUT_DIR / 'protagonista-espada-combo-4dir.png'
    arcs_out = OUT_DIR / 'arco-corte-ogum.png'

    # Ordem das linhas: south (0), east (1), north (2), west (3)
    build_grid([guarda_sul, guarda_leste, guarda_norte, guarda_oeste]).save(guarda_out)
    build_grid([andando_sul, andando_leste, andando_norte, andando_oeste]).save(andando_out)
    build_grid([combo_sul, combo_leste, combo_norte, combo_oeste]).save(combo_out)
    build_slash_arcs_sheet().save(arcs_out)

    for p in (guarda_out, andando_out, combo_out, arcs_out):
        sz, _ = verify_binary_alpha(p)
        print(f'OK {p.name}: {sz[0]}x{sz[1]} (alfa binário)')

    manifest = json.loads((OUT_DIR / 'manifest.json').read_text())
    manifest['direcoes'] = ['south', 'east', 'north', 'west']
    manifest['folhas'] = {
        'guarda': {'arquivo': guarda_out.name, 'colunas': 4, 'linhas': 4},
        'andando': {'arquivo': andando_out.name, 'colunas': 6, 'linhas': 4},
        'combo': {'arquivo': combo_out.name, 'colunas': 12, 'linhas': 4},
        'arcos': {'arquivo': arcs_out.name, 'colunas': 3, 'linhas': 4},
    }
    manifest['notas'] = {
        'oeste': 'espelhado horizontalmente a partir do leste (padrão SNES, 100% mesma escala e timing)',
        'norte': 'guarda norte gerada dedicada; andando norte e combo norte em fallback derivado da guarda norte por limite de cota de geração de imagens (12/20 geradas antes do cooldown)',
    }
    (OUT_DIR / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    print('Manifesto atualizado para Etapa 2.')


if __name__ == '__main__':
    if len(sys.argv) >= 6 and sys.argv[1] == 'etapa1':
        run_etapa1(Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4]), Path(sys.argv[5]))
    elif len(sys.argv) >= 3 and sys.argv[1] == 'etapa2':
        run_etapa2(Path(sys.argv[2]))
    else:
        print('Uso: python3 scripts/montar_espada_v2.py [etapa1 ... | etapa2 <art_dir>]')
        sys.exit(1)
