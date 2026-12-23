#!/bin/zsh
# Lied fürs Spiel aufbereiten: Stille an den Rändern weg, auf -13 LUFS gebracht, 128 kbit/s.
# Aufruf: zsh tools/lied.sh EINGABE.mp3 NAME  (schreibt public/audio/musik_NAME.mp3)
set -e
aus="${0:A:h}/../public/audio/musik_$2.mp3"
trim="silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"
i=$(ffmpeg -hide_banner -i "$1" -af "$trim,ebur128" -f null - 2>&1 | awk '/^ +I:/{v=$2} END{print v}')
ffmpeg -v error -y -i "$1" -map 0:a -map_metadata -1 -af "$trim,volume=$((-13.0 - i))dB,alimiter=limit=0.95:level=false" -ar 44100 -b:a 128k "$aus"
echo "$2: vorher $i LUFS, $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$aus") s, $(stat -f %z "$aus") Bytes"
