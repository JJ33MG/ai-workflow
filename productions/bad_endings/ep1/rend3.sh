#!/bin/bash
# rend3.sh ACT FRAMES: the picture of an act in parts, finished parts are kept on disk until the join (the memory disk is lost at a restart); sound made earlier
cd /tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1; R=$PWD/parts$1; mkdir -p $R; : > $R/list; rm -f rend$1.done
[ -s /dev/shm/act$1.wav ] || nice -n 8 /tmp/claude-0/be/run.sh snd_act$1.py /dev/shm/act$1.wav > snd$1.log 2>&1
for a in $(seq 0 1500 $(( $2 - 1 ))); do [ -s $R/p$a.mp4 ] || { nice -n 8 /tmp/claude-0/be/run.sh act$1.py film $a $((a+1500)) /dev/shm/x$1_$a.mp4 > r$1_$a.log 2>&1 && mv /dev/shm/x$1_$a.mp4 $R/p$a.mp4; }; echo "file $R/p$a.mp4" >> $R/list; done
ffmpeg -y -v error -f concat -safe 0 -i $R/list -i /dev/shm/act$1.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest /dev/shm/act$1.mp4 > join$1.log 2>&1
echo finished > rend$1.done
