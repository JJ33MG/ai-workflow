#!/bin/bash
# Runs an episode in the new style: run.sh ep56_gravity_v2.py stills 0.5,3 out.jpg   (needs: see NIEUWE_STIJL.md, "Setup")
H="$(cd "$(dirname "$0")" && pwd)"; S=/tmp/claude-0/sticks2
[ -d $S/sys/usr/lib/x86_64-linux-gnu ] && export LD_LIBRARY_PATH=$S/sys/usr/lib/x86_64-linux-gnu
[ -d $S/lib ] && L=$S/lib:
export PYTHONPATH="$L$H:$H/../tts" OMP_NUM_THREADS=2 PYTHONDONTWRITEBYTECODE=1
P=/tmp/claude-0/tts/bin/python; [ -x $P ] || P=python3
f="$1"; [ -f "$f" ] || f="$H/$1"; shift
exec nice -n 15 $P "$f" "$@"
