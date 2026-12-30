#!/usr/bin/env bash
# make.sh [STEP ...]     the living scene in this folder, start to finish. Without a step: all of them, in this order
#   place                finished sprites on their ground points           -> work/place.npz
#   ref morning sunset night    one Blender session each, every light      -> RUN/t_*.npz
#   lawn                 one drawn lawn for all level grass: name your objects and materials in that line      -> work/walls/lawn.png
#   pixels               passes become pixels                              -> RUN/t_base_MOOD.png ...
#   live                 stills, movement, sheets for the page             -> ../live/THIS_FOLDER/
#   walk                 where one can walk, sit, stand behind things      -> ../live/THIS_FOLDER/walk/
#   look                 only when asked for: the bare model in morning light, in one minute                   -> RUN/look_morning.png
#   solo:jetty=Jetty     only when asked for: one 3D thing alone, for a painter (_kit/pvown.py)                -> RUN/t_jetty.npz
#   wall:banks=Yard+Bank only when asked for: walls and cliffs alone, in morning light (_kit/wallcard.py)      -> RUN/t_banks.npz
# Settings: BLENDER=/path/to/blender PY=python3 SPP=24 (quick look; 160 = final) RUN=work/run PVKIT=../_kit THREADS=0 (0 = all cores)
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"; HERE="$(pwd)"; ID="$(basename "$HERE")"
KIT="${PVKIT:-$HERE/../_kit}"; BLENDER="${BLENDER:-blender}"; PY="${PY:-python3}"; SPP="${SPP:-24}"; RUN="${RUN:-$HERE/work/run}"
MOODS="morning sunset night"; SOLO="boat"; POSED="wheel"; POSES=6          # things that move by themselves; things rendered in several poses (see run(...) in build_scene.py)
export PYTHONDONTWRITEBYTECODE=1; mkdir -p "$RUN" work
blend() { nice -n 10 "$BLENDER" -b --factory-startup -t "${THREADS:-0}" --python-exit-code 1 --python build_scene.py -- --out "$RUN" --name "${NAME:-t}" --spp "$SPP" "$@" > "$RUN/blender.log" 2>&1 || { tail -25 "$RUN/blender.log"; exit 1; }; grep -E "^(JOB|MOOD|NAV|SOLO|JOBS DONE)" "$RUN/blender.log" || true; }
pix() { "$PY" -W ignore "$KIT/pixelize.py" "$RUN/$1.npz" "$RUN/$1.png" --look "$2" "${@:3}"; }
colours() { case $1 in morning) echo day;; *) echo "$1";; esac; }
[ $# -gt 0 ] || set -- place ref $MOODS lawn pixels live walk
for s in "$@"; do
  echo "== $s"
  case $s in
    place) "$PY" place.py;;
    ref) blend --live work/place.npz --jobs ref;;
    morning|sunset|night) jobs="base:$s,small:$s,big:$s,shape:$s"
        for t in $SOLO; do jobs="$jobs,$t:$s"; done
        for t in $POSED; do for ((k = 0; k < POSES; k++)); do jobs="$jobs,$t:$s:$k:$POSES"; done; done
        blend --live work/place.npz --jobs "$jobs";;
    lawn) "$PY" -W ignore "$KIT/wallcard.py" lawn "$RUN/t_base_morning" work/walls Yard,Bank,Terrace grass;;
    pixels) for m in $MOODS; do l=$(colours $m)
        pix t_base_$m $l --calm; "$PY" -W ignore "$KIT/detail.py" "$RUN/t_base_$m.npz" "$RUN/t_base_$m.png"
        for t in $SOLO; do pix t_${t}_$m $l --alpha; done
        for t in $POSED; do for ((k = 0; k < POSES; k++)); do pix t_${t}_${m}_${k}_$POSES $l --alpha; done; done
        if [ -f work/movers/walls.json ]; then for t in $SOLO; do "$PY" -W ignore "$KIT/pvwall.py" --solo "$RUN/t_${t}_$m.npz" "$RUN/t_${t}_$m.png" work/movers $m; done; fi      # things that move, painted by hand
        if [ -f work/walls/walls.json ]; then "$PY" -W ignore "$KIT/pvwall.py" "$RUN/t_base_$m.npz" "$RUN/t_base_$m.png" work/walls $m; fi; done;;      # lawns, cliffs and house fronts drawn by hand
    live) "$PY" -W ignore live.py "$RUN" t;;
    walk) NAV=1 blend --walk --live work/place.npz; "$PY" -W ignore "$KIT/walkmap.py" "$ID" "$RUN/t_nav.npz" "$RUN/walk.png" "$RUN/t_base_morning.npz"
        if command -v node > /dev/null; then node "$KIT/page/trips.mjs" "../live/$ID/walk/walk_meta.json" 300; fi;;
    look) NAME=look blend --px --mood morning; pix look_morning day --calm; echo "$RUN/look_morning.png";;
    solo:*) blend --solo "${s#solo:}";;
    wall:*) blend --solo "${s#wall:}" --wall;;
    *) echo "unknown step $s"; exit 2;;
  esac
done
