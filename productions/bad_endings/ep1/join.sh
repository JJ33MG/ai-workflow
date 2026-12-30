#!/bin/bash
# join.sh: the whole episode from the four acts (picture copied, sound encoded once).  It is written to /dev/shm because the disk is
# nearly full; move it to a kept place after the check, once the separate acts are no longer needed.
D=/tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1; R=/dev/shm/bejoin; mkdir -p $R; : > $R/v
for i in 1 2 3 4; do [ -f $D/act$i.mp4 ] || { echo "act$i.mp4 is missing"; exit 1; }; echo "file $D/act$i.mp4" >> $R/v; done
nice -n 8 ffmpeg -y -v error -f concat -safe 0 -i $R/v -map 0:v -map 0:a -c:v copy -c:a aac -b:a 192k -movflags +faststart $R/episode1.mp4 && ffprobe -v error -show_entries format=duration,size -of csv $R/episode1.mp4
