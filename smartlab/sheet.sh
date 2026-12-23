#!/bin/bash
# sheet.sh <labId> [glshot options] — every set-up of a lab in one picture, two browsers at a time
cd "$(dirname "$0")"; id=$1; shift; O=${OUT:-_shots}; mkdir -p $O; rm -f $O/gl-$id-*.png $O/sheet-$id.png
L=($(node glshot.mjs $id --list)); n=${#L[@]}; h=$(( (n+1)/2 )); a=$(IFS=,; echo "${L[*]:0:$h}"); b=$(IFS=,; echo "${L[*]:$h}")
node glshot.mjs $id --out $O --setup $a "$@" & p1=$!; [ -n "$b" ] && { node glshot.mjs $id --out $O --setup $b "$@" & p2=$!; }
wait $p1; r=$?; [ -n "$p2" ] && { wait $p2 || r=1; }
montage $(for s in "${L[@]}"; do ls $O/gl-$id-$s*.png; done) -tile 2x -geometry 960x+6+6 -depth 8 $O/sheet-$id.png; echo "$O/sheet-$id.png"; exit $r
