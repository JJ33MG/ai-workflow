import random
random.seed(4)
W=1500
def houses(y,h0,h1,col,seed,win=0,wc=''):
    random.seed(seed); x=-20; o=''
    while x<W:
        w=random.randint(110,190); h=random.randint(h0,h1); t=y-h
        o+=f'<path d="M{x} {y} V{t} L{x+w*.5} {t-38} L{x+w} {t} V{y}Z" fill="{col}"/>'
        cx=x+w*random.choice([.12,.7]); o+=f'<rect x="{cx}" y="{t-62}" width="26" height="70" fill="{col}"/><rect x="{cx+3}" y="{t-74}" width="7" height="14" fill="{col}"/><rect x="{cx+15}" y="{t-74}" width="7" height="14" fill="{col}"/>'
        for r in range(int(h//86)):
            for c in range(2):
                if win and random.random()<win:
                    a,b=x+w*(.2+.4*c),t+34+r*86
                    o+=f'<g opacity="{random.uniform(.35,.8):.2f}"><rect x="{a:.0f}" y="{b}" width="24" height="38" fill="{wc}"/><path d="M{a+12:.0f} {b} v38 M{a:.0f} {b+18} h24" stroke="{col}" stroke-width="3"/></g>'
        x+=w
    return o
def lamp(x,y,s,on=1):
    g=f'<circle cx="0" cy="-330" r="330" fill="url(#gl)"/>' if on else ''
    f='#ffe2a0' if on else '#3a4660'
    return f'''<g transform="translate({x} {y}) scale({s})">{g}<ellipse cx="0" cy="6" rx="{190 if on else 0}" ry="34" fill="url(#gl)" opacity=".9"/>
<path d="M-26 0 h52 l-8 -26 h-36Z M-12 -26 h24 l-6 -110 h-12Z M-7 -130 h14 l-3 -166 h-8Z" fill="#0b1020"/><rect x="-46" y="-262" width="92" height="7" rx="3" fill="#0b1020"/>
<path d="M-20 -288 h40 l18 -74 h-76Z" fill="{f}"/><path d="M-20 -288 h40 l18 -74 h-76Z M0 -288 v-74" fill="none" stroke="#0b1020" stroke-width="6"/><path d="M-46 -362 h92 l-26 -30 h-40Z M-7 -392 h14 v-20 h-14Z" fill="#0b1020"/></g>'''
stars=''.join(f'<circle cx="{random.randint(0,W)}" cy="{random.randint(0,560)}" r="{random.uniform(.8,2.4):.1f}" fill="#fff" opacity="{random.uniform(.25,.7):.2f}"/>' for _ in range(70))
man='''<g transform="translate(560 1335) scale(1.18)" fill="#070b18"><circle cx="0" cy="-236" r="23"/><rect x="-24" y="-256" width="48" height="14"/><path d="M-32 -250 q32 -12 64 0 l-8 -6 q-4 -30 -24 -30 q-20 0 -24 30Z"/>
<path d="M-26 -214 q26 -14 50 2 q16 44 20 122 l-34 8 h-40 q-10 -70 4 -132Z"/><path d="M-26 -90 l-22 82 h-14 v10 h34 l26 -80Z M4 -90 l30 80 v12 h32 v-10 l-16 -4 l-16 -84Z"/>
<path d="M18 -200 q34 30 44 58 l-10 8 q-28 -20 -44 -40Z"/>
<g transform="rotate(-17 0 -196)"><path d="M-190 -214 h360 v8 h-360Z M-190 -184 h360 v8 h-360Z"/>'''+''.join(f'<rect x="{x}" y="-214" width="7" height="36"/>' for x in range(-176,170,38))+'''</g>
<path d="M58 -140 v14" stroke="#070b18" stroke-width="4"/><path d="M46 -126 h24 l5 32 h-34Z"/><path d="M51 -120 h14 l3 21 h-20Z" fill="#ffdc93"/><circle cx="58" cy="-108" r="80" fill="url(#gl)" opacity=".8"/></g>'''
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {W}" width="{W}" height="{W}"><defs><linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#0d1530"/><stop offset=".5" stop-color="#27325a"/><stop offset=".78" stop-color="#6d5a78"/><stop offset=".92" stop-color="#c98f6f"/></linearGradient>
<linearGradient id="road" x2="0" y2="1"><stop offset="0" stop-color="#1c2440"/><stop offset="1" stop-color="#0a0f20"/></linearGradient>
<linearGradient id="fog" x2="0" y2="1"><stop offset="0" stop-color="#8a7690" stop-opacity="0"/><stop offset="1" stop-color="#a98a8e" stop-opacity=".45"/></linearGradient>
<radialGradient id="gl"><stop offset="0" stop-color="#ffe3a3" stop-opacity=".85"/><stop offset=".18" stop-color="#ffcf7d" stop-opacity=".42"/><stop offset=".5" stop-color="#ffbe62" stop-opacity=".12"/><stop offset="1" stop-color="#ffbe62" stop-opacity="0"/></radialGradient></defs>
<rect width="{W}" height="{W}" fill="url(#sky)"/>{stars}{houses(1200,190,300,'#4c4a6b',2)}<rect y="850" width="{W}" height="360" fill="url(#fog)"/>{houses(1240,200,330,'#262e50',9,.28,'#f2c37d')}
<rect y="1236" width="{W}" height="264" fill="url(#road)"/><path d="M0 1262 H{W}" stroke="#33406a" stroke-width="4"/>
{lamp(1330,1262,.62)}{lamp(1090,1290,.86)}{lamp(250,1330,1.12,0)}{man}

<g fill="#fbeed3" text-anchor="middle" font-family="CV,serif"><text x="750" y="215" font-size="58" fill="#e9c999">The Slow Lamplighter · Episode 1</text><text x="750" y="400" font-size="150">A Quiet Evening in</text><text x="750" y="580" font-size="168">Gaslit London</text></g></svg>'''
open('c.svg','w').write(svg)
