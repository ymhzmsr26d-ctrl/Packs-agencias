#!/bin/bash
# Construye, exporta y nivela el sonido a -14 LUFS (YouTube). Uso: ./exportar.sh [salida.mp4]
set -e
cd "$(dirname "$0")"
export DO_NOT_TRACK=1
out="${1:-short-palabra.mp4}"
python3 construir.py
npx --yes hyperframes@0.10.84 render -o .bruto.mp4
m=$(ffmpeg -hide_banner -i .bruto.mp4 -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
v() { echo "$m" | grep "\"$1\"" | grep -oE '[-0-9.]+' | tail -1; }
ffmpeg -v error -y -i .bruto.mp4 -c:v copy -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(v input_i):measured_TP=$(v input_tp):measured_LRA=$(v input_lra):measured_thresh=$(v input_thresh):linear=true" -ar 48000 -c:a aac -b:a 192k -movflags +faststart "$out"
rm .bruto.mp4
echo "Vídeo: $out"
