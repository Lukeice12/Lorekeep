"""Compile the two-column, English CC BY 4.0 SRD 5.2.1 stat blocks (pages 258–364).
Requires Python 3.10+ and pdfplumber. No remote content is fetched.
"""
from pathlib import Path
import hashlib,sys
import json,re
import pdfplumber
from fractions import Fraction


def lines(pdf):
    for pg in pdf.pages[257:]:
        half=pg.width/2
        for left in [0,half]:
            section=pg.crop((left,0,left+half,pg.height))
            rows=[]
            for w in section.extract_words(x_tolerance=1.6,y_tolerance=2.8,extra_attrs=['fontname','size']):
                if w['top']>735: continue
                if not rows or abs(rows[-1][0]['top']-w['top'])>2.65: rows.append([])
                rows[-1].append(w)
            for row in rows:
                first=row[0]
                text=' '.join(w['text'] for w in row)
                yield [pg.page_number,round(first['x0']-left,1),round(first['size'],1),first['fontname'].split('+')[-1],text]
        pg.close()

def join(a, text, sep=' '):
    if not a:
        return text
    if a.endswith('-'):
        if re.search(r'(?:\d|[a-z]s’|non|half|self|[a-z0-9]-[a-z]+)-$',a,re.I):
            return a + text
        return a[:-1] + text
    return a + sep + text


def blocks(words):
    block = None
    kind = None
    field = None
    for page, _, size, font, raw in words:
        s = raw.replace('−', '-').replace(' ,', ',').replace(' .', '.').replace(' ;', ';')
        if size in (18, 26, 6):
            continue
        if size == 15:
            if block:
                yield block
            block = {'name':s, 'page':page, 'abilities':[], 'features':[]}
            field, kind = 'label', None
        elif size == 12:
            kind = s
            block['features'].append([kind, []])
        elif not kind:
            if size > 9:
                block['abilities'] += [int(v) for v in re.findall(r'[\-+]?\d+', s)]
            elif font == 'Optima-Bold':
                field, s = s.split(' ', 1)
                block[field] = s
            else:
                block[field] = join(block.get(field, ''), s)
        else:
            features = block['features'][-1][1]
            if font == 'Optima-BoldItalic':
                title, desc = s.split('.', 1)
                features.append([title, desc.strip()])
            elif s.startswith('Legendary Action Uses: '):
                features.append(['Uses', s[23:]])
            else:
                assert features, (page, s)
                features[-1][1] = join(features[-1][1], s, '\n' if font=='Optima-Bold' else ' ')
    yield block


def profile(v):
    name = v['name']
    key = 'srd24-' + re.sub('[^a-z0-9]+', '-', name.lower()).strip('-')
    label, alignment = v['label'].split(', ', 1)
    size, family = label.replace('Medium or Small', 'Medium').split(' ', 1)
    family = family.split(' ')[0]
    group = 'Animals' if family=='Beast' or ('Swarm' in label and 'Beast' in label) else 'Monsters'
    ac, initiative = re.match(r'^(\d+) Initiative ([-+]\d+)', v['AC']).groups()
    hp, roll = v['HP'].split(' (')
    speed = v['Speed']
    move = ['walk'] + [mode for mode in ('fly','climb','swim','burrow') if mode in speed.lower()]
    cr = float(Fraction(v['CR'].split(' ')[0]))
    xp = int(re.search(r'\((?:XP )?([\d,]+)', v['CR'])[1].rstrip(',').replace(',',''))
    abilities = v['abilities']
    assert len(abilities)==18, (name, abilities)
    scores = abilities[::3]
    assert all((n-10)//2==abilities[3*i+1] for i,n in enumerate(scores)), (name, abilities)
    # The unmarked "2" in this save in the 5.2.1 PDF lost its minus sign.
    if name=='Young White Dragon' and abilities[11]==2:
        abilities[11]=-2
    saves = [s+' '+format(abilities[3*i+2],'+d') for i,s in enumerate(('STR','DEX','CON','INT','WIS','CHA'))
             if abilities[3*i+2] != abilities[3*i+1]]
    skills = ' · '.join(saves + ([v['Skills'].replace(', ',' · ')] if 'Skills' in v else []))
    senses, passive = v['Senses'].split('Passive Perception ')
    info = []
    if label != size+' '+family:
        info.append(['Type', label])
    if senses:
        info.append(['Senses', senses.rstrip(' ;')])
    for field in ('Languages','Resistances','Immunities','Vulnerabilities','Gear'):
        if v.get(field) and v[field]!='None':
            info.append([field,v[field]])
    if 'in lair' in v['CR'].lower():
        info.append(['Lair', re.search(r'or ([\d,]+) in lair',v['CR'],re.I)[1]+' XP'])
    assert all(title and text for _,grouped in v['features'] for title,text in grouped), name
    return dict(key=key,name=name,edition='2024',page=v['page'],group=group,family=family,size=size,alignment=alignment.lower(),
                cr=int(cr) if cr.is_integer() else cr,xp=xp,ac=int(ac),initiativeBonus=int(initiative),maxHp=int(hp),
                hpRoll=roll.rstrip(')').replace(' ',''),speed=speed,movement=move,scores=scores,passive=int(passive),
                skills=skills,info=info,features=v['features'])


def generate(words):
    profiles = [profile(v) for v in blocks(words)]
    assert len(profiles)==len(set(r['key'] for r in profiles))==330
    return profiles

if __name__ == '__main__':
    source = Path(sys.argv[1])
    target = Path(__file__).resolve().parents[1] / 'public' / 'bestiary-revised.mjs'
    with pdfplumber.open(source) as pdf:
        assert len(pdf.pages)==364, 'Supply SRD_CC_v5.2.1.pdf'
        profiles = generate(lines(pdf))
    data = ',\n'.join(json.dumps(p, ensure_ascii=False, separators=(',',':')) for p in profiles)
    digest = hashlib.sha256(source.read_bytes()).hexdigest()
    target.write_text('// SRD 5.2.1 by Wizards of the Coast LLC, CC BY 4.0. See SRD.md.\n'
                      '// Generated by scripts/prepare-revised-bestiary.py from PDF SHA256 '+digest+'\n'
                      'export const revised=[\n'+data+'\n];\n', encoding='utf-8', newline='\n')
    print(f'{len(profiles)} stat blocks from SRD 5.2.1')
