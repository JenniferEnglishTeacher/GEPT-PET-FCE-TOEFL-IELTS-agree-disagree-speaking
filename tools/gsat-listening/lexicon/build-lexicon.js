// Builds gsat-listening/lexicon.js: the word-lookup data for every word used in the 學測英聽 pages.
// usage: node tools/gsat-listening/lexicon/build-lexicon.js   (run after adding a test page)
// Sources: the word lists of the Vocabulary Board site (downloaded with curl), plus
//   supplement.txt  word|pos|中譯|English   useful words outside those lists
//   override.txt    word|pos|中譯|English   words whose list entry has only one of several common meanings
// Prints UN = words in the pages that have no entry; add the useful ones to supplement.txt.
const fs=require('fs'),path=require('path'),cp=require('child_process');
const G=path.join(__dirname,'../../../gsat-listening/');
const SITE='https://jenniferenglishteacher.github.io/GSATlevel456vocabulary/';
const load=f=>{const window={};eval(cp.execFileSync('curl',['-sSf',SITE+f],{encoding:'utf8',maxBuffer:1e8}));return window};
const gl=load('gsat-listening/lexicon.js').GSAT_LEX,cap=load('cap-listening/lexicon.js').GSAT_LEX;
const base={};for(const z of ['h','j'])for(const u of load(`${z}-dashboard-data.js`)[z.toUpperCase()+'_DASHBOARD_UNITS'])for(const c of u.cards){const k=c.w.toLowerCase();if(!base[k]||z=='j'&&base[k][0]!='j')base[k]=[z,u.unit,c.p,c.c,c.d,z,1].concat(/[A-Z]/.test(c.w)?c.w:[])}
const cnt={};for(const p of fs.readdirSync(G).filter(x=>/\d\.html$/.test(x))){const h=fs.readFileSync(G+p,'utf8');const D=JSON.parse(h.match(/var DATA=(.*);\n/)[1]);
JSON.stringify(D,(k,v)=>k=='img'||k=='id'||k=='script'?undefined:v).replace(/\\n/g,' ').match(/[A-Za-z][A-Za-z'’-]*[A-Za-z]/g).forEach(t=>cnt[t]=(cnt[t]||0)+1)}
const STOP=new Set(`lot oneself such thought title may person people boy girl man woman now good big small little same new old next last not off back well see look say tell way go come get give have keep let make own please put take think use want were tv can thing key year day time one two three four five six seven nine ten eleven twelve twenty first second third hundred thousand more many much most some any anyone anything each every everyone everything nothing someone something what when where whether which who whose why how we you he she it they myself themselves her his its my our their your do must should and but because if or than while all both will another other forty fourteen eight eighty eighteen fifty nineteen ninety nobody else the for are that like was with this from has had them would over could there been too very only then here into made got him did again never being having doing also just out down off about`.split(' '));
['thought','title','person','key'].forEach(w=>STOP.delete(w)); // real vocabulary, worth a card
const IRR={found:'find',taken:'take',taught:'teach',fell:'fall',fallen:'fall',began:'begin',children:'child',men:'man',women:'woman',held:'hold',felt:'feel',kept:'keep',spent:'spend',slept:'sleep',woke:'wake',woken:'wake',went:'go',gone:'go',became:'become',knew:'know',known:'know',grew:'grow',grown:'grow',shown:'show',built:'build',caught:'catch',lost:'lose',won:'win',told:'tell',said:'say',met:'meet',chose:'choose',chosen:'choose',broke:'break',written:'write',wrote:'write',eaten:'eat',ate:'eat',driven:'drive',drove:'drive',bought:'buy',brought:'bring',sent:'send',lent:'lend',left:'leave',forgot:'forget',forgotten:'forget',risen:'rise',rose:'rise',feet:'foot',teeth:'tooth',mice:'mouse',lives:'life',leaves:'leaf',wives:'wife',shelves:'shelf',knives:'knife',better:'good',best:'good',worse:'bad',worst:'bad',dying:'die',lying:'lie',stolen:'steal',given:'give',gave:'give',heard:'hear',meant:'mean',seen:'see',worn:'wear',wore:'wear',shook:'shake',froze:'freeze',frozen:'freeze',swam:'swim',ran:'run',upset:'upset',hit:'hit',sold:'sell',paid:'pay',sat:'sit',stood:'stand',understood:'understand',hidden:'hide',bitten:'bite',spoke:'speak',spoken:'speak',flew:'fly',drawn:'draw',drew:'draw',thrown:'throw',threw:'throw',sung:'sing',sang:'sing',rode:'ride',ridden:'ride',led:'lead',fed:'feed',dealt:'deal',videos:'video',photos:'photo'};
// off-list words that matter for following the recordings: word|pos|中譯|English
const SUP=fs.readFileSync(__dirname+'/supplement.txt','utf8').trim().split('\n').map(l=>l.split('|'));
const W={},F={},src={};
const pool={};
for(const k in base)if(!STOP.has(k)&&!/[^a-z'-]/.test(k))pool[k]=base[k];
for(const k in gl.w){const e=gl.w[k];if(e[6]||!base[k]){if(!STOP.has(k)||e[6])pool[k]=e}}
for(const s of SUP){if(s.length!=4)throw s;if(pool[s[0]]){console.log('sup dup',s[0]);continue}pool[s[0].toLowerCase()]=['',0,s[1],s[2],s[3],'x',1].concat(/[A-Z]/.test(s[0])?s[0]:[])}
for(const l of fs.readFileSync(__dirname+'/override.txt','utf8').trim().split('\n')){const o=l.split('|');if(o.length!=4)throw o;if(!pool[o[0]]){console.log('ov none',o[0]);continue}const e=pool[o[0]].slice();e[2]=o[1];e[3]=o[2];e[4]=o[3];pool[o[0]]=e}
const cands=t=>{const c=[t];if(IRR[t])return c.concat(IRR[t]);const a=(re,...r)=>{if(re.test(t))r.forEach(x=>c.push(t.replace(re,x)))};
 a(/ies$/,'y','ie');a(/(s|x|z|ch|sh|o)es$/,'$1');a(/([^s])s$/,'$1');a(/ied$/,'y');a(/([b-df-hj-np-tv-z])\1(ed|ing|er|est)$/,'$1');a(/ed$/,'e','');a(/ing$/,'e','');a(/iest$/,'y');a(/ier$/,'y');a(/est$/,'','e');if(/^(old|young|long|short|low|high|small|large|great|slow|fast|quiet|loud|strong|safe|smart|close|clos|saf|larg|warm|cold|cheap|clean|hard|easy|heavi|happi|earli)er$/.test(t))a(/er$/,'','e');
 if(/ily$/.test(t))a(/ily$/,'y');a(/ly$/,'','le');return c};
const cur=(k)=>k in pool;
const toks=[...new Set(Object.keys(cnt).map(t=>t.toLowerCase().replace(/’/g,"'")))];
const inferred=[],un=[];
for(const t of toks){if(t.length<3)continue;
 let b=null,k=t;
 if(cur(t))b=t;else if(STOP.has(t))continue;else{
  if(gl.f[t]&&cur(gl.f[t]))b=gl.f[t];else if(cap.f[t]&&cur(cap.f[t]))b=cap.f[t];
  else{const s=t.replace(/'s$|s'$/,'');if(s!==t&&/^(he|she|it|that|what|there|here|how|let|who|where|one|someone|life)$/.test(s)){if(s=='life')b=cur(s)?s:null}
   else{b=cands(s).find(x=>cur(x)&&x.length>1)||null}
   if(b)inferred.push(t+'>'+b)}}
 if(!b){un.push(t);continue}
 W[b]=pool[b];if(b!==t){F[t]=b;if(t.includes("'"))F[t.replace(/'/g,'’')]=b}
}
console.log('W',Object.keys(W).length,'F',Object.keys(F).length);console.log('INF',inferred.join(' '));console.log('\nUN',un.join(' '));
const lv={};Object.values(W).forEach(e=>lv[e[5]]=(lv[e[5]]||0)+1);console.log('\nLV',JSON.stringify(lv));
fs.writeFileSync(G+'lexicon.js',`// Word lookup data for the 學測英聽 pages (words that occur in these pages only).
// L3-6 entries come from the Vocabulary Board (GSATlevel456vocabulary), as do the 國中基礎2000 / 進階800 ones;
// level "x" = 補充: words outside those lists, with no flashcard page.
// w: base word -> [zone, unit, pos, 中譯, English, level, isHead]; f: inflected form -> base word
window.GSAT_LEX=${JSON.stringify({w:W,f:F}).replace(/\],"/g,'],\n"')};
`);
