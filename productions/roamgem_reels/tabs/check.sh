#!/bin/bash
# bash check.sh <film.mp4> <sheet.jpg>: format, loudness, black or frozen picture, long tones (videoCheck) and a contact sheet of every second
f=$(realpath "$1"); R=$(cd "$(dirname "$0")/../../.." && pwd)
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration,nb_frames,sample_rate,channels -of compact "$f"; du -h "$f" | cut -f1
ffmpeg -hide_banner -nostats -i "$f" -vf blackdetect=d=0.1:pix_th=0.05,freezedetect=n=-55dB:d=0.7 -af ebur128=peak=true -f null - 2>&1 | grep -E "black_start|freeze_|^ +I: |^ +Peak:"
t=$(mktemp --suffix=.ts); echo "import { technicalCheck } from '$R/src/lib/videoCheck.ts'; technicalCheck(process.argv[2], { short: true }).then((r) => console.log(JSON.stringify(r)));" > $t; (cd $R && npx tsx $t "$f"); rm -f $t
[ -n "$2" ] && ffmpeg -v error -y -i "$f" -vf "fps=1,scale=200:-1,tile=13x3:padding=4" -frames:v 1 "$2"
