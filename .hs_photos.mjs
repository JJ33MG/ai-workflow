import sharp from 'sharp'; import { readdirSync } from 'node:fs';
const src='/tmp/claude-0/s/653606993107/scratchpad/huis3d_proef', out='/tmp/claude-0/s/653606993107/scratchpad/hs_try/photos';
const f=readdirSync(src).filter(x=>/^[AB]_.*jpg$/.test(x));
for(let i=0;i<12;i++){ const portrait=i%4===3;
 await sharp(`${src}/${f[i%f.length]}`).resize(portrait?3024:4032,portrait?4032:3024,{fit:'cover'}).modulate({brightness:1-0.02*i}).withExif({IFD0:{Make:'Phone'},IFD3:{GPSLatitudeRef:'N',GPSLatitude:'51/1 3/1 0/1',GPSLongitudeRef:'E',GPSLongitude:'3/1 43/1 0/1'}}).jpeg({quality:90}).toFile(`${out}/IMG_${i+1}.jpg`); }
await sharp(`${src}/A_15.9.jpg`).resize(2000).png().toFile(`${out}/plan.png`);
