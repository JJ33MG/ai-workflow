#!/bin/bash
# upload.sh: the upload copy under 500 MB (two passes, sound copied)
cd /tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1; F=/dev/shm/bejoin/episode1.mp4; rm -f upload.done; A="-c:v libx264 -preset fast -b:v 2600k -maxrate 9000k -bufsize 14000k -pix_fmt yuv420p -g 60 -threads 4 -passlogfile /dev/shm/bejoin/up"
nice -n 5 ffmpeg -v error -y -i $F $A -pass 1 -an -f null /dev/null && nice -n 5 ffmpeg -v error -y -i $F -map 0:v -map 0:a $A -pass 2 -c:a copy -movflags +faststart /dev/shm/bejoin/up.mp4
echo ok > upload.done
