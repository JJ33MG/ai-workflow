#!/bin/bash
# whole.sh: check of the joined film and a phone copy under 30 MB (two passes, 854 wide)
cd /tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1; F=/dev/shm/bejoin/episode1.mp4; rm -f whole.done
nice -n 8 ffmpeg -hide_banner -nostats -i $F -vf "scale=640:-1,blackdetect=d=0.2:pix_th=0.08,freezedetect=n=0.0008:d=1.0" -af "silencedetect=n=-50dB:d=0.7,ebur128=peak=true" -f null - > chk_whole.log 2>&1
A="-vf scale=854:-2,fps=24 -c:v libx264 -preset slow -b:v 118k -maxrate 420k -bufsize 1200k -threads 3 -passlogfile /dev/shm/bejoin/pp"
nice -n 8 ffmpeg -v error -y -i $F $A -pass 1 -an -f null /dev/null
nice -n 8 ffmpeg -v error -y -i $F $A -pass 2 -c:a aac -ac 1 -b:a 56k -movflags +faststart /dev/shm/bejoin/phone.mp4
echo ok > whole.done
