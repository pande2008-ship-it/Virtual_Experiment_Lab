// Semiconductor parts (diodes, BJTs, MOSFETs) and potentiometer, with their device models.
// Loaded before analog.js. Models: Shockley diode (+ Zener breakdown), Ebers-Moll BJT, level-1 square-law MOSFET.
const VT=0.025852,GMIN=1e-12;
const LEDC={red:[1.9,2,'#ff4040'],green:[2.1,2,'#40ff60'],yellow:[2.0,2,'#ffe040'],blue:[3.0,3,'#4080ff'],white:[3.1,3,'#ffffff']};
const AK=[['A',-34,0],['K',34,0]];
const SEMI={
d4148:{n:'Diode 1N4148',d:'Small-signal silicon diode, Vf about 0.65 V at 5 mA.',pl:AK,k:[],dev:1},
d4007:{n:'Rectifier diode 1N4007',d:'1 A silicon rectifier, Vf about 0.65 V at 5 mA, 0.9 V at 1 A.',pl:AK,k:[],dev:1},
dsch:{n:'Schottky diode 1N5819',d:'Low forward drop, about 0.25 V at 10 mA.',pl:AK,k:[],dev:1},
dz:{n:'Zener diode',d:'Forward like a silicon diode; conducts in reverse above Vz.',pl:AK,k:[{k:'Vz',l:'Zener voltage Vz (V)',d:5.1}],dev:1},
dled:{n:'LED (analog)',d:'Glows with forward current. Always use a series resistor.',pl:AK,k:[{k:'c',l:'Colour',d:'red',o:['red','green','yellow','blue','white']}],dev:1},
dph:{n:'Photodiode',d:'Reverse photocurrent proportional to the light level (100 uA at 100 %).',pl:AK,k:[{k:'light',l:'Light level (%)',d:0}],dev:1},
npn:{n:'NPN transistor',d:'BJT with terminals B, C, E. Ebers-Moll model.',pl:[['B',-34,0],['C',14,-30],['E',14,30]],k:[{k:'bf',l:'Current gain hFE',d:100}],dev:1},
pnp:{n:'PNP transistor',d:'BJT with terminals B, C, E (emitter at the top, to +V).',pl:[['B',-34,0],['C',14,30],['E',14,-30]],k:[{k:'bf',l:'Current gain hFE',d:100}],dev:1},
nmos:{n:'N-channel MOSFET',d:'Enhancement MOSFET, terminals G, D, S. Square-law model, no body diode.',pl:[['G',-34,0],['D',14,-30],['S',14,30]],k:[{k:'Vth',l:'Threshold Vth (V)',d:2},{k:'Kp',l:'Kp (A/V², includes W/L)',d:0.1}],dev:1},
pmos:{n:'P-channel MOSFET',d:'Enhancement MOSFET, terminals G, D, S (source at the top, to +V).',pl:[['G',-34,0],['D',14,30],['S',14,-30]],k:[{k:'Vth',l:'Threshold |Vth| (V)',d:2},{k:'Kp',l:'Kp (A/V², includes W/L)',d:0.1}],dev:1},
pot:{n:'Potentiometer',d:'Three-terminal variable resistor. Wiper W moves from B (0 %) to A (100 %).',pl:[['A',-34,0],['B',34,0],['W',0,-28]],k:[{k:'R',l:'Total resistance (Ω)',d:10000},{k:'pos',l:'Wiper position (% from B to A)',d:50}]}};
const SP=(p,k)=>{const f=SEMI[p.t].k.find(x=>x.k==k);return p.p&&p.p[k]!==undefined?p.p[k]:f?f.d:undefined};
function dparams(p){const t=p.t;if(t=='d4148')return{is:2.52e-9,n:1.752};if(t=='d4007')return{is:1.41e-8,n:1.984};if(t=='dsch')return{is:1e-6,n:1.05};
if(t=='dz')return{is:1e-14,n:1,bv:Math.max(SP(p,'Vz'),.5),ibv:5e-3};
if(t=='dph')return{is:1e-9,n:1,iph:Math.min(100,Math.max(0,SP(p,'light')))/100*1e-4};
const c=LEDC[SP(p,'c')]||LEDC.red;return{is:.01*Math.exp(-c[0]/(c[1]*VT)),n:c[1],led:1}}
// diode current and conductance at voltage v (anode - cathode)
function dio(v,q){const nv=q.n*VT,e=Math.exp(Math.min(v/nv,80));let i=q.is*(e-1),g=q.is*e/nv;if(q.bv){const nz=1.2*VT,ex=Math.exp(Math.min(-(v+q.bv)/nz,80));i-=q.ibv*ex;g+=q.ibv*ex/nz}if(q.iph)i-=q.iph;return[i+GMIN*v,g+GMIN]}
// junction voltage limiting for Newton iteration (SPICE style)
function limD(vn,vo,q){const nv=q.n*VT,vc=nv*Math.log(nv/(1.4142*q.is));if(vn>vc&&Math.abs(vn-vo)>2*nv){if(vo>0){const a=1+(vn-vo)/nv;vn=a>0?vo+nv*Math.log(a):vc}else vn=nv*Math.log(vn/nv)}else if(q.bv&&vn<vo-1)vn=vo-1;return vn}
// Ebers-Moll transport model; vbe and vbc are NPN-polarised
function bjt(vbe,vbc,q){const e1=Math.exp(Math.min(vbe/VT,80)),e2=Math.exp(Math.min(vbc/VT,80)),If=q.is*(e1-1),Ir=q.is*(e2-1),gf=q.is*e1/VT,gr=q.is*e2/VT;return{ic:If-Ir*(1+1/q.br),ib:If/q.bf+Ir/q.br,icbe:gf,icbc:-gr*(1+1/q.br),ibbe:gf/q.bf,ibbc:gr/q.br}}
// level-1 MOSFET, NMOS-like with vds >= 0
function mos(vgs,vds,q){const vov=vgs-q.vt;if(vov<=0)return{id:0,gm:0,gds:0,reg:'cutoff'};const l=1+q.lam*vds;if(vds<vov){const f=vov*vds-vds*vds/2;return{id:q.kp*f*l,gm:q.kp*vds*l,gds:q.kp*((vov-vds)*l+f*q.lam),reg:'triode'}}const f=vov*vov/2;return{id:q.kp*f*l,gm:q.kp*vov*l,gds:q.kp*f*q.lam,reg:'saturation'}}
function mosEval(vg,vd,vs,q){const p=q.p;let sw=false,vgs=p*(vg-vs),vds=p*(vd-vs);if(vds<0){sw=true;vgs=p*(vg-vd);vds=p*(vs-vd)}return Object.assign(mos(vgs,vds,q),{sw})}
const LED_HEX=c=>(LEDC[c]||LEDC.red)[2];
function drawSemi(p,s){const t=p.t,sl=s=='#7dd3fc',ln='stroke="#e6ece8" stroke-width="2" fill="none"',lab=(y,x)=>`<text y="${y}" text-anchor="middle" font-size="10" fill="#e6ece8">${x}</text>`,hit=(x1,y1,x2,y2)=>`<rect x="${x1}" y="${y1}" width="${x2-x1}" height="${y2-y1}" fill="#fff" fill-opacity=".01" stroke="${sl?s:'none'}"/>`,sm=(x,y,tx)=>`<text x="${x}" y="${y}" font-size="8" fill="#cfe">${tx}</text>`;
if(t[0]=='d'){const nm={d4148:'1N4148',d4007:'1N4007',dsch:'1N5819',dz:'Zener '+fmt(SP(p,'Vz'),'V'),dled:'LED '+SP(p,'c'),dph:'Photodiode'}[t];let g=hit(-36,-18,36,18);
if(t=='dled')g+=`<circle r="15" cx="0" cy="0" fill="${LED_HEX(SP(p,'c'))}" fill-opacity="${(p.br||0).toFixed(2)}"/>`;
g+=`<path d="M-34 0H-10M10 0H34" ${ln}/><path d="M-10 -11V11L10 0Z" fill="#e6ece8"/>`;
g+=t=='dz'?`<path d="M14 -15L10 -11V11L6 15" ${ln}/>`:t=='dsch'?`<path d="M14 -15V-11H10V11H6V15" ${ln}/>`:`<path d="M10 -11V11" ${ln}/>`;
if(t=='dled')g+=`<path d="M-2 -16L6 -24M3 -24H6V-21M4 -12L12 -20M9 -20H12V-17" ${ln}/>`;
if(t=='dph')g+=`<path d="M8 -24L0 -16M0 -19V-16H3M14 -20L6 -12M6 -15V-12H9" ${ln}/>`;
return g+sm(-34,-6,'A')+sm(26,-6,'K')+lab(-28,`${p.id} · ${nm}`)}
if(t=='npn'||t=='pnp'){const n=t=='npn';return hit(-36,-32,18,32)+`<circle cx="2" cy="0" r="22" fill="none" stroke="#777" stroke-width="1.5"/><path d="M-34 0H-6M-6 -14V14M-6 -8L14 -20V-30M-6 8L14 20V30" ${ln}/><polygon points="${n?'10,17 1.6,15.45 4.7,10.3':'2.5,-11 7.9,-17.7 10.9,-12.5'}" fill="#e6ece8"/>`+sm(-30,-4,'B')+sm(18,-26,n?'C':'E')+sm(18,36,n?'E':'C')+lab(-40,`${p.id} · ${t.toUpperCase()}`)}
if(t=='nmos'||t=='pmos'){const n=t=='nmos',dy=n?-1:1;return hit(-36,-32,18,32)+`<path d="M-34 0H-16M-16 -14V14M-10 -16V-9M-10 -4V4M-10 9V16M-10 -12H14V${n?'-30':'-30'}M-10 12H14V30M-10 0H14V${n?'12':'-12'}" ${ln}/><polygon points="${n?'-10,0 -4,-3 -4,3':'-4,0 -10,-3 -10,3'}" fill="#e6ece8"/>`+sm(-30,-4,'G')+sm(18,n?-26:34,n?'D':'D')+sm(18,n?34:-26,'S')+lab(-40,`${p.id} · ${n?'NMOS':'PMOS'}`)}
if(t=='pot')return hit(-36,-30,36,12)+`<polyline points="-34,0 -22,0 -17,-8 -9,8 -1,-8 7,8 15,-8 20,0 34,0" ${ln} stroke-linejoin="round"/><path d="M0 -28V-14" ${ln}/><polygon points="0,-8 -4,-16 4,-16" fill="#e6ece8"/>`+lab(-34,`${p.id} · ${fmt(SP(p,'R'),'Ω')} @ ${SP(p,'pos')}%`)}
