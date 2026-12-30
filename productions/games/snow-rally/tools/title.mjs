// Who wins the season? A simulated player drives whole seasons: node tools/title.mjs level skill seasons [starter|best|slow|fast|car name] [titles won before, or -1, -2: seasons at the bottom before]
const { race } = await import("./sim.mjs"), { makeTrack } = await import("../src/track.js"), {courseOf}=await import("../src/courses.js"), P = await import("../src/physics.js"), C = await import("../src/career.js"), {SAFE}=await import("../src/garage.js");
const [lv,pl,S,car,titles=0]=[process.argv[2],process.argv[3],+process.argv[4],process.argv[5]==="starter"?null:process.argv[5],+(process.argv[6]??0)],lead=1,rest=1;
const Q=await import("../src/qualify.js"),slots=[0,0,0,0,0],Gar=await import("../src/garage.js"), ends=car==="slow"||car==="fast"?Object.fromEntries(Object.entries(SAFE).map(([k,v])=>[k,k==="mass"?1:v[car==="fast"?1:0]])):null;
// "best": the car and tyres that suit the world of the round; or the name of one car
const BEST={snow:["vindra","snow"],desert:["skarv","gravel"],autumn:["langfar","mud"],volcano:["bjarg","gravel"]},specFor=(w)=>ends??(car==="best"?Gar.specOf(Gar.change({...Gar.newGarage(),car:BEST[w][0],open:Gar.CARS.map(x=>x.key)},{tyre:BEST[w][1]}),w):car?Gar.specOf(Gar.newGarage(),w,car):null);
const tr={},get=(k)=>tr[k]??=(()=>{const T=makeTrack(courseOf(k));return{T,ref:P.referenceRun(T).time}})();
let win=0,n=0,late=0,gap=0;const pos=[0,0,0,0,0],goals={},champ={};
for(let s=1;s<=S;s++){let c=C.newCareer(s*7919+13,lv);c.history=Array.from({length:Math.abs(titles)},()=>({level:lv,place:titles<0?5:1,season:1}));while(c.phase!=="end"){const r=C.nextRace(c),{T,ref}=get(r.course);T.seed=r.seed;const m=c.crew&&r.drivers.map(d=>({...d,pace:d.pace*(d.id===(C.favourite(c))?lead:rest)}));
 const spec=specFor(T.world??'snow');let grid=null;
 // a qualifying drive first, as in the game; NOQ=1: everybody starts last
 if(!process.env.NOQ){const end=Q.qualyEnd(T,ref),q=race(T,ref,lv,pl,s*100+c.results.length+5000,null,{drivers:m,spec,end}),g=Q.gridOf(Q.qualyRuns(T,ref,r.seed,lv,m,end),q.t);c=C.setGrid(c,g);grid=Q.placesOf(C.nextRace(c).grid,m.map(d=>d.id));slots[grid.player-1]++;}
 const b=race(T,ref,lv,pl,s*100+c.results.length,null,{drivers:m,spec,grid});n++;win+=b.place===1;const cars=[{who:"player",t:b.t,crashes:b.crashes},...b.list.map(a=>({who:a.who,t:a.finished??b.t+Math.max(.02,(T.finish-a.s)/((a.s-T.start)/b.t)),crashes:a.crashes}))].sort((x,y)=>x.t-y.t);
 c=C.finishRace(c,{course:r.course,medal:b.medal,cars:cars.map((x,i)=>({who:x.who,place:i+1,time:x.t,crashes:x.crashes}))}).career;const g=c.results.at(-1).goal;(goals[g.kind]??=[0,0])[1]++;goals[g.kind][0]+=g.done;c=C.proceed(c);}
 const st=C.standings(c);pos[st.findIndex(x=>x.id==="player")]++;champ[st[0].id]=(champ[st[0].id]??0)+1;gap+=st[0].points-st[1].points;const k=C.standings(c,c.results.length-1);late+=k[0].points-k[1].points<=9;}
console.log(lv,pl,car??"starter",lead,rest,"| race wins",(win/n).toFixed(2),"| grid places",slots.join(),"| end places",pos.join(),"| open before last round",late+"/"+S,"| gap",(gap/S).toFixed(1),"| goals",JSON.stringify(goals),JSON.stringify(champ));
