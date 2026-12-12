// Additional digital ICs (merged into the IC table by app.js) and the IC information texts.
// Pinouts follow the standard TI SN74xx / CD4xxx datasheet layouts as known to the author: check them against your own datasheet.
const SEGS=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
// BCD to 7-segment decoder. low=true: active-low outputs (7447), false: active-high (7448). Inputs 10-15 are not modelled (outputs off).
const bcd7=low=>g=>{const n=g('D')*8+g('C')*4+g('B')*2+g('A');let l='';if(!g('~BI'))l='';else if(!g('~LT'))l='abcdefg';else if(n==0&&!g('~RBI'))l='';else if(n<10)l=SEGS[n];const o={};for(const s of'abcdefg')o[s]=low?+!l.includes(s):+l.includes(s);return o};
// JK flip-flop pair, negative-edge triggered (master-slave behaviour approximated at the falling edge)
const jkc=pre=>(g,s)=>{const o={};for(const k of'12'){const f=fall(s,'c'+k,g(k+'CLK')),J=g(k+'J'),K=g(k+'K'),cl=g('~'+k+'CLR'),pr=pre?g('~'+k+'PRE'):1;let q=s['q'+k]??0;if(!pr)q=1;else if(!cl)q=0;else if(f)q=J?(K?+!q:1):(K?0:q);s['q'+k]=q;o[k+'Q']=q;o['~'+k+'Q']=(!pr&&!cl)?1:+!q}return o};
const NEWIC={
'4077':{d:'CMOS quad 2-input XNOR (levels as TTL, 5 V supply)',p:L2('A B J K C D VSS E F L M G H VDD'),vp:'VDD',vn:'VSS',g:[[1,2,3],[5,6,4],[8,9,10],[12,13,11]],f:'xnor'},
'74151':{d:'8-to-1 multiplexer',p:L2('D3 D2 D1 D0 Y W ~G GND C B A D7 D6 D5 D4 VCC'),o:['Y','W'],c:g=>{if(g('~G'))return{Y:0,W:1};const y=g('D'+(g('C')*4+g('B')*2+g('A')));return{Y:y,W:+!y}}},
'74157':{d:'Quad 2-to-1 multiplexer',p:L2('S 1A 1B 1Y 2A 2B 2Y GND 3Y 3B 3A 4Y 4B 4A ~G VCC'),o:['1Y','2Y','3Y','4Y'],c:g=>{const o={};for(const k of'1234')o[k+'Y']=g('~G')?0:g(k+(g('S')?'B':'A'));return o}},
'7447':{d:'BCD to 7-segment decoder/driver, active-low outputs (for common anode)',p:L2('B C ~LT ~BI ~RBI D A GND e d c b a g f VCC'),o:L2('a b c d e f g'),c:bcd7(true)},
'7448':{d:'BCD to 7-segment decoder/driver, active-high outputs (for common cathode)',p:L2('B C ~LT ~BI ~RBI D A GND e d c b a g f VCC'),o:L2('a b c d e f g'),c:bcd7(false)},
'7473':{d:'Dual JK flip-flop with clear, falling-edge triggered',p:L2('1CLK ~1CLR 1K VCC 2CLK ~2CLR 2J ~2Q 2Q 2K GND 1Q ~1Q 1J'),o:L2('1Q ~1Q 2Q ~2Q'),c:jkc(false)},
'7476':{d:'Dual JK flip-flop with preset and clear, falling-edge triggered',p:L2('1CLK ~1PRE ~1CLR 1J VCC 2CLK ~2PRE ~2CLR 2J 2K 2Q ~2Q GND 1K 1Q ~1Q'),o:L2('1Q ~1Q 2Q ~2Q'),c:jkc(true)},
'74112':{d:'Dual JK flip-flop with preset and clear, falling-edge triggered',p:L2('1CLK 1K 1J ~1PRE 1Q ~1Q ~2Q GND 2Q ~2PRE 2J 2K 2CLK ~2CLR ~1CLR VCC'),o:L2('1Q ~1Q 2Q ~2Q'),c:jkc(true)},
'7493':{d:'4-bit binary ripple counter',p:L2('CKB R01 R02 NC VCC NC NC QC QB GND QD QA NC CKA'),o:L2('QA QB QC QD'),c:(g,s)=>{s.a??=0;s.b??=0;let fa=fall(s,'ka',g('CKA')),fb=fall(s,'kb',g('CKB'));if(s.h){fa=fb=0;s.h=0}const k=s.a*8+s.b;if(g('R01')&&g('R02')){s.a=0;s.b=0;if(k)s.h=1}else{if(fa)s.a^=1;if(fb)s.b=(s.b+1)&7}return{QA:s.a,QB:s.b&1,QC:s.b>>1&1,QD:s.b>>2&1}}},
'4017':{d:'CMOS decade counter with 10 decoded outputs (5 V supply)',p:L2('Q5 Q1 Q0 Q2 Q6 Q7 Q3 VSS Q8 Q4 Q9 CO CKINH CLK RST VDD'),vp:'VDD',vn:'VSS',o:L2('Q0 Q1 Q2 Q3 Q4 Q5 Q6 Q7 Q8 Q9 CO'),c:(g,s)=>{s.n??=0;const r=rise(s,'k',g('CLK'));if(g('RST'))s.n=0;else if(r&&!g('CKINH'))s.n=(s.n+1)%10;const o={CO:+(s.n<5)};for(let i=0;i<10;i++)o['Q'+i]=+(s.n==i);return o}}};
Object.assign(NAMES,{ssc:'7-segment display, common cathode',ssa:'7-segment display, common anode',la:'Logic analyzer (8 ch)'});
// ---- IC information (function table, power pins, datasheet name) ----
const bin=(n,w)=>n.toString(2).padStart(w,'0');
function gateRows(d){const n=d.g[0].length-1,rows=[];for(let i=0;i<1<<n;i++){const a=[...bin(i,n)].map(Number);rows.push(a.join(' ')+'  |  '+OP[d.f](a))}return rows.join('\n')}
const ICTXT={
'74153':'Dual 4:1 multiplexer. B A select the data input; ~G = 1 forces Y = 0.\n B A | Y\n 0 0 | C0\n 0 1 | C1\n 1 0 | C2\n 1 1 | C3',
'74151':'8:1 multiplexer. C B A select D0-D7; ~G = 1 forces Y = 0, W = 1 (W is NOT Y).\n C B A | Y\n 0 0 0 | D0\n 0 0 1 | D1\n  ...  | ...\n 1 1 1 | D7',
'74157':'Quad 2:1 multiplexer. S = 0 passes the A inputs, S = 1 the B inputs; ~G = 1 forces all Y = 0.',
'74138':'3-to-8 decoder. Enabled when G1 = 1 and ~G2A = ~G2B = 0. The addressed output goes LOW, all others HIGH.\n C B A | low output\n 0 0 0 | Y0\n 0 0 1 | Y1\n  ...  | ...\n 1 1 1 | Y7',
'7447':'BCD to 7-segment, outputs active LOW (common-anode display). ~LT = 0 lights all segments, ~BI = 0 blanks, ~RBI = 0 blanks a zero.\nSegments lit: 0 abcdef  1 bc  2 abdeg  3 abcdg  4 bcfg\n 5 acdfg  6 acdefg  7 abc  8 all  9 abcdfg\nInputs 10-15: not modelled (blank). RBO is not modelled.',
'7448':'BCD to 7-segment, outputs active HIGH (common-cathode display). Same segment table and limits as the 7447.',
'7474':'Dual D flip-flop, rising-edge triggered.\n ~PRE ~CLR CLK D | Q\n  0    1    x  x | 1\n  1    0    x  x | 0\n  1    1    ^  0 | 0\n  1    1    ^  1 | 1',
'7473':'Dual JK flip-flop, falling-edge triggered, ~CLR resets.\n J K | Q after falling clock\n 0 0 | hold\n 0 1 | 0\n 1 0 | 1\n 1 1 | toggle',
'7476':'Dual JK flip-flop with ~PRE and ~CLR (active low, asynchronous), falling-edge triggered. J K behaviour as the 7473.',
'74112':'Dual JK flip-flop with ~PRE and ~CLR, falling-edge triggered. J K behaviour as the 7473.',
'7490':'Decade counter: CKA divides by 2 (QA), CKB divides by 5 (QD QC QB). Counts on the falling edge. Join QA to CKB for BCD.\n R01.R02 = 1 clears to 0000; R91.R92 = 1 sets to 1001.\n n  QD QC QB QA\n 0   0  0  0  0\n 1   0  0  0  1\n ... \n 9   1  0  0  1',
'7493':'4-bit binary counter: CKA toggles QA, CKB runs QD QC QB as a 3-bit counter. Join QA to CKB for 0 to 15. R01.R02 = 1 clears.',
'74191':'Synchronous 4-bit up/down counter. Counts on the rising clock edge when ~EN = 0; ~D/U = 0 counts up, 1 counts down; ~LOAD = 0 loads A B C D. MAX/MIN is high at 15 (up) or 0 (down).',
'4017':'CMOS decade counter: exactly one of Q0-Q9 is HIGH. Counts on the rising CLK edge when CKINH = 0, RST = 1 returns to Q0. CO is HIGH for counts 0-4.',
'4077':'CMOS quad XNOR (Y = NOT(A xor B)). Assumes a 5 V supply so logic levels match the TTL parts.'};
const DSNAME={'7400':'SN7400','7402':'SN7402','7404':'SN7404','7408':'SN7408','7410':'SN7410','7411':'SN7411','7420':'SN7420','7421':'SN7421','7432':'SN7432','7486':'SN7486','74153':'SN74153','74151':'SN74151','74157':'SN74157','74138':'SN74138','7447':'SN7447A','7448':'SN7448','7474':'SN7474','7473':'SN7473','7476':'SN7476','74112':'SN74112','7490':'SN7490A','7493':'SN7493A','74191':'SN74191','4017':'CD4017B','4077':'CD4077B','741':'uA741','LM358':'LM358','LM324':'LM324'};
function icInfo(t){const d=IC[t];if(!d)return'';let s=ICTXT[t]||'';if(!s&&d.g)s=d.d+'.\n'+(d.g[0].length-1==1?'A | Y':'inputs | Y')+'\n'+gateRows(d);const pw=(d.vp||'VCC')+' / '+(d.vn||'GND'),outs=d.g?d.g.map(a=>d.p[a[a.length-1]-1]):d.o||(d.oa?d.oa.map(x=>x[2]):[]);return s+'\n\nPackage: DIP, pin 1 at the notch (top-left). Power: '+pw+'. Outputs: '+outs.join(', ')+'. Datasheet: '+(DSNAME[t]||t)+' (manufacturer datasheet).'}
