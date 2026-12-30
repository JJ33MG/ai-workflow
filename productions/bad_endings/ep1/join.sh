#!/bin/bash
# join.sh: the whole episode from the four acts (picture copied, sound encoded once from the wav mixes)
cd /tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1; R=/dev/shm/bejoin; mkdir -p $R; : > $R/v
for i in 1 2 3 4; do [ -f act$i.mp4 ] || { echo "act$i.mp4 is missing"; exit 1; }; echo "file $PWD/act$i.mp4" >> $R/v; done
nice -n 8 ffmpeg -y -v error -f concat -safe 0 -i $R/v -map 0:v -map 0:a -c:v copy -c:a aac -b:a 192k -movflags +faststart episode1.mp4 && ffprobe -v error -show_entries format=duration,size -of csv episode1.mp4; rm -r $R
