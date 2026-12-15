#!/bin/sh
# Usage: sh scripts/hero.sh /path/to/pexels-sources
# Source IDs, credits and filenames are listed in src/assets/premium/CREDITS.md.
set -eu
src=${1:?Pass the directory containing the five original UHD clips}
out="$(dirname "$0")/../src/assets/premium"
# One frame per input frame, except the 60 fps ocean footage (every other
# frame). 120 frames per chapter, including an 18-frame outgoing dissolve.
# Encode each size independently to limit memory use during 4K rendering.
render() {
  width=$1 height=$2 crf=$3 rate=$4 name=$5
  pre="settb=1/24,setpts=N,scale=$width:$height:force_original_aspect_ratio=increase:flags=lanczos,crop=$width:$height,setsar=1,format=yuv444p"
  ffmpeg -y -v error -filter_complex_threads 3 \
    -threads 2 -ss 5 -i "$src/17401963-24.mp4" \
    -threads 2 -ss 2 -i "$src/13551850-60.mp4" \
    -threads 2 -ss 4 -i "$src/20057397-24.mp4" \
    -threads 2 -ss 1 -i "$src/7066748-24.mp4" \
    -threads 2 -ss 2 -i "$src/18149682-24.mp4" \
    -filter_complex "
    [0:v]trim=end_frame=138,$pre,split[body][start];
    [body]trim=start_frame=18,setpts=N,fps=24,settb=AVTB[first];
    [start]trim=end_frame=18,setpts=N,fps=24,settb=AVTB[tail];
    [1:v]trim=end_frame=276,select='not(mod(n,2))',$pre,fps=24,settb=AVTB[beach];
    [2:v]trim=end_frame=138,$pre,fps=24,settb=AVTB[pool];
    [3:v]trim=end_frame=138,$pre,fps=24,settb=AVTB[city];
    [4:v]trim=end_frame=138,$pre,fps=24,settb=AVTB[hotel];
    [first][beach]xfade=duration=0.75:offset=4.25[a];
    [a][pool]xfade=duration=0.75:offset=9.25[b];
    [b][city]xfade=duration=0.75:offset=14.25[c];
    [c][hotel]xfade=duration=0.75:offset=19.25[d];
    [d][tail]xfade=duration=0.75:offset=24.25,
    eq=contrast=1.03:saturation=1.09:brightness=0.01,format=yuv420p[out]" \
    -map '[out]' -an -c:v libx264 -preset fast -threads 5 -crf "$crf" \
    -maxrate "${rate}k" -bufsize "$((rate*2))k" -g 60 -force_key_frames 'expr:gte(t,n_forced*5)' \
    -colorspace bt709 -color_trc bt709 -color_primaries bt709 -movflags +faststart \
    -frames:v 600 "$out/$name.mp4"
}
render 1920 1080 19 3400 aura-tour
for n in 0 1 2 3 4; do
  ffmpeg -v error -y -ss "$((n*5))" -i "$out/aura-tour.mp4" -frames:v 1 -vf scale=1440:810 -q:v 3 "$out/scene-$n.jpg"
done
render 960 1080 20 1450 aura-mobile
render 3840 2160 21 6500 aura-uhd
# Store two parts in Git. Webpack joins them into a single video.
film="$out/aura-uhd.mp4"
half=10500000
head -c "$half" "$film" > "$film.00"
tail -c "+$((half+1))" "$film" > "$film.01"
cat "$film.00" "$film.01" | cmp - "$film"
rm "$film"
