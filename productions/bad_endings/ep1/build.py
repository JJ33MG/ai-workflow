import json,os,re,subprocess
from assets import A
S=[];k=''
N=dict(O='Opening',Q='Qin Shi Huang',B='Frederick Barbarossa',V='Verdict of duel 1',C='Charles II',W='William the Conqueror',F='Final')
T={};off=0;out=['# 4 Rulers. Whose Ending Was Worse?\nScript of episode 1. Time = place in the narration. Every spoken line has its own picture idea in SHOTLIST.csv.\n']
for l in open('episode1.txt'):
    if l.startswith('=='):
        if k: off+=json.load(open(f'vo/vo_{k}.json'))['total']
        k=l[3]; J={x['key']:x for x in json.load(open(f'vo/vo_{k}.json'))['lines']}; n=0; out.append(f'\n## {int(off//60)}:{int(off%60):02d} {N[k]}\n')
    elif '|' in l and l[0]!='#':
        n+=1; m,p,t,a,v=l.rstrip('\n').split('|'); x=J[f'{k}{n:03d}']; assert x['text']==t,(t,x['text']); s=off+x['start']; out.append(f'- `{int(s//60)}:{int(s%60):02d}` {t}'+(' *(dry)*' if m=='dry' else ''))
open('SCRIPT.md','w').write('\n'.join(out)+'\n')
open('vo/list.txt','w').write(''.join(f"file 'vo_{c}.wav'\n" for c in 'OQBVCWF'))
subprocess.run('ffmpeg -v error -y -f concat -safe 0 -i vo/list.txt -c:a libmp3lame -b:a 128k voice_full.mp3',shell=True,check=True)
print(off+json.load(open('vo/vo_F.json'))['total'])
