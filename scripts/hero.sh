#!/bin/sh
# 3 x 4.5s, 0.5s dissolves. Start at the end of the last-to-first dissolve.
set -eu
cd "$(dirname "$0")/../src/assets/premium"
ffmpeg -v error -y -i suite-video.mp4 -i terrace-video.mp4 -i lounge-video.mp4 \
  -filter_complex_threads 2 -filter_complex '
  [0:v]fps=30,format=yuv444p,settb=AVTB,split[main][loop];
  [main]trim=start_frame=15,setpts=PTS-STARTPTS,fps=30,settb=AVTB[first];
  [loop]trim=end_frame=15,setpts=PTS-STARTPTS,fps=30,settb=AVTB[tail];
  [1:v]fps=30,format=yuv444p,settb=AVTB,setpts=PTS-STARTPTS,fps=30,settb=AVTB[second];
  [2:v]fps=30,format=yuv444p,settb=AVTB,setpts=PTS-STARTPTS,fps=30,settb=AVTB[third];
  [first][second]xfade=transition=fade:duration=0.5:offset=3.5,fps=30,settb=AVTB[a];
  [a][third]xfade=transition=fade:duration=0.5:offset=7.5,fps=30,settb=AVTB[b];
  [b][tail]xfade=transition=fade:duration=0.5:offset=11.5,
  eq=contrast=1.035:saturation=1.08,unsharp=5:5:0.38,format=yuv420p[out]' \
  -map '[out]' -an -c:v libx264 -threads 3 -crf 16 -preset slow \
  -color_primaries bt709 -colorspace bt709 -color_trc bt709 -movflags +faststart \
  -force_key_frames 0,4,8 -frames:v 360 aura-tour.mp4
