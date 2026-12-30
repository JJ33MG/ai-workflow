# id: (pool, number of new pictures, what)   pools: Q=exists already, D=drawn/composited locally $0, L=library (kept for later episodes), E=only this episode
A={}
def p(pool,**k):
    for i,(n,w) in k.items(): A[i.replace('_','-',1) if not i.startswith('Q_b') else 'Q-b_inside']=(pool,n,w)
p('Q',Q_a2=(0,'fish convoy'),Q_ships=(0,'e_ships'),Q_mirror=(0,'d_mirror'),Q_alch=(0,'f2/f3/f_pills'),Q_swallow=(0,'g2/g_swallow'),Q_heat=(0,'h2/h_heat'),Q_ministers=(0,'i2/i_ministers'),Q_dinner=(0,'j_dinner'),Q_b_inside=(0,'b_inside'),Q_k3=(0,'k3 smell'),Q_night=(0,'a_road, night grade'),Q_l2=(0,'l2 four men'),Q_clay=(0,'m_clay'),Q_c2=(0,'c2 map'),Q_CAST=(0,'cast'),Q_FACE=(0,'cut from n_king/c2'))
p('E',Q_FUSU=(1,'eldest son, armour'),Q_HUHAI=(1,'spoiled young emperor'),B_HERO=(1,'on the ridge'),B_FACE=(1,'6 faces'),B_BODY=(1,'body sheet, 6 poses'),B_YOUNG=(1,'young, short beard'),B_ILL=(0,'recoloured B-FACE'),B_RIVER=(3,'calm river; swim; horse slip'),B_BARREL=(2,'barrel scene; barrel on cart'),B_SON=(1,'6 poses'),B_SLEEP=(1,'under the mountain'),SALADIN=(1,'3 poses'),EXPED=(1,'19th century diggers + white coats'),
 C_HERO=(1,'court party'),C_FACE=(1,'6 faces'),C_BODY=(1,'body sheet'),C_YOUNG=(1,'young, 6 poses'),C_PRIEST=(1,'young and old'),C_LAB=(1,'own laboratory'),C_BED=(3,'bed with crowd; ill close; last sunrise'),C_BEDROOM=(1,'empty royal bedroom'),C_CLOCK=(1,'clock and hand'),C_BROTHER=(1,'brother + Nell on one sheet'),C_NELL=(0,'same sheet as C-BROTHER'),C_TREE=(1,'oak with soldiers'),SMITH=(1,'smithy'),
 W_HERO=(1,'ship bow'),W_FACE=(1,'6 faces'),W_BODY=(1,'body sheet'),W_ILL=(2,'sick bed; empty room'),W_MANTES=(2,'riding in; thrown'),W_TOMB=(3,'too small; funeral push; broken tomb'),W_SONS=(1,'three sons'),W_KNIGHT=(1,'knight, 4 poses'),FRKING=(1,'French king + monk'),T_ALEX=(1,'teaser: two kings, monkey'),
 P_TOMBMAP=(1,'cutaway of the hill'))
p('L',L_STAGE=(2,'hall of bad endings, wide and close'),DOC=(2,'8 doctors, 2 sheets'),SOL=(2,'medieval soldiers, 2 sheets'),COURT=(2,'courtiers east, west'),SERV=(1,'servants'),CLERGY=(1,'monks, bishop'),TOWN=(2,'townspeople, 2 sheets'),HANDS=(2,'hands holding, pointing, pouring'),
 P_THRONE=(2,'east, west'),P_PALACE=(2,'gate, corridor'),P_MAPROOM=(1,'table with map'),P_ROAD=(2,'summer, winter'),P_HARBOUR=(1,'pier'),P_STREET=(2,'day, fire'),P_CITY=(1,'walls'),P_FIELD=(1,'field'),P_CASTLE=(1,'castle'),P_TENT=(1,'camp'),P_RIVER=(2,'path along river, from above'),P_CHURCH=(3,'nave, outside, tomb floor'),P_KITCHEN=(1,'kitchen'),P_BEDROOM=(1,'bare stone bedroom'),P_GARDEN=(1,'wood'),P_MOUNTAIN=(1,'mountain, night'),P_HILL=(0,'P-FIELD regraded + drawn hill'),
 PROP_CART=(1,'cart, chest, fish, bag, bowl, crown, barrel, letter'),PROP_HORSE=(2,'horse 6 poses, deer, pig, goat'),PROP_SKULL=(1,'skull, bone, saddle, bow, thermometer, jar'))
p('D',PROP_CARDS=(0,'score cards'),PROP_CARDS2=(0,'three boxes'),PROP_BODYMAP=(0,'labelled body drawing'),PROP_BUGS=(0,'germs drawing'),W_COUNT=(0,'stamps 1-5'),PROP_CHEST=(0,'on PROP-CART sheet'),PROP_FISH=(0,'same'),PROP_BAG=(0,'same'),PROP_BOWL=(0,'same'),PROP_CROWN=(0,'same'),PROP_LETTER=(0,'same'),PROP_DEER=(0,'on PROP-HORSE sheet'),PROP_PIG=(0,'same'),PROP_GOAT=(0,'same'),PROP_BONE=(0,'on PROP-SKULL sheet'),PROP_SADDLE=(0,'same'),PROP_BOW=(0,'same'),PROP_THERMO=(0,'same'),PROP_KITCHEN=(0,'same'))
if __name__=='__main__':
    S=[];k=''
    for l in open('episode1.txt'):
        if l.startswith('=='): k=l[3]; n=0
        elif '|' in l and l[0]!='#': n+=1; S.append([f'{k}{n:03d}']+l.rstrip('\n').split('|'))
    used={a for r in S for a in r[4].split(',')}; print('missing',used-set(A),'unused',set(A)-used)
    for q in 'LEQD': print(q,sum(v[1] for a,v in A.items() if v[0]==q),'pictures')
    clips=[r for r in S if 'AI CLIP' in r[5]]
    print(len(S),'lines;',len(clips),'clips'); [print(r[0],r[3],'|',r[4]) for r in clips]
    import json,csv,os
    T={}
    for f in os.listdir('vo'):
        if f.startswith('vo_') and f.endswith('.json'):
            for x in json.load(open('vo/'+f))['lines']: T[x['key']]=x
    import vary; rows=vary.vary(S)
    with open('SHOTLIST.csv','w') as h:
        w=csv.writer(h); w.writerow('key start_in_section seconds mood spoken pictures pool screen size crop move light picture_only_after_s'.split())
        for r,x in zip(S,rows):
            t=T.get(r[0],{}); w.writerow([r[0],round(t.get('start',0),2),round(t.get('end',0)-t.get('start',0),2),r[1],r[3],r[4],' '.join(sorted({A[a][0] for a in r[4].split(',')})),r[5],*x])
    vary.check(S,rows)
