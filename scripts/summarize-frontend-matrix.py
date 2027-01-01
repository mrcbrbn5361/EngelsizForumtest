#!/usr/bin/env python3
"""Create a reviewable Turkish route report from synthetic matrix JSON evidence."""
import argparse, json, collections, pathlib
parser=argparse.ArgumentParser()
parser.add_argument('inputs',nargs='+',type=pathlib.Path)
parser.add_argument('--output',type=pathlib.Path,required=True)
parser.add_argument('--version',default='V28.2')
args=parser.parse_args()
rows={}
for filename in args.inputs:
    data=json.loads(filename.read_text())
    for row in data['rows']:
        key=(row['route'],row['locale'],row['theme'],row['contrast'])
        if key in rows: raise SystemExit('Duplicate route-state: '+str(key))
        rows[key]=row
def md(value): return str(value).replace('|','\\|').replace('\n',' ')
def geometry(row):
    return any(c.get('overflow',0)>2 or c.get('clippedCount') or c.get('globalClippedCount') or c.get('unnamedCount') or c.get('brokenHash') for c in row['checks'])
def other(row):
    return bool(row.get('failure') or row.get('errors') or (row.get('http') or 999)>=400 or row.get('finalPath')!=row.get('expectedPath'))
def hard(row):return geometry(row) or other(row) or bool(row.get('axe',{}).get('violations'))
by_route=collections.defaultdict(list)
for r in rows.values():by_route[r['route']].append(r)
statics=[r for r in rows.values() if '/fixture-' not in r['route']]
dynamic=[r for r in rows.values() if '/fixture-' in r['route']]
width_count=sum(len(r['checks']) for r in rows.values())
axe_count=sum('axe' in r for r in rows.values())
lines=[f'# EngelsizForum — {args.version} kapsamlı arayüz matrisi','',
'> Yalnızca yerel sentetik Preview. Gerçek kullanıcı verileri kullanılmadı. Bu, WCAG sertifikası veya tüm özelliklerin çalıştığı garantisi değildir.','',
f'- Kaynak kapsamı: 44 statik + 4 dinamik sayfa şablonu. Bu raporda **{len(by_route)} rota, {len(rows)} sayfa/dil/tema/kontrast durumu ve {width_count} ekran ölçüsü gözlemi** mevcut.',
f'- Statik {len(statics)}/528, dinamik sentetik {len(dynamic)}/48 durum kaydedildi. Tam kapsamda 4.608 ekran ölçüsü gözlemi beklenir; eksik/başarısız koşular tamamlanmış sayılmaz.',
f'- {axe_count} otomatik axe taraması; {sum(hard(r) for r in rows.values())} durumda otomatik bulgu veya koşu hatası. Manuel inceleme gereken kurallar otomatik ihlal sayılmaz.',
'- 320, 390, 768, 960, 1024, 1250, 1366, 1920 piksel; TR/EN; koyu/açık/sepia; normal yazı ve yüksek kontrast + XL. Boyut, kontrast ve metin büyütme etkileri bu senaryolarda birlikte değerlendirilir.',
'- Oturumsuz gate ekranları admin, moderasyon, DM, geliştirici ve hesap işlevlerinin tamamını temsil etmez. Bunlar önceki hedefli sentetik oturum testlerinde ayrı incelendi. Gerçek içerik ve özellik sayıları doğrulanmadı.',
'- Küçük hedef ve 12 px altı metin işaretleri manuel önceliklendirme içindir; dekoratif/satır içi öğelerde tek başına WCAG ihlali kabul edilmez. Bilinçli yatay kaydırma bölgeleri ayrılır.','',
'## Rota bazlı özet','','| Rota | Durum | Ekran | Geometri/isim/anchor bulgulu durum | Axe bulgulu durum | Küçük kontrol/CTA incelemesi | Küçük metin incelemesi | Koşu/HTTP/JS/yönlendirme |','|---|---:|---:|---:|---:|---:|---:|---:|']
for route,states in sorted(by_route.items()):
    small=sum(any(c.get('shortCount') or c.get('globalShortCount') or c.get('shortActionLinkCount') for c in r['checks']) for r in states)
    tiny=sum(any(c.get('tinyCount') for c in r['checks']) for r in states)
    lines.append(f'| {md(route)} | {len(states)} | {sum(len(r["checks"]) for r in states)} | {sum(geometry(r) for r in states)} | {sum(bool(r.get("axe",{}).get("violations")) for r in states)} | {small} | {tiny} | {sum(other(r) for r in states)} |')
