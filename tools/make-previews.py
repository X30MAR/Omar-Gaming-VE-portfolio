#!/usr/bin/env python3
"""Creates the tiny blur-up previews in assets/images/previews/ (needs: pip install pillow).
Run from the project root:  python3 tools/make-previews.py
Originals are only read, never modified. A preview is (re)made for every image in
assets/images/thumbnails/ and for assets/images/hero-portrait.webp. Same file name, .webp extension."""
import os,sys
from PIL import Image
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out=os.path.join(root,'assets/images/previews');os.makedirs(out,exist_ok=True)
srcs=[os.path.join(root,'assets/images/hero-portrait.webp')]
tdir=os.path.join(root,'assets/images/thumbnails')
srcs+=[os.path.join(tdir,f) for f in sorted(os.listdir(tdir)) if f.lower().endswith(('.png','.jpg','.jpeg','.webp','.gif'))]
for s in srcs:
    im=Image.open(s);im.load();im=im.convert('RGBA' if im.mode in('RGBA','LA','P') and 'A' in im.convert('RGBA').getbands() and im.convert('RGBA').getchannel('A').getextrema()[0]<255 else 'RGB')
    im.thumbnail((48,48),Image.LANCZOS)
    dst=os.path.join(out,os.path.splitext(os.path.basename(s))[0]+'.webp');im.save(dst,'WEBP',quality=70,method=6)
    print(f'{os.path.relpath(dst,root):<58}{im.size[0]}x{im.size[1]}  {os.path.getsize(dst)} bytes')
