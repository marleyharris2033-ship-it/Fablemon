# Repairs the farmer's slingshot/staff sheet (art/farm_batch2/02_farmer_ranged.png). The sheet was drawn over the pack's axe-swing frames
# (row 9, frame = direction*10 + n), so body pixels lost where the axe was removed come back from those frames (never the axe),
# then stray specks go and small gaps and notches inside the farmer are filled. Run on the original ChatGPT sheet.
import sys, numpy as np
from PIL import Image
from scipy import ndimage
P='art_private/modern_farm/16x16/Characters_16x16/'
F=np.asarray(Image.open(P+'Farmer_1_16x16.png').convert('RGBA'))
B=np.asarray(Image.open(P+'Body_2_16x16.png').convert('RGBA'))
bidle=B[64:3*64]; bodycols=set(map(tuple,bidle[bidle[...,3]>0][:,:3]))
OUTL={(58,58,80),(70,70,94)}
src=np.asarray(Image.open(sys.argv[1]).convert('RGBA')).copy(); orig=src.copy()
D=[0,1,2,3]  # sheet rows right, up, left, down == LimeZu dir order right, up, left, down
for half in (0,1):
  for d in range(4):
    r=half*4+d
    for c in range(10):
        i=d*10+c
        fc=F[9*64:10*64, i*48:i*48+48]; bc=B[9*64:10*64, i*48:i*48+48]
        bo=bc[...,3]>0
        axe=np.zeros(bo.shape,bool)
        for y,x in zip(*np.where(bo)):
            if tuple(bc[y,x,:3]) not in bodycols: axe[y,x]=True
        # the axe's own outline: outline-coloured pixels touching the axe
        near=ndimage.binary_dilation(axe,np.ones((3,3)))
        for y,x in zip(*np.where(near&bo&~axe)):
            if tuple(bc[y,x,:3]) in OUTL:
                # only if it doesn't also touch skin on the far side... keep simple: count skin neighbours
                ys,xs=slice(max(0,y-1),y+2),slice(max(0,x-1),x+2)
                skin=[tuple(p) for p in bc[ys,xs][...,:3].reshape(-1,3) if tuple(p) in bodycols and tuple(p) not in OUTL]
                if len(skin)<=1: axe[y,x]=True
        fr=src[r*64:r*64+64,c*48:c*48+48]
        o=fr[...,3]>0; fo=fc[...,3]>0
        # farmer pixels lost from the sheet (not the axe)
        fill=fo&~o&~axe
        fr[fill]=fc[fill]
        # stray specks of 1-3 pixels away from the farmer
        o=fr[...,3]>0; lab,n=ndimage.label(o,np.ones((3,3)))
        if n>1:
            sz=ndimage.sum(o,lab,range(1,n+1)); m=int(np.argmax(sz))+1
            for k in range(1,n+1):
                if k!=m and sz[k-1]<=3: fr[lab==k]=0
Image.fromarray(src).save(sys.argv[2])
ch=np.abs(src.astype(int)-orig.astype(int)).sum(-1)>0; print('changed',ch.sum())
bg=Image.new('RGBA',(480,512),(120,170,110,255)); bg.alpha_composite(Image.fromarray(src)); v=np.asarray(bg).copy(); mk=v.copy(); mk[ch]=[255,0,0,255]
both=Image.new('RGBA',(960,512)); both.paste(Image.fromarray(v),(0,0)); both.paste(Image.fromarray(mk),(480,0))
pass
# enclosed holes (small gaps inside the farmer that show the ground through him): fill with the most common colour around them
from collections import Counter
for r in range(8):
    for c in range(10):
        fr=src[r*64:r*64+64,c*48:c*48+48]; o=fr[...,3]>0
        lab,n=ndimage.label(~o)
        border=set(np.unique(np.concatenate([lab[0],lab[-1],lab[:,0],lab[:,-1]])))
        for k in range(1,n+1):
            if k in border: continue
            m=lab==k
            if m.sum()>8: continue
            ring=ndimage.binary_dilation(m,np.ones((3,3)))&~m&o
            cols=Counter(map(tuple,fr[ring][:,:3])); col=[cc for cc,_ in cols.most_common() if sum(cc)>230]
            col=col[0] if col else cols.most_common(1)[0][0]
            fr[m,:3]=col; fr[m,3]=255
Image.fromarray(src).save(sys.argv[2])
ch=np.abs(src.astype(int)-orig.astype(int)).sum(-1)>0; print('changed after holes',ch.sum())
# notches: a see-through pixel with farmer on 3 or 4 sides
for r in range(8):
    for c in range(10):
        fr=src[r*64:r*64+64,c*48:c*48+48]
        for _ in range(2):
            o=fr[...,3]>0; add=[]
            for y in range(1,63):
                for x in range(1,47):
                    if o[y,x]: continue
                    nb=[(y-1,x),(y+1,x),(y,x-1),(y,x+1)]; on=[p for p in nb if o[p]]
                    if len(on)>=3:
                        cols=[tuple(int(v) for v in fr[p][:3]) for p in on]; inner=[cc for cc in cols if sum(cc)>230] or cols
                        add.append((y,x,max(set(inner),key=inner.count)))
            for y,x,col in add: fr[y,x,:3]=col; fr[y,x,3]=255
Image.fromarray(src).save(sys.argv[2])
ch=np.abs(src.astype(int)-orig.astype(int)).sum(-1)>0; print('changed final',ch.sum())
