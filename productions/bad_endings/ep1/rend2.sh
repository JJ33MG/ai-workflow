#!/bin/bash
# rend2.sh ACT(2|3|4) frames: sound, then the picture in parts (one process at a time)
cd /tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1; R=/dev/shm/be$1; mkdir -p $R; : > $R/list; rm -f rend$1.done
nice -n 8 /tmp/claude-0/be/run.sh snd_act$1.py act$1.wav > snd$1.log 2>&1
for a in $(seq 0 1500 $(( $2 - 1 ))); do nice -n 8 /tmp/claude-0/be/run.sh act$1.py film $a $((a+1500)) $R/p$a.mp4 > r$1_$a.log 2>&1; echo "file $R/p$a.mp4" >> $R/list; done
ffmpeg -y -v error -f concat -safe 0 -i $R/list -i act$1.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -movflags +faststart -shortest act$1_new.mp4 > join$1.log 2>&1
echo finished > rend$1.done
