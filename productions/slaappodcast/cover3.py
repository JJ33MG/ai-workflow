# Picture for episode 3 (The Lighthouse): writes c.svg in the current folder.
import random
random.seed(11); W=1500; I='#0b1020'; H=1150  # horizon
stars=''.join(f'<circle cx="{random.randint(0,W)}" cy="{random.randint(0,1000)}" r="{random.uniform(.8,2.4):.1f}" fill="#fff" opacity="{random.uniform(.25,.7):.2f}"/>' for _ in range(120))
LX,LY=1040,800  # the lamp
def beam(dx,y1,y2,o): return f'<path d="M{LX} {LY-9} L{LX+dx} {y1} V{y2} L{LX} {LY+9}Z" fill="url(#{"bl" if dx<0 else "br"})" opacity="{o}"/>'
waves=''.join(f'<path d="M{x} {y} q{w/2} -7 {w} 0" stroke="#5b6794" stroke-width="3" fill="none" opacity="{o:.2f}"/>' for x,y,w,o in ((random.randint(0,W),random.randint(H+25,1400),random.randint(50,150),random.uniform(.25,.6)) for _ in range(42)))
tower=f'''<path d="M{LX-62} 1178 L{LX-40} 862 H{LX+40} L{LX+62} 1178Z" fill="#d9dbe8"/><path d="M{LX+10} 862 H{LX+40} L{LX+62} 1178 H{LX+16}Z" fill="#9aa1c0"/>
<rect x="{LX-9}" y="915" width="16" height="26" rx="7" fill="#ffd98f"/><rect x="{LX-10}" y="1015" width="17" height="28" rx="7" fill="{I}"/><path d="M{LX-14} 1178 v-44 q0 -14 14 -14 q14 0 14 14 v44Z" fill="{I}"/>
<rect x="{LX-58}" y="848" width="116" height="14" rx="3" fill="{I}"/><path d="M{LX-56} 848 v-26 h112 v26 M{LX-28} 848 v-26 M{LX+28} 848 v-26" stroke="{I}" stroke-width="4" fill="none"/>
<rect x="{LX-31}" y="764" width="62" height="84" fill="#ffe9b4"/><path d="M{LX-31} 764 v84 M{LX+31} 764 v84 M{LX-11} 764 v84 M{LX+11} 764 v84" stroke="{I}" stroke-width="4"/><path d="M{LX-42} 766 q42 -58 84 0Z" fill="{I}"/><path d="M{LX} 740 v-26" stroke="{I}" stroke-width="5"/><circle cx="{LX}" cy="732" r="8" fill="{I}"/>'''
house=f'''<path d="M1132 1188 v-62 h152 v62Z" fill="#c3c7da"/><path d="M1118 1130 l28 -46 h124 l28 46Z" fill="{I}"/><rect x="1240" y="1068" width="18" height="34" fill="{I}"/><circle cx="1171" cy="1156" r="70" fill="url(#gl)" opacity=".5"/><rect x="1158" y="1140" width="26" height="30" fill="#ffd98f"/><rect x="1228" y="1140" width="26" height="30" fill="#ffd98f"/><path d="M1088 1150 h50 v36 h-50Z" fill="#9aa1c0"/>'''
boat=f'''<g transform="translate(400 1296)"><ellipse cx="0" cy="34" rx="150" ry="9" fill="#0a1024" opacity=".6"/><path d="M-120 0 q120 22 240 -4 q-14 36 -44 38 h-150 q-34 -4 -46 -34Z" fill="{I}"/>
<circle cx="-26" cy="-62" r="15" fill="{I}"/><path d="M-46 8 q-4 -52 20 -54 q24 2 24 54Z" fill="{I}"/><path d="M-20 -28 L30 -8" stroke="{I}" stroke-width="11" stroke-linecap="round"/><path d="M44 -20 L-32 50" stroke="{I}" stroke-width="6"/>
<circle cx="64" cy="-52" r="15" fill="{I}"/><path d="M44 8 q-4 -46 20 -48 q24 2 24 48Z" fill="{I}"/><circle cx="104" cy="-24" r="70" fill="url(#gl)" opacity=".8"/><rect x="97" y="-34" width="14" height="20" rx="3" fill="#ffe2a0"/></g>'''
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {W}" width="{W}" height="{W}"><defs><linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#0d1530"/><stop offset=".5" stop-color="#27325a"/><stop offset=".77" stop-color="#6d5a78"/></linearGradient><linearGradient id="sea" x2="0" y2="1"><stop offset="0" stop-color="#3d466f"/><stop offset="1" stop-color="#0f1732"/></linearGradient>
<linearGradient id="bl" gradientUnits="userSpaceOnUse" x1="{LX}" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#ffe9b4" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9b4" stop-opacity="0"/></linearGradient><linearGradient id="br" gradientUnits="userSpaceOnUse" x1="{LX}" y1="0" x2="1620" y2="0"><stop offset="0" stop-color="#ffe9b4" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9b4" stop-opacity="0"/></linearGradient>
<radialGradient id="gl"><stop offset="0" stop-color="#ffe3a3" stop-opacity=".85"/><stop offset=".18" stop-color="#ffcf7d" stop-opacity=".42"/><stop offset=".5" stop-color="#ffbe62" stop-opacity=".12"/><stop offset="1" stop-color="#ffbe62" stop-opacity="0"/></radialGradient></defs>
<rect width="{W}" height="{W}" fill="url(#sky)"/>{stars}<rect y="{H}" width="{W}" height="{W-H}" fill="url(#sea)"/><path d="M0 {H} H{W}" stroke="#8a7690" stroke-width="2" opacity=".6"/>{waves}
{beam(-1100,740,860,.8)}{beam(560,765,835,.8)}
<path d="M760 1250 Q820 1190 930 1186 Q1000 1160 1130 1180 Q1290 1176 1370 1206 Q1450 1220 1500 1246 V1290 Q1200 1320 960 1296 Q800 1290 760 1250Z" fill="{I}"/>{house}{tower}<circle cx="{LX}" cy="{LY}" r="250" fill="url(#gl)"/>{boat}
<path d="M0 1440 Q500 1400 960 1432 T1500 1412 V1500 H0Z" fill="#0b1126"/>
<g fill="#fbeed3" text-anchor="middle" font-family="CV,serif"><text x="750" y="205" font-size="58" fill="#e9c999">The Slow Lamplighter · Episode 3</text><text x="750" y="400" font-size="178">The Lighthouse</text><text x="750" y="540" font-size="76">A Quiet Night by the Lamp</text></g></svg>'''
open('c.svg','w').write(svg)