lines.extend(['','## Ayrıntılı durumlar ve inceleme listeleri',''])
for route,states in sorted(by_route.items()):
    lines.extend([f'### {route}',''])
    headings=collections.defaultdict(set)
    for r in states:
        for c in r['checks']:headings[r['locale']].update(c.get('h1',[]))
    if headings:lines.append('Başlıklar: '+ '; '.join(f'{l.upper()}: '+', '.join(sorted(h)) for l,h in sorted(headings.items()))+'\n')
    lines.extend(['| Dil | Tema | Kontrast | HTTP | Son rota | Ekran | Axe ihlal / elle inceleme | Kontrol + bağlantı aralığı | Bulgular |','|---|---|---|---:|---|---:|---:|---:|---|'])
    for r in sorted(states,key=lambda r:(r['locale'],r['theme'],r['contrast'])):
        checks=r['checks'];flags=[]
        for kind,key in [('taşma','overflow'),('kırpılan kontrol','clippedCount'),('ortak kırpma','globalClippedCount'),('isimsiz','unnamedCount'),('kırık anchor','brokenHash'),('küçük kontrol','shortCount'),('küçük ortak kontrol','globalShortCount'),('küçük CTA','shortActionLinkCount'),('küçük metin','tinyCount')]:
            widths=[x['width'] for x in checks if (x.get(key,0)>2 if key=='overflow' else bool(x.get(key)))]
            if widths:flags.append(kind+': '+','.join(map(str,widths)))
        if r.get('failure'):flags.append('koşu: '+r['failure'])
        if r.get('errors'):flags.append('JS: '+ '; '.join(r['errors'][:3]))
        if r.get('finalPath')!=r.get('expectedPath'):flags.append('beklenen yönlendirme: '+str(r.get('expectedPath')))
        counts=[x.get('controls',0)+x.get('links',0) for x in checks];count=f'{min(counts)}–{max(counts)}' if counts else '—'
        a=r.get('axe',{});axetext=f'{len(a.get("violations",[]))} / {a.get("incomplete","—")}' if a else '—'
        lines.append(f'| {r["locale"]} | {r["theme"]} | {r["contrast"]} | {r.get("http","—")} | {md(r.get("finalPath","—"))} | {len(checks)} | {axetext} | {count} | {md("; ".join(flags) or "Otomatik bulgu yok")} |')
    evidence=collections.defaultdict(set)
    for r in states:
        state=f'{r["locale"]}/{r["theme"]}/{r["contrast"]}'
        for x in r['checks']:
            for key in ['clipped','globalClipped','unnamed','brokenHash','short','globalShort','shortActionLinks','tiny']:
                for el in x.get(key,[]):
                    sig=(key,el.get('name',''),el.get('class',''),el.get('font',''),str(el.get('w','')),str(el.get('h','')))
                    evidence[sig].add(state+f'/{x["width"]}')
        for v in r.get('axe',{}).get('violations',[]):
            for target in v.get('targets',[]):
                evidence[('axe '+v['rule'],json.dumps(target,ensure_ascii=False),'',v.get('impact') or '','','')].add(state+'/390')
    if evidence:
        lines.extend(['','**Tespit edilen benzersiz örnekler**',''])
        for (kind,name,cls,font,w,h),occurrences in sorted(evidence.items()):
            examples=', '.join(sorted(occurrences)[:4]);suffix=f' (+{len(occurrences)-4} durum)' if len(occurrences)>4 else ''
            size=(f' — {w}×{h} px' if w and h else f' — {font}' if font else '')
            lines.append(f'- {md(kind)}: {md(name or cls or "etiket yok")}{size}; {md(examples)}{suffix}.')
    lines.append('')
args.output.write_text('\n'.join(lines)+'\n',encoding='utf-8')
print(f'{len(rows)} route states, {width_count} viewport observations, {sum(hard(r) for r in rows.values())} review states')
