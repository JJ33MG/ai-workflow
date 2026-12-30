#!/bin/bash
# fin2.sh NAME: technical check, phone copy and contact sheet of a finished act (all passes outside the full disk)
cd /tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1; n=$1; T=/dev/shm/bef$n; mkdir -p $T
nice -n 8 ffmpeg -hide_banner -nostats -i $n.mp4 -vf "scale=640:-1,blackdetect=d=0.2:pix_th=0.08,freezedetect=n=0.0008:d=1.0" -af "silencedetect=n=-50dB:d=0.5,ebur128=peak=true" -f null - > chk_$n.log 2>&1
nice -n 8 ffmpeg -v error -y -i $n.mp4 -vf scale=960:-2 -c:v libx264 -preset slow -b:v 440k -maxrate 900k -bufsize 1800k -pass 1 -passlogfile $T/pp -threads 2 -an -f null /dev/null
nice -n 8 ffmpeg -v error -y -i $n.mp4 -vf scale=960:-2 -c:v libx264 -preset slow -b:v 440k -maxrate 900k -bufsize 1800k -pass 2 -passlogfile $T/pp -threads 2 -c:a aac -b:a 72k -movflags +faststart ${n}_phone.mp4
./cs2.sh $n.mp4 3 ${n}_contact.jpg; rm -rf $T; echo ok > fin_$n.done
