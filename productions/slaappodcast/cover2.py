# Picture for episode 2 (The Night Mail): writes c.svg in the current folder.
import random
random.seed(8); W=1500; I='#0b1020'
stars=''.join(f'<circle cx="{random.randint(0,W)}" cy="{random.randint(0,820)}" r="{random.uniform(.8,2.4):.1f}" fill="#fff" opacity="{random.uniform(.25,.7):.2f}"/>' for _ in range(90))
Y=1208  # top of the rails
def wheel(x,r): return f'<circle cx="{x}" cy="{Y-r}" r="{r}" fill="{I}"/><circle cx="{x}" cy="{Y-r}" r="{r*.62}" fill="none" stroke="#2b3659" stroke-width="4"/>'
def coach(x,w,wins,door=None):
    o=f'<path d="M{x} {Y-32} v-112 q0 -16 16 -18 h{w-32} q16 2 16 18 v112Z" fill="{I}"/><rect x="{x+6}" y="{Y-60}" width="{w-12}" height="4" fill="#2b3659"/>'
    for a in wins: o+=f'<circle cx="{x+a+16}" cy="{Y-106}" r="62" fill="url(#gl)" opacity=".55"/><rect x="{x+a}" y="{Y-128}" width="32" height="44" rx="4" fill="#ffd98f"/>'
    if door is not None: o+=f'<circle cx="{x+door+30}" cy="{Y-96}" r="150" fill="url(#gl)" opacity=".8"/><rect x="{x+door}" y="{Y-140}" width="60" height="104" fill="#ffe2a0"/><circle cx="{x+door+32}" cy="{Y-117}" r="10" fill="{I}"/><path d="M{x+door+19} {Y-36} v-52 q0 -17 13 -17 q13 0 13 17 v52Z" fill="{I}"/>'
    return o+''.join(wheel(x+a,20) for a in (42,w-42))
eng=f'''<g transform="translate(1040 0)"><circle cx="318" cy="{Y-88}" r="230" fill="url(#gl)" opacity=".8"/><path d="M0 {Y-34} v-86 h92 v86Z" fill="{I}"/><path d="M108 {Y-34} v-132 h78 v10 h-10 v40 h130 q14 0 14 16 v66Z" fill="{I}"/><rect x="122" y="{Y-144}" width="34" height="34" fill="#ffb765"/><path d="M262 {Y-112} v-64 l-7 -12 h38 l-7 12 v64Z M210 {Y-112} q0 -26 18 -26 t18 26Z M300 {Y-36} h40 v-10 h-40Z" fill="{I}"/><rect x="318" y="{Y-100}" width="14" height="20" rx="3" fill="#fff0c4"/>{wheel(26,20)}{wheel(70,20)}{wheel(140,42)}{wheel(222,42)}{wheel(288,20)}</g>'''
steam=''.join(f'<ellipse cx="{1312-i*78}" cy="{Y-206-i*17-(i%2)*10}" rx="{30+i*11}" ry="{18+i*5.5}" fill="#cfd3ea" filter="url(#bl)" opacity="{.6*(1-i/11):.2f}"/>' for i in range(11))
trees=''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.9}" fill="#1a2244"/><rect x="{x-4}" y="{y}" width="8" height="{r*1.5}" fill="#1a2244"/>' for x,y,r in ((92,1056,40),(150,1072,30),(1392,1050,36),(1448,1066,28)))
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {W}" width="{W}" height="{W}"><defs><linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#0d1530"/><stop offset=".5" stop-color="#27325a"/><stop offset=".72" stop-color="#5d5576"/></linearGradient><linearGradient id="fog" x2="0" y2="1"><stop offset="0" stop-color="#a7a3c4" stop-opacity="0"/><stop offset=".6" stop-color="#a7a3c4" stop-opacity=".34"/><stop offset="1" stop-color="#a7a3c4" stop-opacity="0"/></linearGradient>
<radialGradient id="gl"><stop offset="0" stop-color="#ffe3a3" stop-opacity=".85"/><stop offset=".18" stop-color="#ffcf7d" stop-opacity=".42"/><stop offset=".5" stop-color="#ffbe62" stop-opacity=".12"/><stop offset="1" stop-color="#ffbe62" stop-opacity="0"/></radialGradient><filter id="bl" x="-50%" y="-80%" width="200%" height="260%"><feGaussianBlur stdDeviation="13"/></filter></defs>
<rect width="{W}" height="{W}" fill="url(#sky)"/>{stars}<circle cx="1180" cy="760" r="300" fill="url(#gl)" opacity=".45"/><circle cx="1180" cy="760" r="58" fill="#f3e9cf"/>
<path d="M0 1000 Q220 850 460 930 T900 900 T1240 940 T1500 880 V1500 H0Z" fill="#3b4268"/><path d="M0 1080 Q300 960 620 1040 T1160 1030 T1500 1000 V1500 H0Z" fill="#283155"/><rect y="980" width="{W}" height="210" fill="url(#fog)"/>{trees}
<path d="M0 {Y+4} H{W} V{W} H0Z" fill="#141b36"/>{steam}{coach(-60,340,(90,170,250))}{coach(296,360,(40,280),150)}{coach(672,352,(60,150,240))}<path d="M270 {Y-44} h40 M646 {Y-44} h40 M1016 {Y-44} h40" stroke="{I}" stroke-width="7"/>{eng}
<path d="M0 {Y+3} H{W}" stroke="#55618f" stroke-width="5"/><path d="M0 {Y+26} H{W}" stroke="#0e142b" stroke-width="22" stroke-dasharray="34 22"/>
<ellipse cx="480" cy="{Y+76}" rx="230" ry="34" fill="url(#gl)" opacity=".55"/><path d="M0 1390 Q500 1330 960 1376 T1500 1350 V1500 H0Z" fill="#0b1126"/>
<g fill="#fbeed3" text-anchor="middle" font-family="CV,serif"><text x="750" y="205" font-size="58" fill="#e9c999">The Slow Lamplighter · Episode 2</text><text x="750" y="400" font-size="178">The Night Mail</text><text x="750" y="540" font-size="76">A Quiet Train to Scotland, 1870s</text></g></svg>'''
open('c.svg','w').write(svg)
