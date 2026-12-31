#!/bin/bash
# Construye, exporta y nivela el sonido. Uso: ./exportar.sh [salida.mp4]
set -e
cd "$(dirname "$0")"
export DO_NOT_TRACK=1
out="${1:-leo.mp4}"
python3 construir.py
npx --yes hyperframes@0.10.84 render -o .bruto.mp4
# Los tramos de volumen son de esta escena: cámbialos si cambias los tiempos.
ffmpeg -v error -y -i .bruto.mp4 -c:v copy -af "volume=9dB:enable='lt(t,4.3)',volume=-9dB:enable='between(t,4.3,6.4)',volume=-9dB:enable='between(t,7.7,9.1)',volume=5dB:enable='gte(t,9.1)',alimiter=limit=0.8:level=false" -c:a aac -b:a 192k -movflags +faststart "$out"
rm .bruto.mp4
echo "Vídeo: $out"
