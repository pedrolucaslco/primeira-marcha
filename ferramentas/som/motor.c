// Motor de 3 cilindros por modelo físico. uso: motor rpm carga semente > saida.f32 (88,2 kHz, um laço exato, tocado 2x p/ aquecer)
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#define FS 88200.0
static unsigned long long S=88172645463325252ULL; static double u(){S^=S<<13;S^=S>>7;S^=S<<17;return (S>>11)*(1.0/9007199254740992.0);} static double ga(){return sqrt(-2*log(u()+1e-12))*cos(6.283185307*u());}
typedef struct{double b0,b1,b2,a1,a2,x1,x2,y1,y2;}Bq; static double bq(Bq*f,double x){double y=f->b0*x+f->b1*f->x1+f->b2*f->x2-f->a1*f->y1-f->a2*f->y2;f->x2=f->x1;f->x1=x;f->y2=f->y1;f->y1=y;return y;}
static Bq bp(double f,double q){double w=2*M_PI*f/FS,al=sin(w)/2/q,a0=1+al;Bq r={al/a0,0,-al/a0,-2*cos(w)/a0,(1-al)/a0};return r;} static Bq lp(double f,double q){double w=2*M_PI*f/FS,al=sin(w)/2/q,c=cos(w),a0=1+al;Bq r={(1-c)/2/a0,(1-c)/a0,(1-c)/2/a0,-2*c/a0,(1-al)/a0};return r;} static Bq hp(double f,double q){double w=2*M_PI*f/FS,al=sin(w)/2/q,c=cos(w),a0=1+al;Bq r={(1+c)/2/a0,-(1+c)/a0,(1+c)/2/a0,-2*c/a0,(1-al)/a0};return r;}
typedef struct{double*d;int n,i;double lpz,r,k;}Dt; static Dt duto(double seg,double r,double k){Dt t;t.n=(int)(seg*FS);t.d=calloc(t.n,8);t.i=0;t.lpz=0;t.r=r;t.k=k;return t;} static double dt(Dt*t,double x){double y=t->d[t->i];t->lpz+=t->k*(y-t->lpz);double o=x+t->r*t->lpz;t->d[t->i]=o;if(++t->i>=t->n)t->i=0;return o;}
int main(int c,char**v){double rpm=atof(v[1]),L=atof(v[2]);S^=atoi(v[3])*0x9E3779B97F4A7C15ULL;for(int i=0;i<40;i++)u();
 double seg=2.2;int ciclos=(int)round(seg*rpm/120);if(ciclos<8)ciclos=8;int n=(int)round(ciclos*120/rpm*FS/2)*2;double tc=n/(double)ciclos; // amostras por ciclo de 720 graus
 double lenta=rpm<1000?1:0,sig=lenta?.13:.055+(L<.3?.05:0); int NE=ciclos*3; double*A=malloc(NE*8),*J=malloc(NE*8);
 double cil[3]={1,.9,1.06}; for(int i=0;i<NE;i++){A[i]=cil[i%3]*(1+sig*ga());if(A[i]<.3)A[i]=.3;J[i]=(lenta?1.8:.7)*ga()/720*tc; if(L<.3&&rpm>2300&&u()<.09)A[i]*=1.8;}
 double*esc=calloc(n,8),*adm=calloc(n,8),*mec=calloc(n,8),*comb=calloc(n,8);
 double pot=(.2+.8*L)*(.75+.25*rpm/4000),tb=.0009*FS; 
 for(int e=0;e<NE;e++){double t0=(e/3.0)*tc+J[e]; double dur=tc*230/720;
  // escape: descarga rápida + empurrão do pistão, com turbulência
  for(int i=0;i<(int)(dur*1.1);i++){double t=i,p=(t/tb)*exp(1-t/tb)+.3*pow(sin(M_PI*fmin(1,t/dur)),2);p*=A[e]*pot;int k=((int)t0+i+2*n)%n;esc[k]+=p+p*p*ga()*(.16+.22*L);}
  // admissão, 360 graus depois
  for(int i=0;i<(int)dur;i++){double x=i/dur,p=pow(sin(M_PI*x),1.5)*(.25+.75*L)*A[(e+1)%NE];int k=((int)(t0+tc*.45)+i+2*n)%n;adm[k]+=p+p*ga()*(.10+.10*(1-L));}
  // pancada da combustão no bloco
  for(int i=0;i<700;i++){int k=((int)(t0-tc*140/720)+i+2*n)%n;comb[k]+=A[e]*(.25+.75*L)*exp(-i/130.0)*(sin(i*.092)+.6*sin(i*.151)+.7*ga());}
 }
 // válvulas e injetores: 4 toques por cilindro e ciclo
 for(int e=0;e<ciclos*12;e++){double t0=(e+.3*(e%3==1))*tc/12+ga()*14,a=(.6+.5*u())*(.7+.3*(e%4==0));for(int i=0;i<420;i++){int k=((int)t0+i+2*n)%n;mec[k]+=a*exp(-i/55.0)*ga();}}
 Dt c1[1]={duto(.0031,-.42,.5)},col=duto(.0117,-.5,.32),sil=duto(.0052,-.38,.28),ad=duto(.0044,-.45,.4); Bq m1=bp(118,2.2),m2=bp(232,2.6),m3=bp(395,2.4),m4=lp(780,.6),m5=lp(2600,.6),a1=bp(205,2.4),a2=bp(430,2.8),a3=bp(860,2),a4=lp(1900,.6),v1=bp(2900,1.3),v2=bp(5200,1.5),k1=bp(1150,1.1),k2=bp(420,1.2),h=hp(24,.7),dc=hp(20,.7);
 double amax=0,*o=malloc(n*8); double r1=0,r2=0;
 for(int pass=0;pass<3;pass++)for(int i=0;i<n;i++){double x=bq(&dc,esc[i]);x=dt(&c1[0],x);x=dt(&col,x*.6);double s=dt(&sil,bq(&m4,x))*.8+bq(&m1,x)*1.0+bq(&m2,x)*.95+bq(&m3,x)*.7+bq(&m5,x)*(.34+.3*L);
  double y=dt(&ad,adm[i]);y=bq(&a1,y)*1.2+bq(&a2,y)*1.1+bq(&a3,y)*.7+bq(&a4,y)*.3;double w=bq(&v1,mec[i])*.050+bq(&v2,mec[i])*.030,q=bq(&k1,comb[i])*.16+bq(&k2,comb[i])*.22;
  double f=2*M_PI*i/tc; double bl=(.10*sin(2*f+.4)+(.20+.22*L)*sin(3*f)+.10*sin(6*f+1.1)+.05*sin(4*f+.2)+.03*sin(9*f))*(.8+.2*L); // desbalanço de 3 cilindros: ordens 1; 1,5; 3
  double cor=.0035*(sin(f*37)+.7*sin(f*46+1)); // correia e alternador
  double g=s*.62+y*(.35+.35*L)+w*(.7+rpm/5000)+q+bl*.55*fmin(1,1500/rpm)+cor;g=bq(&h,g);if(pass==2){o[i]=g;}}
 double rms=0;for(int i=0;i<n;i++)rms+=o[i]*o[i];rms=sqrt(rms/n);double alvo=.085*(.75+.55*L)*(1+.55*(rpm-800)/5500);float*z=malloc(n*4);for(int i=0;i<n;i++)z[i]=(float)(tanh(o[i]*alvo/rms*2.2)/2.2);
 fwrite(z,4,n,stdout);fprintf(stderr,"%d %.3f\n",n,rms);return 0;}
