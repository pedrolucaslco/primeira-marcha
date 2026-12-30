import subprocess,numpy as np,json,glob
SR=44100; OUT='/home/claude/sim/sons/'; man={}
def rd(f,sr=SR): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar',str(sr),'-'],capture_output=True).stdout,np.float32).astype(np.float64)
def mp3(nome,x,br='112k'):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',br,OUT+nome+'.mp3'],input=x.astype(np.float32).tobytes(),check=True)
def laco(nome,x,br='112k',g=1):  # sinal periódico + sobra: o trecho [M, M+n] repete sem emenda mesmo com o preenchimento do mp3
    n=len(x); M=int(.12*SR); y=np.concatenate([x[-M:],x,x[:2*M]]) if n>2*M else np.tile(x,6); mp3(nome,y*g,br); man[nome]={'i':M/SR,'d':n/SR}
def costura(x,f=.35): # crossfade de potência constante para virar laço
    k=int(f*SR); a=x[:k]*np.sqrt(np.linspace(0,1,k))+x[-k:]*np.sqrt(np.linspace(1,0,k)); return np.concatenate([a,x[k:-k]])
from scipy.signal import resample_poly,butter,sosfilt
RP=[800,1150,1600,2200,3000,4000,5100,6300]
LIM=np.array([[20,80],[80,200],[200,500],[500,1200],[1200,3000],[3000,9000]])
def equaliza(x,alvo): # leva a energia de cada faixa ao alvo com uma curva suave, sem tocar nos harmônicos
    n=len(x); hz=np.fft.rfftfreq(n,1/SR); c=np.sqrt(LIM[:,0]*LIM[:,1]); tot=np.zeros(6)
    for _ in range(6):
        X=np.fft.rfft(x); P=np.abs(X)**2; b=np.array([10*np.log10(P[(hz>=a)&(hz<d)].sum()/P.sum()+1e-12) for a,d in LIM]); g=np.clip((np.array(alvo)-b)*.8,-14,14); tot=np.clip(tot+g,-26,26); G=np.interp(np.log(hz+1),np.log(c),g); x=np.fft.irfft(X*10**(G/20),n)
    X=np.fft.rfft(x); X[hz<22]=0; X*=1/np.sqrt(1+(hz/9000)**6); return np.fft.irfft(X,n)
if __name__=='__main__':
    for i,r in enumerate(RP):
        for c,n in ((1,'c'),(.08,'l')):
            raw=np.frombuffer(subprocess.run(['./motor',str(r),str(c),str(i*7+(c>.5)+3)],capture_output=True).stdout,np.float32); n2=len(raw)//2; F=np.fft.rfft(raw); x=np.fft.irfft(F[:n2//2+1],n2)*.5
            q=(r-800)/5500; on=np.array([-8-5*q,-4.5-1.5*q,-4.5+.5*q,-8+2*q,-15+3*q,-24+4*q]); off=np.array([-6.5-3*q,-3.6,-5.5,-11+2*q,-17+3*q,-25+4*q]); x=equaliza(x,on if n=='c' else off); alvo=.12*(1 if n=='c' else .62)*(1+.5*q); x=np.tanh(x/np.sqrt((x**2).mean())*alvo*1.5)/1.5
            laco(f'm{n}{r}',x)
            man[f'm{n}{r}']['rpm']=round(120*round(2.2*r/120)*88200/len(raw),2)
    G='gse/package/public/sounds/'; F='_fastmotion_sfx/package/sounds/'
    nor=lambda x,p=.8:x/np.abs(x).max()*p
    def apara(x,l=.012): w=np.where(np.abs(x)>l*np.abs(x).max())[0]; return x[max(0,w[0]-60):w[-1]+400]
    um=lambda nome,f,p=.8,dur=None:mp3(nome,(lambda y:nor(y,p)*np.concatenate([np.ones(max(0,len(y)-400)),np.linspace(1,0,min(400,len(y)))]))(apara(rd(f))[:int(dur*SR) if dur else None]),'96k')
    um('partida',G+'opengameart/car_start-1.mp3'); um('batida1',G+'opengameart/car_crash-1.mp3',.95); um('batida2',G+'opengameart/car_crash-2.mp3',.95)
    for i in (0,2,3): um(f'lata{i}',G+f'impact-sounds/impactMetal_heavy_00{i}.mp3')
    um('vidro','media-cut-workbench-sounds-sfx/package/audio/032-glass-break.wav'); um('vidro2',G+'impact-sounds/impactGlass_heavy_001.mp3'); um('baque',G+'impact-sounds/impactPlate_heavy_001.mp3') if glob.glob(G+'impact-sounds/impactPlate_heavy_001.mp3') else None
    for n,f in (('cambio1','mechanical/mechanical-latch-heavy'),('cambio2','mechanical/mechanical-lock-heavy'),('catraca','mechanical/mechanical-ratchet-heavy'),('solta','mechanical/mechanical-switch-heavy'),('fivela','interface/click-clip-firm'),('rele1','interface/click-rocker-medium'),('rele2','interface/click-rocker-soft'),('chave','mechanical/mechanical-switch-light')): um(n,F+f+'.flac')
    s=rd(G+'freesound/tire_skid-4.mp3')[int(2.3*SR):int(4.7*SR)]; laco('derrapa',costura(nor(s,.7),.4)); um('canta1',G+'freesound/tire_skid-3.mp3',.7); um('canta2',G+'freesound/tire_skid-2.mp3',.7)
    def cama(nome,f,a,b,rms): # leito contínuo: iguala o volume ao longo do tempo antes de fechar o laço
        x=rd(f)[int(a*SR):int(b*SR)]; w=int(.5*SR); e=np.sqrt(np.convolve(x**2,np.ones(w)/w,'same'))+1e-4; x=x/e**.8; x=costura(x,1.0); laco(nome,x/np.sqrt((x**2).mean())*rms,'96k')
    cama('rua',G+'freesound/traffic-3.mp3',.3,14.6,.13); cama('rodagem',G+'freesound/traffic-1.mp3',1,8,.16); cama('vento',G+'opengameart/wind-1.mp3',.2,5.8,.16)
    h=rd(G+'opengameart/car_horn-1.mp3')[int(.03*SR):int(.26*SR)]; N=1<<17; X=np.abs(np.fft.rfft(h*np.hanning(len(h)),N)); hz=np.fft.rfftfreq(N,1/SR); pk=[k for k in range(20,len(X)-20) if X[k]==X[k-20:k+21].max() and hz[k]>150 and hz[k]<9000]; pk=sorted(pk,key=lambda k:-X[k])[:46]; tt=np.arange(SR*2)/SR; rng=np.random.default_rng(4); y=sum(X[k]*np.sin(2*np.pi*round(hz[k]*2)/2*tt+rng.uniform(0,6.28))*(1+.05*np.sin(2*np.pi*rng.integers(1,9)*tt)) for k in pk); print('buzina',[round(hz[k]) for k in pk[:8]]); laco('buzina',nor(y,.6))
    json.dump(man,open('man.json','w'))
