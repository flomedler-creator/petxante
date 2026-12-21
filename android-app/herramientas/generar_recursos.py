# PETXANTE Android — genera iconos de lanzador y splash con la imagen de Nimbu.
# Uso: python herramientas/generar_recursos.py  (desde PETXANTE-Android)
# Sobrescribe los PNG de res/mipmap-* y res/drawable*/splash.png; no toca el
# proyecto web original.

import glob
import os
import sys

from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(RAIZ, 'android', 'app', 'src', 'main', 'res')
RETRATO = os.path.join(RAIZ, 'app', 'assets', 'criaturas', 'nimbu', 'retrato.webp')

ROSA_ARRIBA = (255, 231, 242)
ROSA_ABAJO = (255, 179, 209)
BLANCO = (255, 255, 255)

FUENTES = [
    r'C:\Windows\Fonts\segoeuib.ttf',
    r'C:\Windows\Fonts\arialbd.ttf',
    r'C:\Windows\Fonts\calibrib.ttf',
]


def cargar_nimbu():
    img = Image.open(RETRATO).convert('RGBA')
    caja = img.getchannel('A').getbbox()
    return img.crop(caja) if caja else img


def fondo_rosa(w, h):
    img = Image.new('RGB', (w, h), BLANCO)
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        color = tuple(round(ROSA_ARRIBA[i] * (1 - t) + ROSA_ABAJO[i] * t) for i in range(3))
        d.line([(0, y), (w, y)], fill=color)
    return img


def pegar_centrado(destino, sprite, alto, cx=None, cy=None):
    w, h = sprite.size
    escala = alto / h
    nuevo = sprite.resize((max(1, round(w * escala)), max(1, round(alto))), Image.Resampling.LANCZOS)
    x = round((destino.width - nuevo.width) / 2 if cx is None else cx - nuevo.width / 2)
    y = round((destino.height - nuevo.height) / 2 if cy is None else cy - nuevo.height / 2)
    destino.alpha_composite(nuevo, (x, y))


def mascara_redondeada(w, h, radio):
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w - 1, h - 1], radius=radio, fill=255)
    return m


def mascara_circular(w, h):
    m = Image.new('L', (w, h), 0)
    ImageDraw.Draw(m).ellipse([0, 0, w - 1, h - 1], fill=255)
    return m


def icono_legacy(tam, nimbu, redondo):
    img = fondo_rosa(tam, tam).convert('RGBA')
    d = ImageDraw.Draw(img, 'RGBA')
    d.ellipse([tam * 0.10, tam * 0.10, tam * 0.90, tam * 0.90], fill=(255, 255, 255, 235))
    pegar_centrado(img, nimbu, tam * 0.62)
    if redondo:
        img.putalpha(mascara_circular(tam, tam))
    else:
        img.putalpha(mascara_redondeada(tam, tam, round(tam * 0.22)))
    return img


def icono_adaptativo(tam, nimbu):
    img = Image.new('RGBA', (tam, tam), (0, 0, 0, 0))
    d = ImageDraw.Draw(img, 'RGBA')
    d.ellipse([tam * 0.17, tam * 0.17, tam * 0.83, tam * 0.83], fill=(255, 255, 255, 235))
    pegar_centrado(img, nimbu, tam * 0.46)
    return img


def fuente(nombre, tam):
    for ruta in FUENTES:
        try:
            return ImageFont.truetype(ruta, tam)
        except OSError:
            continue
    return ImageFont.load_default()


def texto_centrado(d, ancho, y, texto, fnt, relleno, contorno, grosor):
    caja = d.textbbox((0, 0), texto, font=fnt, stroke_width=grosor)
    ancho_texto = caja[2] - caja[0]
    d.text(((ancho - ancho_texto) / 2 - caja[0], y), texto, font=fnt, fill=relleno,
           stroke_width=grosor, stroke_fill=contorno)


def splash(w, h, nimbu):
    img = fondo_rosa(w, h).convert('RGBA')
    d = ImageDraw.Draw(img, 'RGBA')
    base = min(w, h)
    cx, cy = w / 2, h * 0.44
    radio = base * 0.24
    # halo suave
    d.ellipse([cx - radio * 1.22, cy - radio * 1.22, cx + radio * 1.22, cy + radio * 1.22],
              fill=(255, 255, 255, 70))
    d.ellipse([cx - radio, cy - radio, cx + radio, cy + radio], fill=(255, 255, 255, 235))
    pegar_centrado(img, nimbu, radio * 1.42, cx, cy)
    # título
    tam_fuente = max(14, round(base * 0.085))
    fnt = fuente('titulo', tam_fuente)
    grosor = max(1, round(tam_fuente * 0.055))
    texto_centrado(d, w, cy + radio * 1.35, 'PETXANTE', fnt, BLANCO, (255, 122, 170, 255), grosor)
    return img.convert('RGB')


def main():
    if not os.path.exists(RETRATO):
        print('No existe', RETRATO)
        sys.exit(1)
    nimbu = cargar_nimbu()

    generados = 0
    # Iconos clásicos y adaptativos: el tamaño se toma del archivo existente.
    for ruta in sorted(glob.glob(os.path.join(RES, 'mipmap-*', 'ic_launcher.png'))):
        tam = Image.open(ruta).width
        icono_legacy(tam, nimbu, redondo=False).save(ruta, 'PNG', optimize=True)
        generados += 1
    for ruta in sorted(glob.glob(os.path.join(RES, 'mipmap-*', 'ic_launcher_round.png'))):
        tam = Image.open(ruta).width
        icono_legacy(tam, nimbu, redondo=True).save(ruta, 'PNG', optimize=True)
        generados += 1
    for ruta in sorted(glob.glob(os.path.join(RES, 'mipmap-*', 'ic_launcher_foreground.png'))):
        tam = Image.open(ruta).width
        icono_adaptativo(tam, nimbu).save(ruta, 'PNG', optimize=True)
        generados += 1
    # Splash: mismo tamaño que cada archivo existente.
    for ruta in sorted(glob.glob(os.path.join(RES, 'drawable*', 'splash.png'))):
        w, h = Image.open(ruta).size
        splash(w, h, nimbu).save(ruta, 'PNG', optimize=True)
        generados += 1

    print('Recursos generados:', generados)


if __name__ == '__main__':
    main()
