import subprocess, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from master import master  # 13 Dec: final loudness master for the video check
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
eps = [l.rstrip("\n").split("\t") for l in open("eps.tsv")]
def dur(p): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",p]))
def esc(t): return t.replace("\\","\\\\").replace(":", "\\:").replace("'", "’")
parts=[]; chapters=[]; t=0.0
# 4-second title card
subprocess.run(["ffmpeg","-y","-v","error","-f","lavfi","-i","color=c=0xF4EFE6:s=1920x1080:d=4:r=30","-f","lavfi","-i","anullsrc=r=48000:cl=stereo",
  "-vf",f"drawtext=fontfile={F.format('ExtraBold')}:text='The Sticks':fontsize=150:fontcolor=0x1E1E28:x=(w-tw)/2:y=380,"
        f"drawtext=fontfile={F.format('SemiBold')}:text='Season 1 · all 12 episodes':fontsize=60:fontcolor=0x5A5A6A:x=(w-tw)/2:y=600",
  "-t","4","-c:v","libx264","-pix_fmt","yuv420p","-c:a","aac","-ar","48000","-ac","2","p00.mp4"],check=True)
parts.append("p00.mp4"); chapters.append((0.0,"Intro")); t=4.0
for n, title, _ in eps:
    src=f"e{n}.mp4"; out=f"p{int(n):02d}.mp4"
    lab=esc(f"Episode {n}"); tt=esc(title)
    fc=("[0:v]split[a][b];[a]scale=1920:-2,crop=1920:1080,boxblur=30:3,eq=brightness=-0.15[bg];"
        "[b]scale=-2:1080[fg];[bg][fg]overlay=(W-w)/2:0,"
        f"drawtext=fontfile={F.format('Bold')}:text='THE STICKS':fontsize=34:fontcolor=white@0.85:x=60:y=60,"
        f"drawtext=fontfile={F.format('ExtraBold')}:text='{lab}':fontsize=44:fontcolor=white:x=60:y=110,"
        f"drawtext=fontfile={F.format('SemiBold')}:text='{tt}':fontsize=40:fontcolor=white@0.9:x=60:y=170,format=yuv420p[v]")
    subprocess.run(["ffmpeg","-y","-v","error","-i",src,"-filter_complex",fc,"-map","[v]","-map","0:a","-r","30","-c:v","libx264","-crf","20","-preset","veryfast","-c:a","aac","-ar","48000","-ac","2",out],check=True)
    chapters.append((t,f"Episode {n}: {title}")); t+=dur(out); parts.append(out)
open("list.txt","w").write("".join(f"file '{p}'\n" for p in parts))
subprocess.run(["ffmpeg","-y","-v","error","-f","concat","-safe","0","-i","list.txt","-c","copy","the_sticks_season1.mp4"],check=True)
master("the_sticks_season1.mp4", bitrate="128k")  # -14 LUFS, <= -1.5 dBTP, video copied; 128k keeps 14 min under 45 MB
open("chapters.txt","w").write("\n".join(f"{int(a//60)}:{int(a%60):02d} {n}" for a,n in chapters))
print(round(t/60,1),"min")
