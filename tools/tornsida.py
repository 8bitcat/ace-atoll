# Tornsidan med före och efter:  python tools/tornsida.py   (bilderna från tools/omritning.mjs)
import os, glob
from PIL import Image
IN='tools/out/omritning'; UT='D:/GamesProjects/kontrolltorn/app/rapporter/gor-ett-spel-likande-racket-rivals-omritning'; os.makedirs(UT+'/b',exist_ok=True)
G=[('start','Startskärmen','Fem öar, ny logga, nya figurer',['start-']),('match','Matcherna','Alla 21 rivaler på sina banor',['match-','dubbel']),('ultra','Superslagen','',['ultra']),('hjaltar','Hjältarna','Nio hjältar och fem bossar',['hjalte-']),('menyer','Menyerna','Ikoner, kort, knappar och paneler',['meny-']),('ovrigt','Guide, paus och resultat','',['guide','paus','resultat'])]
N={'oarna':'Öarna','butik':'Butiken','gava':'Dagens gåva','vanner':'Vänner','installningar':'Inställningar','flerspel':'Fler spel','cupen':'Ö-cupen','dubbel':'Dubbel','traning':'Träningsplanen','utmaning':'Dagens utmaning','racketar':'Racketarna','uppgradera':'Uppgraderingar','lavaklippan':'Lavaklippan','korallrevet':'Korallrevet'}
alla=sorted(os.path.basename(f)[:-9] for f in glob.glob(IN+'/*-fore.png')); h=''; n=0
for i,r,u,P in G:
    S=[s for s in alla if any(s.startswith(p) for p in P)]
    h+=f'<section id="{i}"><h2>{r} <span>{u} · {len(S)} vyer</span></h2><div class="rad">'
    for s in S:
        for t in ('fore','efter'):
            a=Image.open(f'{IN}/{s}-{t}.png').convert('RGB'); a.thumbnail((640,1400)); a.save(f'{UT}/b/{s}-{t}.jpg',quality=84,optimize=True)
        k=s.split('-')[-1]; namn=N.get(k,k.capitalize()); n+=1; w,hh=a.size
        h+=f'<div class="par"><h3>{namn}</h3><figure><img loading="lazy" width="{w}" height="{hh}" src="b/{s}-fore.jpg" alt="{namn} före"><figcaption>Före</figcaption></figure><figure><img loading="lazy" width="{w}" height="{hh}" src="b/{s}-efter.jpg" alt="{namn} efter"><figcaption class="e">Efter</figcaption></figure></div>'
    h+='</div></section>'
Image.open('app/out/fore/app/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png' if os.path.exists('app/out/fore/app/ios') else 'tools/out/ikon-fore.png').convert('RGB').resize((512,512)).save(UT+'/b/ikon-fore.jpg',quality=88)
Image.open('app/ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png').resize((512,512)).save(UT+'/b/ikon-efter.jpg',quality=88)
ark=Image.open('tools/out/ikoner.png'); b=Image.new('RGB',ark.size,(28,74,118)); b.paste(ark,(0,0),ark); b.save(UT+'/b/ikoner.jpg',quality=88)
ik='<section id="ikon"><h2>Appikonen och ikonerna <span>105 egna ikoner och porträtt i stället för emojier</span></h2><div class="rad"><div class="par"><h3>Appikonen</h3><figure><img src="b/ikon-fore.jpg" alt="Appikonen före"><figcaption>Före</figcaption></figure><figure><img src="b/ikon-efter.jpg" alt="Appikonen efter"><figcaption class="e">Efter</figcaption></figure></div></div><img class="ark" src="b/ikoner.jpg" alt="Alla nya ikoner"></section>'
nav=''.join(f'<a href="#{i}">{r}</a>' for i,r,_,_ in G)+'<a href="#ikon">Ikonerna</a>'
open(UT+'/index.html','w',encoding='utf8').write(f'''<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Poly Racket – omritningen, före och efter</title><style>
body{{margin:0;background:#0f2c4a;color:#fff8e8;font:16px/1.5 system-ui,sans-serif}}header{{background:linear-gradient(114deg,#3fc6da 0 30%,#2cbdd4 30% 70%,#1583ac 70%);padding:18px 20px}}h1{{margin:0 0 4px;font-size:24px}}header p{{margin:0;max-width:70ch}}
nav{{position:sticky;top:0;background:#0f2c4aee;padding:4px 12px;overflow-x:auto;white-space:nowrap;z-index:2}}nav a{{display:inline-block;color:#ffc83d;text-decoration:none;padding:10px 12px 10px 0;font-size:15px}}main{{max-width:1500px;margin:0 auto;padding:12px}}section{{margin:0 0 28px;scroll-margin-top:52px}}h2{{font-size:20px}}h2 span{{font-size:14px;color:#a9c3da;font-weight:400}}h3{{grid-column:1/-1;margin:0;font-size:16px}}
.rad{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,440px),1fr));gap:12px}}.par{{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#1b4570;padding:10px;clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px)}}figure{{margin:0}}img{{width:100%;height:auto;display:block}}figcaption{{font-size:14px;color:#a9c3da}}figcaption.e{{color:#8be07a;font-weight:600}}.ark{{margin-top:12px;max-width:1000px}}
</style></head><body><header><h1>Poly Racket – all grafik omritad</h1><p>{n} vyer före och efter. Samma low poly-stil, men allt är byggt på nytt: öarna, figurerna, racketarna, ikonerna, loggan, menyerna och appikonen.</p></header><nav>{nav}</nav><main>{h}{ik}</main></body></html>''')
print(n,'vyer')
