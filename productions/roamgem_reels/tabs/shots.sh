#!/bin/bash
# bash shots.sh <work> <episode>: cuts the page cards and the background frames of an episode.
# Needs <work>/cap/<name>_d<day>.png (capture.cjs) and <work>/c2/<pixabay id>.mp4 (from the Brain's own clip library, see TOM_EN_NINA.md).
# Page positions are css px of that day's capture: a new capture of the page can move them, so look at every card again.
set -e; cd "$1"; mkdir -p assets
C() { convert cap/$1.png -crop $(($5*3))x$(($6*3))+$(($3*3))+$(($4*3)) +repage assets/$2.png; }          # C <capture> <card> x y w h
X() { mkdir -p bg/$5; ffmpeg -v error -y -ss $1 -t $2 -i c2/$3.mp4 -threads 2 -filter_complex "$4,scale=1080:1920:flags=lanczos,setsar=1" -r 30 -q:v 3 bg/$5/%04d.jpg; echo $5 $(ls bg/$5 | wc -l); }   # start, seconds, clip, crop, name
case $2 in
2) C msm_d1 gem 40 3673 280 116; C msm_d1 day 0 4435 360 770; C msm_d3 wall 116 4412 216 66
   # 255420 is wide: the sky and the water are made longer with an averaged strip
   M='crop=1240:1080:330:0,scale=1080:940,setsar=1,split=3[a][b][c];[a]crop=1080:20:0:0,scale=6:1:flags=area,scale=1080:560:flags=bicubic,noise=alls=3:allf=t[t];[c]crop=1080:20:0:920,scale=6:1:flags=area,scale=1080:420:flags=bicubic[u];[t][b][u]vstack=3,eq=saturation=1.25:contrast=1.05'
   X 0 6 255420 "$M" m; X 8 6 255420 "$M" e; X 0 7 259879 "eq=saturation=1.15" n; X 0 5 256978 "crop=607:1080:830:0,eq=saturation=1.2" p; X 0 8 272820 "eq=saturation=1.2:contrast=1.06" d;;
3) C neu2_d2 nine 20 4132 320 200; C neu2_d2 link 24 4838 312 70; C neu2_d1 ober 20 4422 320 66; C neu2_d2 gem 40 3272 280 150; C neu2_d2 sleep 0 5012 360 640
   X 1 6 299717 "crop=607:1080:930:0,eq=saturation=1.25:contrast=1.08:brightness=.03" k; X 9 4 114600 "crop=607:1080:1000:0,eq=saturation=1.2" q; X 12 5 120404 "crop=607:1080:350:0" n
   X 0 6 48881 "crop=607:1080:1000:0,eq=saturation=1.25:contrast=1.06:brightness=.03" d; X 0 9 278381 "crop=607:1080:380:0,eq=saturation=1.3:brightness=.05" e;;
4) C ama2_d3 gods 20 3962 320 100; C ama2_d3 rav 20 4212 320 68; C ama2_d2 ztl 24 2806 312 78; C ama2_d3 gem 40 3130 280 114; C ama2_d3 din 20 4434 320 66; C ama2_d3 plan 0 3890 360 740
   X 1 5 269940 null r; X 1 4 396628 "crop=ih*9/16:ih:iw*.42:0,eq=saturation=1.2:brightness=.05" m; X 1 3 339020 "crop=ih*9/16:ih:iw*.4:0" p; X 1 3.4 331689 "crop=ih*9/16:ih:iw*.3:0" v
   X 1 4 331704 "crop=ih*9/16:ih:iw*.05:0" g; X 1 3 338717 "crop=ih*9/16:ih:iw*.42:0" d; X 0.5 7 396629 "crop=ih*9/16:ih:iw*.3:0,eq=saturation=1.25:brightness=.03" e;;
