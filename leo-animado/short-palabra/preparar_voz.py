"""Corta las tomas de voz, las nivela y guarda guion.js (tiempos, palabras y volumen por fotograma).
Uso: python3 preparar_voz.py <carpeta con narr.mp3, leo.mp3, mama.mp3 y musica.mp3>. Solo hace falta si cambian las voces."""
import json, math, pathlib, struct, subprocess, sys
D = pathlib.Path(__file__).resolve().parent; S = pathlib.Path(sys.argv[1])
VEL = 1.06; DUR = 40.68
# id, toma, desde, hasta, segundo en el vídeo, palabras (texto, segundo en la toma)
C = [
 ("L1","leo",0,.72,.10,[("¡Espera!",.07)]),
 ("N1","narr",0,2.33,.85,[("Cada",.07),("palabra",.32),("que",.64),("dices",.72),("te",1.2),("cuesta",1.32),("un",1.76),("euro.",2.0)]),
 ("L2","leo",1.17,2.36,3.0,[("¡Esperaaa!",1.46)]),
 ("L3","leo",2.73,3.26,5.5,[("¡Ay!",2.8)]),
 ("N2","narr",2.51,4.16,6.05,[("Y",2.6),("los",2.72),("gritos",2.92),("también",3.33),("cuentan.",3.68)]),
 ("N3","narr",4.24,5.66,7.7,[("Así",4.3),("que",4.72),("te",4.88),("lo",5.04),("tragas.",5.28)]),
 ("N3b","narr",5.83,7.52,9.15,[("El",5.9),("grito…",6.04),("y",6.77),("el",6.88),("charco.",7.04)]),
 ("N4a","narr",7.68,10.1,11.3,[("Entras",7.8),("a",8.28),("por",8.4),("pan",8.56),("y",8.84),("lo",8.96),("pides",9.12),("con",9.52),("mímica.",9.64)]),
 ("N4b","narr",10.38,11.22,13.75,[("Te",10.4),("dan",10.56),("un",10.72),("pulpo.",10.84)]),
 ("M1","mama",.08,1.1,15.4,[("¿De",.1),("dónde",.2),("vienes?",.48)]),
 ("M2","mama",1.31,2.24,16.5,[("¿Y",1.4),("con",1.52),("quién?",1.76)]),
 ("M3","mama",2.45,3.72,17.55,[("¿Y",2.6),("ese",2.8),("pulpo?",3.12)]),
 ("N5","narr",11.48,14.52,18.9,[("Aguantas.",11.66),("Aguantas.",12.56),("¡Y",13.4),("no",13.68),("aguantas!",13.84)]),
 ("L4","leo",3.61,5.25,21.75,[("¡Que",3.64),("me",3.72),("lo",3.8),("han",3.92),("dado",4.08),("sin",4.32),("querer,",4.48),("mamá!",4.8)]),
 ("N6","narr",14.74,16.82,23.5,[("Ocho",14.9),("euros,",15.36),("por",15.92),("un",16.16),("pulpo.",16.36)]),
 ("M4","mama",4.12,6.15,25.65,[("Ay,",4.2),("hijo…",4.64),("te",5.44),("quiero.",5.68)]),
 ("N7","narr",16.94,18.55,27.7,[("Y",17.0),("a",17.28),("eso",17.36),("hay",17.68),("que",17.84),("contestar.",18.12)]),
 ("L5","leo",5.69,6.21,29.3,[("Y",5.78),("yo.",5.92)]),
 ("N8","narr",18.72,21.33,30.1,[("Por",18.8),("cierto,",19.08),("¿te",19.6),("has",19.76),("fijado",19.92),("en",20.24),("quién",20.4),("iba",20.64),("en",20.8),("el",20.96),("bus?",21.16)]),
 ("N9","narr",21.68,24.52,32.75,[("Porque",21.75),("cada",22.08),("euro",22.4),("que",22.64),("pierdes…",22.84),("lo",23.6),("cobra",23.84),("ella.",24.24)]),
 ("M5","mama",6.67,8.38,35.5,[("Tú",6.71),("habla,",6.88),("hijo.",7.2),("Tú",7.76),("habla.",8.0)]),
 ("L6","leo",6.5,7.48,37.3,[("¡Devuélvemelo!",6.6)]),
]
def pcm(args):
    r = subprocess.run(["ffmpeg","-v","error",*args,"-ac","1","-ar","48000","-f","s16le","-"],capture_output=True,check=True).stdout
    return struct.unpack(f"<{len(r)//2}h", r)
out=[]
for id,src,a,b,t,w in C:
    v = VEL if src=="narr" else 1
    cut = f"atrim={a}:{b},asetpts=PTS-STARTPTS" + (f",atempo={v}" if v!=1 else "")
    x = pcm(["-i",str(S/f"{src}.mp3"),"-af",cut])
    loud = [s for s in x if abs(s)>500]; rms = math.sqrt(sum(s*s for s in loud)/max(1,len(loud)))/32768
    g = -17.5 - 20*math.log10(rms); d = len(x)/48000
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(S/f"{src}.mp3"),"-af",
        f"{cut},volume={g:.2f}dB,alimiter=limit=0.84:level=false,afade=t=in:d=0.012,afade=t=out:st={d-.03:.3f}:d=0.03",
        "-ac","1","-ar","48000","-b:a","128k",str(D/f"assets/voz/{id}.mp3")],check=True)
    n=1600; env=[math.sqrt(sum(s*s for s in x[i:i+n])/n) for i in range(0,len(x),n)]; m=max(env)
    out.append(dict(id=id,q=id[0],t=t,d=round(d,3),w=[[p,round(t+max(0,s-a)/v,3)] for p,s in w],e=[round(min(1,e/m*1.15),2) for e in env]))
    print(id,t,"->",round(t+d,2),f"{g:+.1f} dB")
subprocess.run(["ffmpeg","-v","error","-y","-i",str(S/"musica.mp3"),"-t",str(DUR),"-af",f"afade=t=out:st={DUR-.12}:d=0.12","-b:a","160k",str(D/"assets/musica.mp3")],check=True)
(D/"guion.js").write_text("/* Generado por preparar_voz.py */\nconst DUR = %s;\nconst GUION = %s;\n"%(DUR,json.dumps(out,ensure_ascii=False,separators=(",",":")).replace('{"id"','\n{"id"')),"utf8")
