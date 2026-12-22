#!/bin/bash
# all.sh n1 n2 n3 .. : rebuild and export these characters, three at a time
cd "$(dirname "$0")"; one(){ case $1 in eliz|echo1|echo2) bash run.sh $1.py;; *) bash run.sh staff.py $1;; esac; bash run.sh export.py $1; }
i=0; for n in "$@"; do one $n & i=$((i+1)); [ $((i%3)) = 0 ] && wait; done; wait