5) C dol_d3 sorapis 20 4124 320 186; C dol_d3 falz 20 4320 320 98; C dol_d2 c1 37 5530 288 171; C dol_d2 c2 37 5719 288 171; C dol_d2 c3 37 5907 288 171; C planner0 car 30 674 300 418; C planner camper 30 674 300 418
   X 9 6 11947 "crop=607:1080:930:0,eq=saturation=1.15:contrast=1.04" k; X 0 6 228925 "crop=607:1080:300:0,eq=saturation=1.15" g; X 1 6 228925 "crop=607:1080:40:0,eq=saturation=1.2:brightness=.03" p
   X 0 9 228921 "crop=607:1080:830:0,eq=saturation=1.2:brightness=.02" e;;
6) C own_d1 btn 20 6216 320 164; C af_d2 day2 20 2006 320 80; C af_d2 rest 20 4328 320 158; C hr_d2 t2 20 2098 320 36; C hr_d3 t3 20 2098 320 36; C hr_d4 t4 20 2098 320 36; C af_d2 t0 20 2042 320 36; C hr_d1 eur0 24 810 270 94; C af_d1 eur1 24 810 270 94; C af_d1 gem 40 3594 280 150
   X 24 12 178862 "crop=607:1080:760:0,eq=saturation=1.25:brightness=.06" e; X 0 8 172594 "crop=607:1080:300:0,eq=saturation=1.15" c;;
7) C map2 map 16 6 328 414; C dub_d1 drive 20 2058 320 158; C dub_d1 old 20 5012 320 90; C dub_d2 walls 20 4545 320 62; C dub_d2 cable 20 4821 320 62; C dub_d2 gem 40 3270 280 116
   X 0 5 94167 "crop=607:1080:560:0,eq=saturation=1.2:brightness=.02" d; X 9 9 94167 "crop=607:1080:700:0,colorbalance=rs=.10:gs=.02:bs=-.10:rh=.06:bh=-.08,eq=saturation=1.15" e; X 0 5 12864 "crop=607:1080:1010:0,eq=saturation=1.25:brightness=.05" s;;
8) C sco_d3 ness 20 4430 320 200; C sco_d3 h1 36 5119 291 140; C sco_d3 h2 36 5307 291 166; C sco_d3 h3 36 5523 291 166; C sco_d3 gem 40 3209 280 116
   X 2 6 35630 "crop=607:1080:300:0,eq=saturation=1.2" l; X 14 8 35630 "crop=607:1080:900:0,eq=saturation=1.2" n; X 0 7 154972 "crop=607:1080:500:0,eq=saturation=1.35:contrast=1.05" h; X 2 10 333136 "crop=607:1080:700:0,eq=saturation=1.25:brightness=.03" e;;
9) C zer_d2 park 20 4600 320 226; C zer_d2 h1 35 5100 292 149; C zer_d2 h2 35 5262 292 176; C zer_d2 h3 35 5451 292 176
   X 0 5 270940 "crop=607:1080:520:0,eq=saturation=1.15" m; X 2 7 25213 "crop=607:1080:650:0,eq=saturation=1.2:brightness=.02" p; X 14 11 25213 "crop=607:1080:800:0,eq=saturation=1.25:brightness=.03" e;;
10) C ste_d1 warn 15 524 330 214; C ste_d1 top 0 380 360 560; C ste_d1 verona 20 4990 320 176; C ste_d3 varenna 20 4446 320 212
   X 1 5 67198 "crop=607:1080:700:0,eq=saturation=1.25:brightness=.08:contrast=1.04" v; X 7 11 67198 "crop=607:1080:560:0,colorbalance=rs=.12:gs=.02:bs=-.10:rh=.07:bh=-.08,eq=saturation=1.15:brightness=.05" e;;
11) C krk_d1 walk 20 4826 320 214; C krk_d1 h1 36 5538 288 149; C krk_d1 h2 36 5698 288 149; C krk_d1 h3 36 5858 288 175; C krk_d3 beach 20 4612 320 209
   X 4 11 48600 "crop=607:1080:700:0,eq=saturation=1.25:brightness=.05" e;;
esac
