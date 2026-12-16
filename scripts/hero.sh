#!/bin/sh
# Usage: sh scripts/hero.sh /path/to/inputs (see premium/CREDITS.md).
set -eu
src=${1:?Pass a directory with villa, island, sunset, plaza and nyc MP4s}
out="$(dirname "$0")/../src/assets/premium"
# Every chapter is 150 frames at 30 fps. Include another 21 frames from
# the next clip for the dissolve. Move the villa intro to the end of the loop.
render() {
  width=$1 rate=$2 name=$3
  pre="setpts=PTS-STARTPTS,fps=30,trim=end_frame=171,scale=$width:720:force_original_aspect_ratio=increase:flags=lanczos,crop=$width:720,setsar=1,format=yuv444p,settb=AVTB"
  ffmpeg -y -v error -filter_complex_threads 3 \
    -ss 0.4 -i "$src/villa.mp4" -ss 2.7 -i "$src/island.mp4" \
    -ss 2.5 -i "$src/sunset.mp4" -i "$src/plaza.mp4" -ss 2 -i "$src/nyc.mp4" \
    -filter_complex "
    [0:v]$pre,split[body][start];
    [body]trim=start_frame=21,setpts=PTS-STARTPTS,fps=30,settb=AVTB[first];
    [start]trim=end_frame=21,setpts=PTS-STARTPTS,fps=30,settb=AVTB[tail];
    [1:v]$pre[island];
    [2:v]$pre[sunset];
    [3:v]$pre[plaza];
    [4:v]$pre[city];
    [first][island]xfade=duration=0.7:offset=4.3[a];
    [a][sunset]xfade=duration=0.7:offset=9.3[b];
    [b][plaza]xfade=duration=0.7:offset=14.3[c];
    [c][city]xfade=duration=0.7:offset=19.3[d];
    [d][tail]xfade=duration=0.7:offset=24.3,format=yuv420p[out]" \
    -map '[out]' -an -c:v libx264 -preset medium -threads 5 -crf 17 \
    -maxrate "${rate}k" -bufsize "$((rate*2))k" -g 75 -force_key_frames 'expr:gte(t,n_forced*5)' \
    -movflags +faststart -frames:v 750 "$out/$name.mp4"
  frames=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$out/$name.mp4")
  [ "$frames" = 750 ] || { echo "Expected 750 frames, got $frames" >&2; exit 1; }
}
render 1280 2700 aura-tour
render 720 1400 aura-mobile
for n in 0 1 2 3 4; do
  ffmpeg -v error -y -ss "$((n*5))" -i "$out/aura-tour.mp4" -frames:v 1 -q:v 3 "$out/scene-$n.jpg"
done
