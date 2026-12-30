#!/bin/bash
# st2.sh file KEY...: 3 moments per line -> s.jpg
cd /tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1; M=$1; shift; (grep -v "^KEYS\|^E$" $M.py > /dev/null); /tmp/claude-0/be/run.sh $M.py still "$@" 2>&1 | grep -v Warn
