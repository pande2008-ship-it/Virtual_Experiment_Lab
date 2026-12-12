// Analog parts, op-amp ICs, instruments and the transient solver.
// Modified nodal analysis with backward-Euler capacitors/inductors. Loaded before app.js.
const L2=s=>s.split(' '),NB=600,GA=1e5;
const OPAMPS={
'741':{d:'General-purpose op-amp',a:1,p:L2('NULL IN- IN+ V- NULL OUT V+ NC'),vp:'V+',vn:'V-',mh:1.5,ml:1.5,oa:[['IN+','IN-','OUT']]},
'LM358':{d:'Dual op-amp',a:1,p:L2('1OUT 1IN- 1IN+ GND 2IN+ 2IN- 2OUT VCC'),vp:'VCC',vn:'GND',mh:1.5,ml:.1,oa:[['1IN+','1IN-','1OUT'],['2IN+','2IN-','2OUT']]},
'LM324':{d:'Quad op-amp',a:1,p:L2('1OUT 1IN- 1IN+ VCC 2IN+ 2IN- 2OUT 3OUT 3IN- 3IN+ GND 4IN+ 4IN- 4OUT'),vp:'VCC',vn:'GND',mh:1.5,ml:.1,oa:[['1IN+','1IN-','1OUT'],['2IN+','2IN-','2OUT'],['3IN+','3IN-','3OUT'],['4IN+','4IN-','4OUT']]}};
const AP={
res:{n:'Resistor',pl:[['A',-34,0],['B',34,0]],k:[{k:'R',l:'Resistance (Ω)',d:1000}]},
cap:{n:'Capacitor',pl:[['A',-34,0],['B',34,0]],k:[{k:'C',l:'Capacitance (F)',d:1e-6}]},
ind:{n:'Inductor',pl:[['A',-34,0],['B',34,0]],k:[{k:'L',l:'Inductance (H)',d:1e-3}]},
fg:{n:'Function generator',pl:[['OUT',60,-12,'#ffd23f'],['COM',60,12,'#222']],k:[{k:'w',l:'Waveform',d:'sine',o:['sine','square','triangle','sawtooth']},{k:'f',l:'Frequency (Hz)',d:1000},{k:'A',l:'Amplitude (V peak)',d:1},{k:'off',l:'DC offset (V)',d:0},{k:'duty',l:'Duty cycle (%), square only',d:50},{k:'on',l:'Output',d:'ON',o:['ON','OFF']}]},
acs:{n:'Dual AC supply (±)',pl:[['CH1',55,-14,'#ff4d4d'],['COM',55,0,'#222'],['CH2',55,14,'#4c8dff']],k:[{k:'A',l:'Peak voltage (V)',d:12},{k:'f',l:'Frequency (Hz)',d:50}]},
dcs:{n:'Dual DC supply (±)',pl:[['+V',55,-14,'#ff4d4d'],['COM',55,0,'#222'],['-V',55,14,'#4c8dff']],k:[{k:'V',l:'Voltage (±V)',d:12}]},
dmm:{n:'Digital multimeter',pl:[['V/Ω/A',-20,44,'#ff4d4d'],['COM',20,44,'#222']],k:[{k:'m',l:'Mode',d:'DC V',o:['DC V','AC V','Ω','Continuity','DC A']}]},
scope:{n:'Oscilloscope',pl:[['CH1',-30,40,'#ffd23f'],['CH2',0,40,'#5ec8ff'],['GND',30,40,'#222']],k:[]}};
Object.assign(AP,SEMI);
const CATS=[['Logic gates · 2-input',['7400','7402','7408','7432','7486','4077']],['Logic gates · NOT',['7404']],['Logic gates · 3 / 4-input',['7410','7411','7420','7421']],['Multiplexers',['74151','74153','74157']],['Decoders / display drivers',['74138','7447','7448']],['Flip-flops',['7473','7474','7476','74112']],['Counters',['7490','7493','74191','4017']],['Displays and analyzers',['ssa','ssc','la']],['Op-amp ICs',['741','LM358','LM324']],['Semiconductors · Diodes',['d4148','d4007','dsch','dz','dled','dph']],['Semiconductors · Transistors',['npn','pnp','nmos','pmos']],['Passive components',['res','cap','ind','pot']],['Sources and supplies',['vcc','gnd','clk','dcs','acs','fg']],['Instruments',['dmm','scope']],['Inputs and outputs',['sw','led']]];
const NAMES={sw:'Logic switch',led:'LED indicator',vcc:'+5 V supply',gnd:'Ground (0 V)',clk:'Clock source'};
const PRE={res:'R',cap:'C',ind:'L',fg:'G',acs:'A',dcs:'B',dmm:'M',scope:'O',sw:'S',led:'D',vcc:'P',gnd:'P',clk:'P'};
Object.assign(PRE,{d4148:'D',d4007:'D',dsch:'D',dz:'D',dled:'D',dph:'D',npn:'Q',pnp:'Q',nmos:'Q',pmos:'Q',pot:'X'});
Object.assign(PRE,{ssa:'H',ssc:'H',la:'Y'});
const SIM={paused:false,step:0};
const PAL=['#ff9f1c','#2ec4b6','#ff5d8f','#b388ff','#00bbf9','#9ef01a','#ffd166','#f08080'],RC={out:'#ffb347',in:'#5ec8ff',pwr:'#ff6b6b',nc:'#777'};
const SI=[[1e9,'G'],[1e6,'M'],[1e3,'k'],[1,''],[1e-3,'m'],[1e-6,'µ'],[1e-9,'n'],[1e-12,'p']];
const fmt=(v,u)=>{if(!isFinite(v))return'OL';if(Math.abs(v)<1e-12)return'0 '+u;const a=Math.abs(v);for(const[s,x]of SI)if(a>=s*.9995)return+(v/s).toPrecision(3)+' '+x+u;return+(v/1e-12).toPrecision(3)+' p'+u};
const cmp=v=>typeof v=='string'?v:fmt(v,'').trim().replace(' ','');
const parseV=s=>{s=String(s).trim().replace('µ','u');const m=s.match(/^([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s*(meg|[pnumkKMG])?/);if(!m)return NaN;return+(+m[1]*({p:1e-12,n:1e-9,u:1e-6,m:1e-3,k:1e3,K:1e3,M:1e6,G:1e9,meg:1e6}[m[2]]||1)).toPrecision(12)};
const P=(p,k)=>{const f=AP[p.t].k.find(x=>x.k==k);return p.p&&p.p[k]!==undefined?p.p[k]:f.d};
const cleanP=p=>{if(!AP[p.t]||!p.p||typeof p.p!='object')return undefined;const o={};AP[p.t].k.forEach(f=>{const v=p.p[f.k];if(v===undefined)return;if(f.o){if(f.o.includes(v))o[f.k]=v}else if(isFinite(+v))o[f.k]=+v});return o};
function role(t,i){const d=IC[t];if(!d)return;const n=d.p[i-1];if(n=='NC'||n=='NULL')return'nc';if(n=='VCC'||n=='GND'||n=='VDD'||n=='VSS'||n=='V+'||n=='V-')return'pwr';if(d.g)return d.g.some(a=>a[a.length-1]==i)?'out':'in';if(d.oa)return d.oa.some(s=>s[2]==n)?'out':'in';return d.o&&d.o.includes(n)?'out':'in'}
const sh=(w,t)=>w=='square'?null:w=='triangle'?(t<.5?4*t-1:3-4*t):w=='sawtooth'?2*t-1:Math.sin(2*Math.PI*t);
const wy=(p,ph)=>{const w=P(p,'w');return w=='square'?(ph<P(p,'duty')/100?1:-1):sh(w,ph)};
const wv=(p,t)=>{const ph=((P(p,'f')*t)%1+1)%1;return P(p,'off')+P(p,'A')*wy(p,ph)};
const shape=(p,W,H)=>{let s='';const n=80;for(let i=0;i<=n;i++){const y=P(p,'on')=='OFF'||!P(p,'A')?0:wy(p,(2*i/n)%1||(i==n?.999:0));s+=(i*W/n).toFixed(1)+','+(-y*H).toFixed(1)+' '}return s};
function drawAP(p,s){if(SEMI[p.t])return drawSemi(p,s);const t=p.t,sl=s=='#7dd3fc',lab=(y,x)=>`<text y="${y}" text-anchor="middle" font-size="10" fill="#e6ece8">${x}</text>`,hit=(w,h)=>`<rect x="${-w}" y="${-h}" width="${2*w}" height="${2*h}" fill="#fff" fill-opacity=".01" stroke="${sl?s:'none'}"/>`,sm=(x,y,a,tx)=>`<text x="${x}" y="${y}" text-anchor="${a}" font-size="8" fill="#cfe">${tx}</text>`;
if(t=='res')return hit(36,12)+`<polyline points="-34,0 -22,0 -17,-8 -9,8 -1,-8 7,8 15,-8 20,0 34,0" fill="none" stroke="#e6d98a" stroke-width="2.5" stroke-linejoin="round"/>`+lab(-16,`${p.id} · ${fmt(P(p,'R'),'Ω')}`);
if(t=='cap')return hit(36,16)+`<path d="M-34 0H-4M4 0H34M-4 -13V13M4 -13V13" stroke="#8fd3ff" stroke-width="2.5" fill="none"/>`+lab(-20,`${p.id} · ${fmt(P(p,'C'),'F')}`);
if(t=='ind')return hit(36,12)+`<path d="M-34 0H-20a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0a5 5 0 0 1 10 0H34" stroke="#ffb3d1" stroke-width="2.5" fill="none"/>`+lab(-14,`${p.id} · ${fmt(P(p,'L'),'H')}`);
if(t=='fg')return `<rect x="-50" y="-30" width="100" height="60" rx="4" fill="#223a2c" stroke="${s}" stroke-width="2"/><rect x="-42" y="-22" width="70" height="36" fill="#06140d"/><g transform="translate(-42 -4)"><polyline points="${shape(p,70,12)}" fill="none" stroke="#7dffb0" stroke-width="1.5"/></g><path d="M50 -12H60M50 12H60" stroke="#b8bcc4" stroke-width="3"/>${sm(47,-9,'end','OUT')}${sm(47,15,'end','COM')}<text x="-42" y="24" font-size="8" fill="#cfe">${P(p,'A')?fmt(P(p,'f'),'Hz')+' · '+fmt(P(p,'A'),'V'):'DC '+fmt(P(p,'off'),'V')}</text>`+lab(-36,`${p.id} · FUNC GEN`);
if(t=='acs'||t=='dcs')return `<rect x="-45" y="-30" width="90" height="60" rx="4" fill="${t=='acs'?'#3a2430':'#24303a'}" stroke="${s}" stroke-width="2"/><text y="2" text-anchor="middle" font-size="16" fill="#fff">${t=='acs'?'± AC':'± DC'}</text><text y="20" text-anchor="middle" font-size="9" fill="#cfe">${t=='acs'?fmt(P(p,'A'),'V')+' '+fmt(P(p,'f'),'Hz'):'±'+fmt(P(p,'V'),'V')}</text><path d="M45 -14H55M45 0H55M45 14H55" stroke="#b8bcc4" stroke-width="3"/>${sm(41,-11,'end','CH1'.replace('CH1',t=='acs'?'CH1':'+V'))}${sm(41,3,'end','COM')}${sm(41,17,'end',t=='acs'?'CH2':'-V')}`+lab(-36,`${p.id} · ${AP[t].n}`);
if(t=='dmm')return `<rect x="-40" y="-34" width="80" height="68" rx="5" fill="#2a2f3a" stroke="${s}" stroke-width="2"/><rect x="-32" y="-28" width="64" height="26" fill="#9bb59b"/><text x="30" y="-10" text-anchor="end" font-family="monospace" font-size="12" fill="#142014">${p.rd||'----'}</text><text y="14" text-anchor="middle" font-size="10" fill="#e6ece8">${P(p,'m')}</text><path d="M-20 34V44M20 34V44" stroke="#b8bcc4" stroke-width="3"/>${sm(-20,28,'middle','V/Ω/A')}${sm(20,28,'middle','COM')}`+lab(-40,`${p.id} · DMM`);
if(t=='scope')return `<rect x="-45" y="-30" width="90" height="60" rx="4" fill="#1d2a33" stroke="${s}" stroke-width="2"/><rect x="-38" y="-24" width="76" height="30" fill="#06140d"/><path d="M-38 -9H38M0 -24V6" stroke="#17402c"/><text y="22" text-anchor="middle" font-size="9" fill="#cfe">CH1 · CH2 · GND</text><path d="M-30 30V40M0 30V40M30 30V40" stroke="#b8bcc4" stroke-width="3"/>`+lab(-36,`${p.id} · SCOPE`)}
function fields(p){return AP[p.t].k.map(f=>{const v=P(p,f.k);return`<div class="fld"><label>${f.l}</label>${f.o?`<select data-k="${f.k}">${f.o.map(o=>`<option${o==v?' selected':''}>${o}</option>`).join('')}</select>`:`<input data-k="${f.k}" value="${cmp(v)}" aria-label="${f.l}">`}</div>`}).join('')+(p.t=='dmm'?'<div class="big" id="dmr">----</div><div class="mu">Wire V/Ω/A (red) and COM (black) like probes. DC A is a series meter: put it in the current path. Ω and Continuity measure with sources off.</div>':'')+(p.t=='fg'?'<canvas id="fgp" width="260" height="80"></canvas><div class="mu">Output preview. Wire OUT and COM, then watch it on an oscilloscope part.</div>':'')+(p.t=='scope'?'<div class="mu">Trace is drawn in the Oscilloscope panel. CH1 is the trigger.</div>':'')+(SEMI[p.t]&&SEMI[p.t].dev?'<div class="mu" id="devinfo">'+(p.info||'Switch the supply ON to see live values.')+'</div>':'')}
// ---------- solver ----------
let AN=null;
function buildAN(sig){const gnd=NET('T:GND'),idx={},deg=[0],pn={};let N=0;const nd=id=>{const r=NET(id);let i=0;if(r!=gnd){if(idx[r]===undefined){idx[r]=++N;deg[N]=0}i=idx[r]}pn[id]=i;return i},d=(...n)=>n.forEach(i=>{if(i>0)deg[i]++});
const A={sig,R:[],C:[],L:[],V:[],O:[],M:[],S:[],D:[],Q:[],F:[],bad:0,fs:[],h:{},pn,deg,t:0,nognd:!parts.some(p=>p.t=='gnd')},o=(p,k)=>p.id+':'+k;
parts.forEach(p=>{const t=p.t;if(t=='res'||t=='cap'||t=='ind'){const a=nd(o(p,1)),b=nd(o(p,2));d(a,b);if(t=='res')A.R.push({a,b,g:1/Math.max(P(p,'R'),1e-6)});else if(t=='cap')A.C.push({a,b,c:Math.max(P(p,'C'),1e-15),v:0});else A.L.push({a,b,l:Math.max(P(p,'L'),1e-12),i:0})}
else if(t=='fg'){const a=nd(o(p,1)),b=nd(o(p,2));d(a,b);const on2=P(p,'on')=='ON';A.V.push({p:a,m:b,f:tt=>on2?wv(p,tt):0});if(on2)A.fs.push(Math.max(P(p,'f'),.001))}
else if(t=='acs'){const a=nd(o(p,1)),c=nd(o(p,2)),b=nd(o(p,3)),am=P(p,'A'),f=Math.max(P(p,'f'),.001);d(a,b,c);A.V.push({p:a,m:c,f:tt=>am*Math.sin(2*Math.PI*f*tt)},{p:b,m:c,f:tt=>-am*Math.sin(2*Math.PI*f*tt)});A.fs.push(f)}
else if(t=='dcs'){const a=nd(o(p,1)),c=nd(o(p,2)),b=nd(o(p,3)),v=P(p,'V');d(a,b,c);A.V.push({p:a,m:c,f:()=>v},{p:b,m:c,f:()=>-v})}
else if(t=='dmm'){const r=nd(o(p,1)),b=nd(o(p,2)),m={id:p.id,part:p,r,b,ri:o(p,1),bi:o(p,2),mode:P(p,'m'),k:-1};if(m.mode=='DC A'){d(r,b);m.k=A.V.length;A.V.push({p:r,m:b,f:()=>0})}A.M.push(m);A.h[p.id]={a:new Float32Array(NB),n:0}}
else if(t=='scope'){A.S.push({part:p,c1:nd(o(p,1)),c2:nd(o(p,2)),g:nd(o(p,3))});A.h[p.id]={a:new Float32Array(NB),b:new Float32Array(NB),n:0}}
else if(SEMI[t]&&t[0]=='d'){const a=nd(o(p,1)),k=nd(o(p,2));d(a,k);A.D.push({a,k,q:dparams(p),part:p,vl:0,i:0,acc:0,n:0})}
else if(t=='npn'||t=='pnp'){const b=nd(o(p,1)),c=nd(o(p,2)),e=nd(o(p,3));d(b,c,e);A.Q.push({b,c,e,part:p,q:{p:t=='npn'?1:-1,is:1e-14,bf:Math.max(SP(p,'bf'),1),br:2},qj:{is:1e-14,n:1},vbe:0,vbc:0,ic:0,ib:0})}
else if(t=='nmos'||t=='pmos'){const g=nd(o(p,1)),dn=nd(o(p,2)),sn=nd(o(p,3));d(g,dn,sn);A.F.push({g,d:dn,s:sn,part:p,q:{p:t=='nmos'?1:-1,vt:Math.abs(SP(p,'Vth')),kp:Math.max(SP(p,'Kp'),1e-9),lam:.01},vg:0,vd:0,vs:0,id:0,reg:'cutoff'})}
else if(t=='pot'){const a=nd(o(p,1)),b=nd(o(p,2)),w=nd(o(p,3)),R=Math.max(SP(p,'R'),1e-3),f=Math.min(.999,Math.max(.001,SP(p,'pos')/100));d(a,b,w);A.R.push({a,b:w,g:1/(R*(1-f))},{a:w,b,g:1/(R*f)})}
else if(IC[p.t]&&IC[p.t].a){const D=IC[p.t],ix=n=>nd(o(p,D.p.indexOf(n)+1)),vp=ix(D.vp),vn=ix(D.vn);d(vp,vn);D.oa.forEach(s=>{const e={p:ix(s[0]),n:ix(s[1]),o:ix(s[2]),vp,vn,mh:D.mh,ml:D.ml,sat:0,pw:false,vh:0,vl:0};d(e.p,e.n,e.o);A.O.push(e)})}});
if(!(A.R.length||A.C.length||A.L.length||A.V.length||A.O.length||A.M.length||A.S.length||A.D.length||A.Q.length||A.F.length))return null;
A.N=N;A.dt=Math.min(1e-2,Math.max(1e-8,A.fs.length?Math.min(1/(200*Math.min(...A.fs)),1/(40*Math.max(...A.fs))):1e-4));A.v=new Float64Array(N+1);const M=N+A.V.length+A.O.length;A.Am=new Float64Array(M*M);A.b=new Float64Array(M);return A}
function solve(M,A,b){for(let c=0;c<M;c++){let p=c,m=Math.abs(A[c*M+c]);for(let r=c+1;r<M;r++){const v=Math.abs(A[r*M+c]);if(v>m){m=v;p=r}}if(m<1e-18)return false;if(p!=c){for(let k=c;k<M;k++){const t=A[c*M+k];A[c*M+k]=A[p*M+k];A[p*M+k]=t}const t=b[c];b[c]=b[p];b[p]=t}const d=A[c*M+c];for(let r=c+1;r<M;r++){const f=A[r*M+c]/d;if(f){for(let k=c;k<M;k++)A[r*M+k]-=f*A[c*M+k];b[r]-=f*b[c]}}}for(let r=M-1;r>=0;r--){let s=b[r];for(let k=r+1;k<M;k++)s-=A[r*M+k]*b[k];b[r]=s/A[r*M+r]}return true}
function stepAN(an){const{N,R,C,L,V,O,D,Q,F,dt}=an,M=N+V.length+O.length,t=an.t+dt,Am=an.Am,b=an.b,v=an.v,vv=i=>i>0?v[i]:0,nl=D.length+Q.length+F.length,tol=(x,y)=>Math.abs(x-y)>1e-6+1e-4*Math.abs(x);
O.forEach(e=>{const hi=vv(e.vp),lo=vv(e.vn);e.pw=hi-lo>2.5;e.vh=hi-e.mh;e.vl=lo+e.ml;if(!e.pw)e.sat=0});
let it=0,ch=1,ok=true;
while(ch&&it++<(nl?80:6)){ch=0;Am.fill(0);b.fill(0);const st=(i,j,x)=>{if(i>0&&j>0)Am[(i-1)*M+j-1]+=x},cu=(i,x)=>{if(i>0)b[i-1]+=x},g2=(x,y,g)=>{st(x,x,g);st(y,y,g);st(x,y,-g);st(y,x,-g)};
for(let i=1;i<=N;i++)Am[(i-1)*M+i-1]+=1e-12;
R.forEach(e=>g2(e.a,e.b,e.g));C.forEach(e=>{const g=e.c/dt;g2(e.a,e.b,g);cu(e.a,g*e.v);cu(e.b,-g*e.v)});L.forEach(e=>{const g=dt/e.l;g2(e.a,e.b,g);cu(e.a,-e.i);cu(e.b,e.i)});
V.forEach((e,k)=>{const r=N+k;if(e.p>0){Am[(e.p-1)*M+r]+=1;Am[r*M+e.p-1]+=1}if(e.m>0){Am[(e.m-1)*M+r]-=1;Am[r*M+e.m-1]-=1}b[r]=e.f(t)});
O.forEach((e,q)=>{const r=N+V.length+q;if(e.o>0){Am[(e.o-1)*M+r]+=1;Am[r*M+e.o-1]+=1}if(e.pw){if(!e.sat){if(e.p>0)Am[r*M+e.p-1]-=GA;if(e.n>0)Am[r*M+e.n-1]+=GA}else b[r]=e.sat>0?e.vh:e.vl}});
D.forEach(e=>{const[i,g]=dio(e.vl,e.q);g2(e.a,e.k,g);const ie=i-g*e.vl;cu(e.a,-ie);cu(e.k,ie)});
Q.forEach(e=>{const p=e.q.p,x=bjt(e.vbe,e.vbc,e.q),vbe0=p*e.vbe,vbc0=p*e.vbc,sT=(n,gbe,gbc,I0)=>{st(n,e.b,gbe+gbc);st(n,e.e,-gbe);st(n,e.c,-gbc);cu(n,-(I0-gbe*vbe0-gbc*vbc0))},ic=p*x.ic,ib=p*x.ib;sT(e.c,x.icbe,x.icbc,ic);sT(e.b,x.ibbe,x.ibbc,ib);sT(e.e,-(x.icbe+x.ibbe),-(x.icbc+x.ibbc),-(ic+ib))});
F.forEach(e=>{const m=mosEval(e.vg,e.vd,e.vs,e.q),de=m.sw?e.s:e.d,se=m.sw?e.d:e.s,vde=m.sw?e.vs:e.vd,vse=m.sw?e.vd:e.vs,k0=e.q.p*m.id-m.gm*e.vg-m.gds*vde+(m.gm+m.gds)*vse;st(de,e.g,m.gm);st(de,de,m.gds);st(de,se,-(m.gm+m.gds));cu(de,-k0);st(se,e.g,-m.gm);st(se,de,-m.gds);st(se,se,m.gm+m.gds);cu(se,k0)});
if(!solve(M,Am,b)){ok=false;break}
for(let i=1;i<=N;i++)v[i]=b[i-1];
D.forEach(e=>{const vn=vv(e.a)-vv(e.k);if(tol(vn,e.vl))ch=1;e.vl=limD(vn,e.vl,e.q)});
Q.forEach(e=>{const p=e.q.p,vbe=p*(vv(e.b)-vv(e.e)),vbc=p*(vv(e.b)-vv(e.c));if(tol(vbe,e.vbe)||tol(vbc,e.vbc))ch=1;e.vbe=limD(vbe,e.vbe,e.qj);e.vbc=limD(vbc,e.vbc,e.qj)});
F.forEach(e=>{const g=vv(e.g),d=vv(e.d),s=vv(e.s),lm=(n,o)=>o+Math.max(-2,Math.min(2,n-o));if(tol(g,e.vg)||tol(d,e.vd)||tol(s,e.vs))ch=1;e.vg=lm(g,e.vg);e.vd=lm(d,e.vd);e.vs=lm(s,e.vs)});
O.forEach(e=>{if(!e.pw)return;const x=GA*(vv(e.p)-vv(e.n));if(!e.sat){if(x>e.vh){e.sat=1;ch=1}else if(x<e.vl){e.sat=-1;ch=1}}else if(e.sat>0&&x<e.vh){e.sat=0;ch=1}else if(e.sat<0&&x>e.vl){e.sat=0;ch=1}})}
if(!ok)return;if(nl&&ch)an.bad++;
C.forEach(e=>{e.v=vv(e.a)-vv(e.b)});L.forEach(e=>{e.i+=dt/e.l*(vv(e.a)-vv(e.b))});an.t=t;
D.forEach(e=>{e.i=dio(vv(e.a)-vv(e.k),e.q)[0];e.acc+=e.i;e.n++});
Q.forEach(e=>{const p=e.q.p,x=bjt(p*(vv(e.b)-vv(e.e)),p*(vv(e.b)-vv(e.c)),e.q);e.ic=p*x.ic;e.ib=p*x.ib});
F.forEach(e=>{const m=mosEval(vv(e.g),vv(e.d),vv(e.s),e.q);e.id=(m.sw?-1:1)*e.q.p*m.id;e.reg=m.reg});
an.M.forEach(m=>{const h=an.h[m.id];h.a[h.n%NB]=m.k>=0?b[N+m.k]:vv(m.r)-vv(m.b);h.n++});an.S.forEach(s=>{const h=an.h[s.part.id],i=h.n%NB;h.a[i]=vv(s.c1)-vv(s.g);h.b[i]=vv(s.c2)-vv(s.g);h.n++})}
function solveR(a,b2){if(a==b2)return 0;const an=AN,N=an.N,V=an.V,M=N+V.length,A=new Float64Array(M*M),r=new Float64Array(M),st=(i,j,x)=>{if(i>0&&j>0)A[(i-1)*M+j-1]+=x},g2=(x,y,g)=>{st(x,x,g);st(y,y,g);st(x,y,-g);st(y,x,-g)};
for(let i=1;i<=N;i++)A[(i-1)*M+i-1]+=1e-12;an.R.forEach(e=>g2(e.a,e.b,e.g));an.L.forEach(e=>g2(e.a,e.b,1e3));V.forEach((e,k)=>{const q=N+k;if(e.p>0){A[(e.p-1)*M+q]+=1;A[q*M+e.p-1]+=1}if(e.m>0){A[(e.m-1)*M+q]-=1;A[q*M+e.m-1]-=1}});
if(a>0)r[a-1]+=1;if(b2>0)r[b2-1]-=1;if(!solve(M,A,r))return Infinity;return(a>0?r[a-1]:0)-(b2>0?r[b2-1]:0)}
function readDM(m){const an=AN,h=an.h[m.id],isA=n=>n==0||an.deg[n]>0,both=isA(m.r)&&isA(m.b),dg=pin=>V[NET(pin)]===1?5:0,vo=x=>Math.abs(x)>=1?x.toFixed(3)+' V':(x*1e3).toFixed(1)+' mV';
const n=Math.min(h.n,NB);let s=0,q=0;for(let i=0;i<n;i++)s+=h.a[i];const mean=n?s/n:0;for(let i=0;i<n;i++)q+=(h.a[i]-mean)**2;const rms=n?Math.sqrt(q/n):0;let out='OL';
if(m.mode=='DC V')out=vo(both?mean:(isA(m.r)?an.v[m.r]||0:dg(m.ri))-(isA(m.b)?an.v[m.b]||0:dg(m.bi)));
else if(m.mode=='AC V')out=vo(both?rms:0)+' ~';
else if(m.mode=='DC A')out=fmt(mean,'A');
else{const R=solveR(m.r,m.b);out=m.mode=='Ω'?(R>1e8?'OL':fmt(R,'Ω')):(R<50?'CONT '+fmt(R,'Ω'):'OPEN')}
m.part.rd=out}
function ensureAN(){const an=parts.some(p=>AP[p.t]||(IC[p.t]&&IC[p.t].a));if(!an||!on){AN=null;return}const sig=wires.map(w=>w.a+w.b).join()+juncs.map(j=>j.id+j.w).join()+parts.map(p=>p.id+p.t+JSON.stringify(p.p||{})).join()+parts.some(p=>p.t=='gnd');if(!AN||AN.sig!==sig)AN=buildAN(sig);if(AN&&AN.nognd)msgs.push('Analog parts need a GND part as the 0 V reference.')}
const ordr=(h,k)=>{const n=Math.min(h.n,NB),o=[],st=h.n>NB?h.n%NB:0;for(let i=0;i<n;i++)o.push(h[k][(st+i)%NB]);return o};
function drawScope(){const c=$('#sc'),g=c&&c.getContext&&c.getContext('2d');if(!g)return;const W=c.width,H=c.height;g.fillStyle='#06140d';g.fillRect(0,0,W,H);g.strokeStyle='#17402c';g.lineWidth=1;for(let i=1;i<10;i++){g.beginPath();g.moveTo(i*W/10,0);g.lineTo(i*W/10,H);g.stroke()}for(let j=1;j<8;j++){g.beginPath();g.moveTo(0,j*H/8);g.lineTo(W,j*H/8);g.stroke()}
g.font='11px sans-serif';const S=AN&&(AN.S.find(x=>x.part.id==sel)||AN.S[0]);if(!S){g.fillStyle='#8fb7a2';g.fillText(on?'Add an oscilloscope part and wire CH1/CH2/GND':'Switch the supply ON to run the scope',8,H/2);return}
const h=AN.h[S.part.id],a=ordr(h,'a'),b=ordr(h,'b');if(a.length<20)return;const mean=a.reduce((x,y)=>x+y,0)/a.length;let s0=0;for(let i=1;i<NB*.4&&i<a.length;i++)if(a[i-1]<mean&&a[i]>=mean){s0=i;break}const len=Math.min(Math.floor(NB*.6),a.length-s0);let vm=1e-9;for(let i=0;i<len;i++)vm=Math.max(vm,Math.abs(a[s0+i]),Math.abs(b[s0+i]));const p10=10**Math.floor(Math.log10(vm)),sc=[1,2,5,10].find(x=>x*p10>=vm)*p10;
const tr=(arr,col)=>{g.strokeStyle=col;g.lineWidth=1.6;g.beginPath();for(let i=0;i<len;i++){const x=i*W/(len-1),y=H/2-arr[s0+i]/sc*(H/2-8);i?g.lineTo(x,y):g.moveTo(x,y)}g.stroke()};tr(b,'#5ec8ff');tr(a,'#ffd23f');
let cr=0,mx=-1e9,mn=1e9;for(let i=1;i<a.length;i++){if(a[i-1]<mean&&a[i]>=mean)cr++;mx=Math.max(mx,a[i]);mn=Math.min(mn,a[i])}g.fillStyle='#ffd23f';g.fillText('CH1 '+fmt(mx-mn,'Vpp')+'  '+(cr>0?fmt(cr/(a.length*AN.dt),'Hz'):'DC'),6,12);g.fillStyle='#8fb7a2';g.fillText('±'+fmt(sc,'V')+' full scale',W-100,H-6)}
function drawFg(p){const c=$('#fgp'),g=c&&c.getContext&&c.getContext('2d');if(!g)return;const W=c.width,H=c.height;g.fillStyle='#06140d';g.fillRect(0,0,W,H);g.strokeStyle='#17402c';g.beginPath();g.moveTo(0,H/2);g.lineTo(W,H/2);g.stroke();g.strokeStyle='#7dffb0';g.lineWidth=1.6;g.beginPath();const A=Math.abs(P(p,'A')),off=P(p,'off'),vm=Math.max(A+Math.abs(off),1e-9);for(let i=0;i<=200;i++){const ph=(2*i/200)%1,y=P(p,'on')=='OFF'?0:off+P(p,'A')*wy(p,ph);const Y=H/2-y/vm*(H/2-8);i?g.lineTo(i*W/200,Y):g.moveTo(0,Y)}g.stroke();g.fillStyle='#8fb7a2';g.font='11px sans-serif';g.fillText('2 periods · ±'+fmt(vm,'V')+' · '+fmt(P(p,'f'),'Hz'),6,12)}
function devInfo(an){const vv=i=>i>0?an.v[i]:0;an.D.forEach(e=>{const x=e.n?e.acc/e.n:e.i;e.part.info=`Vd = ${fmt(vv(e.a)-vv(e.k),'V')}   Id = ${fmt(x,'A')}`+(e.part.t=='dled'?`   (${x>1e-4?'lit':'off'})`:'');if(e.part.t=='dled'){e.part.br=Math.sqrt(Math.min(1,Math.max(0,x/.015)))}e.acc=0;e.n=0});
an.Q.forEach(e=>{const p=e.q.p,vbe=p*(vv(e.b)-vv(e.e)),vbc=p*(vv(e.b)-vv(e.c)),reg=vbe<.4?'cutoff':vbc>.4?'saturation':'forward active';e.part.info=`Vbe = ${fmt(vv(e.b)-vv(e.e),'V')}   Vce = ${fmt(vv(e.c)-vv(e.e),'V')}   Ic = ${fmt(e.ic,'A')}   Ib = ${fmt(e.ib,'A')}   region: ${reg}`});
an.F.forEach(e=>{e.part.info=`Vgs = ${fmt(vv(e.g)-vv(e.s),'V')}   Vds = ${fmt(vv(e.d)-vv(e.s),'V')}   Id = ${fmt(e.id,'A')}   region: ${e.reg}`})}
function afterIns(){const p=get(sel);if(p&&p.t=='fg')drawFg(p);const r=$('#dmr');if(r&&p)r.textContent=p.rd||'----';const di=$('#devinfo');if(di&&p&&p.info)di.textContent=p.info;drawScope()}
function tickAN(){if(!AN||AN.nognd)return;if(SIM.paused&&!SIM.step)return;SIM.step=0;for(let i=0;i<150;i++)stepAN(AN);AN.M.forEach(readDM);devInfo(AN);drawScope();const r=$('#dmr'),p=get(sel),di=$('#devinfo'),an=$('#anst');if(r&&p)r.textContent=p.rd||'----';if(di&&p&&p.info)di.textContent=p.info;if(an)an.textContent=AN.bad>20?'Warning: the analog solver is not converging for this circuit (check for a missing resistor, loop of ideal sources or floating node).':'';if(AN.M.length||AN.D.some(e=>e.part.t=='dled'))render()}
