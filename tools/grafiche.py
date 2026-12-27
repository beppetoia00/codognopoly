#!/usr/bin/env python3
"""Prepara le grafiche del gioco: da una cartella con i PNG originali (nomi come in BRIEF-GRAFICHE.md)
crea le versioni leggere in img/ e l'elenco img/manifest.js usato da TV e telefoni.
Uso:  python3 tools/grafiche.py <cartella-con-gli-originali> [altre cartelle...]
Se lo stesso file sta in più cartelle vince l'ultima. Dove ci sono più nomi ammessi vale il primo che si trova.
Un file che manca o ha un nome diverso da quello atteso viene saltato: lì il gioco tiene la grafica di riserva."""
import json, os, subprocess, sys, unicodedata, re
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRCS = sys.argv[1:] or [os.path.join(ROOT, 'codognopoly-grafiche')]
OUT = os.path.join(ROOT, 'img')
D = json.loads(subprocess.check_output(['node', '-e', "const D=require('./data.js');console.log(JSON.stringify({spaces:D.spaces.map(s=>({t:s.t,n:s.n,deck:s.deck})),tokens:D.tokens.map(t=>t.n)}))"], cwd=ROOT))

def slug(s):
    s = unicodedata.normalize('NFD', s.lower()); s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

made, missing = 0, []
def conv(rel, out, size, trim=True, fmt='webp', q=86):
    """Riduce un'immagine. Torna il percorso relativo del file creato, o None se l'originale non c'è."""
    global made
    rels = rel if isinstance(rel, list) else [rel]
    p = next((os.path.join(d, r) for r in rels for d in reversed(SRCS) if os.path.isfile(os.path.join(d, r))), None)
    if not p: missing.append(rels[0]); return None
    im = Image.open(p); im.load()
    alpha = im.mode in ('RGBA', 'LA', 'P')
    im = im.convert('RGBA' if alpha else 'RGB')
    if trim and alpha:
        box = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
        if box: im = im.crop(box)
    im.thumbnail((size, size), Image.LANCZOS)
    dst = os.path.join(OUT, out + '.' + fmt); os.makedirs(os.path.dirname(dst), exist_ok=True)
    if fmt == 'webp': im.save(dst, 'WEBP', quality=q, method=4)
    else: im.convert('RGB').save(dst, 'JPEG', quality=q, optimize=True, progressive=True)
    made += 1
    return 'img/' + out + '.' + fmt

M = {'cell': {}, 'tok': [], 'char': {}}
for i, sp in enumerate(D['spaces']):
    if sp['t'] == 'card': continue
    r = conv([f"caselle/{i:02d}-{slug(sp['n'])}.png", f"caselle/{slug(sp['n'])}.png"], f"caselle/{i:02d}", 360)
    if r: M['cell'][i] = r
M['cardCell'] = {'imp': conv('caselle/carta-imprevisto.png', 'caselle/imp', 300), 'voc': conv('caselle/carta-voci.png', 'caselle/voc', 300)}
for i, n in enumerate(D['tokens']): M['tok'].append(conv(f"pedine/{i + 1:02d}-{slug(n)}.png", f"pedine/{i + 1:02d}", 300))
for k, f in {'blow': ['soffiatore'], 'curse': ['bestemmiatore'], 'king': ['re-della-panchina'], 'tony': ['tony', 'tony-il-pizzaiolo'], 'tox': ['drogato']}.items():
    r = conv([f'carte/{x}.png' for x in f], f'carte/{f[0]}', 560)
    if r: M['char'][k] = r
M['back'] = {'imp': conv('carte/dorso-imprevisti.png', 'carte/dorso-imp', 640, False), 'voc': conv('carte/dorso-voci.png', 'carte/dorso-voc', 640, False)}
M['house'] = conv('edifici/casetta.png', 'edifici/casetta', 300); M['eco'] = conv('edifici/ecomostro.png', 'edifici/ecomostro', 420); M['crane'] = conv('edifici/gru.png', 'edifici/gru', 420)
M['coin'] = conv('moneta-rene.png', 'moneta', 128); M['logo'] = conv('logo.png', 'logo', 1100)
M['center'] = conv('tabellone-centro.png', 'centro', 1024, False, 'jpg', 82); M['lobby'] = conv('sfondo-lobby.jpg', 'lobby', 1600, False, 'jpg', 80)
os.makedirs(OUT, exist_ok=True)
open(os.path.join(OUT, 'manifest.js'), 'w', encoding='utf-8').write('/* Generato da tools/grafiche.py: non modificare a mano. */\nwindow.CIMG = ' + json.dumps(M, ensure_ascii=False, indent=1) + ';\n')
tot = sum(os.path.getsize(os.path.join(dp, f)) for dp, _, fs in os.walk(OUT) for f in fs)
print(f'{made} immagini in img/ ({tot // 1024} KB in tutto)')
if missing: print('Mancano (resta la grafica di riserva):', ', '.join(missing))
