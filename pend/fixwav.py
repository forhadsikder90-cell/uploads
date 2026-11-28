import wave,sys
src,dst=sys.argv[1],sys.argv[2]
r=wave.open(src); p=r.getparams(); fr=r.readframes(r.getnframes()); r.close()
w=wave.open(dst,'wb'); w.setnchannels(p.nchannels); w.setsampwidth(p.sampwidth); w.setframerate(p.framerate); w.writeframes(fr); w.close()
print(dst, p.nchannels,p.sampwidth,p.framerate, p.nframes/p.framerate)
