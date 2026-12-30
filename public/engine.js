import {arpaIPA,pinyinIPA,jyutpingIPA} from './engine-v2/audience.js';
/* Evo Phonetics — deterministic phonetic respelling, no network inference. */
export const LANGS={en:'Inggris',zh:'Mandarin',yue:'Kanton'};
const MANDARIN_PHRASES={
'你好':'nǐ hǎo','你好吗':'nǐ hǎo ma','你好嗎':'nǐ hǎo ma','谢谢':'xiè xie','謝謝':'xiè xie','音乐':'yīn yuè','音樂':'yīn yuè','快乐':'kuài lè','快樂':'kuài lè','银行':'yín háng','銀行':'yín háng','行业':'háng yè','行業':'háng yè','行走':'xíng zǒu','重庆':'chóng qìng','重慶':'chóng qìng','重要':'zhòng yào','重复':'chóng fù','重複':'chóng fù','重新':'chóng xīn','长大':'zhǎng dà','長大':'zhǎng dà','长城':'cháng chéng','長城':'cháng chéng','长度':'cháng dù','長度':'cháng dù','了解':'liǎo jiě','了不起':'liǎo bu qǐ','睡觉':'shuì jiào','睡覺':'shuì jiào','觉得':'jué de','覺得':'jué de','角色':'jué sè','着火':'zháo huǒ','著火':'zháo huǒ','着急':'zháo jí','得到了':'dé dào le','得到':'dé dào','不得不':'bù dé bù','得走':'děi zǒu','的确':'dí què','的確':'dí què','什么':'shén me','什麼':'shén me','怎么':'zěn me','怎麼':'zěn me','朋友':'péng you','谢谢你':'xiè xie nǐ','对不起':'duì bu qǐ','對不起':'duì bu qǐ','没关系':'méi guān xi','沒關係':'méi guān xi','不知道':'bù zhī dào','我爱你':'wǒ ài nǐ','我愛你':'wǒ ài nǐ','一切':'yī qiè','季候风':'jì hòu fēng','季候風':'jì hòu fēng','彷彿':'fǎng fú','仿佛':'fǎng fú','大家':'dà jiā','哪里':'nǎ li','哪裡':'nǎ li','在哪里':'zài nǎ li','在哪裡':'zài nǎ li','今天':'jīn tiān','明天':'míng tiān','再见':'zài jiàn','再見':'zài jiàn','朝阳':'zhāo yáng','朝陽':'zhāo yáng','藏起来':'cáng qǐ lái','藏起來':'cáng qǐ lái','西藏':'xī zàng','干净':'gān jìng','乾淨':'gān jìng','干什么':'gàn shén me','幹什麼':'gàn shén me','还在':'hái zài','還在':'hái zài','还钱':'huán qián','還錢':'huán qián','便宜':'pián yi','方便':'fāng biàn','厦门':'xià mén','廈門':'xià mén','给予':'jǐ yǔ','給予':'jǐ yǔ','认识':'rèn shi','認識':'rèn shi','喜欢':'xǐ huan','喜歡':'xǐ huan'};
const CANTONESE_PHRASES={'你好':'nei5 hou2','你好吗':'nei5 hou2 maa3','你好嗎':'nei5 hou2 maa3','多謝':'do1 ze6','多谢':'do1 ze6','唔該':'m4 goi1','唔该':'m4 goi1','我愛你':'ngo5 oi3 nei5','我爱你':'ngo5 oi3 nei5','彷彿':'fong2 fat1','仿佛':'fong2 fat1','一切':'jat1 cai3','季候風':'gwai3 hau6 fung1','季候风':'gwai3 hau6 fung1','然後':'jin4 hau6','然后':'jin4 hau6','計劃':'gai3 waak6','计划':'gai3 waak6','抵擋':'dai2 dong2','抵挡':'dai2 dong2','那次':'naa5 ci3','那樣':'naa5 joeng6','那样':'naa5 joeng6','香港':'hoeng1 gong2','音樂':'jam1 ngok6','音乐':'jam1 ngok6','快樂':'faai3 lok6','快乐':'faai3 lok6','有冇':'jau5 mou5','早晨':'zou2 san4','再見':'zoi3 gin3','再见':'zoi3 gin3','係咪':'hai6 mai6','乜嘢':'mat1 je5','點解':'dim2 gaai2','怎么':'zam2 mo1'};
const toneMark={'\u0304':1,'\u0301':2,'\u030c':3,'\u0300':4};
function pinyinParts(s){let tone=/[0-5]$/.test(s)?Number(s.slice(-1))||5:5;let base='';for(const c of s.replace(/[0-5]$/,'').toLowerCase().normalize('NFD')){if(toneMark[c])tone=toneMark[c];else if(c==='\u0308')base=base.slice(0,-1)+'ü';else if(c==='\u0302'&&base.endsWith('e'))base=base.slice(0,-1)+'ê';else base+=c}return{base,tone}}
function suffixTone(s,t,show){return show?s+String(t):s}
export function pinSound(p,show){const {base,tone}=pinyinParts(p);let a=base;
if(a==='er')return suffixTone('er',tone,show);
if(a==='m'||a==='n'||a==='ng')return suffixTone(a,tone,show);
if(a.startsWith('y')){a=a.slice(1);if(a.startsWith('u'))a='ü'+a.slice(1);else if(!a.startsWith('i'))a='i'+a}
else if(a.startsWith('w')){a=a.slice(1);if(!a.startsWith('u'))a='u'+a}
let onset=(a.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])/)||[''])[0], f=a.slice(onset.length);
if('jqx'.includes(onset)&&onset&&f.startsWith('u'))f='ü'+f.slice(1);
const starts={b:'p',p:'ph',m:'m',f:'f',d:'t',t:'th',n:'n',l:'l',g:'k',k:'kh',h:'h',j:'c',q:'ch',x:'sy',zh:'j',ch:'ch',sh:'sh',r:'r',z:'ts',c:'tsh',s:'s'};
const finals={a:'a',o:'o',e:'e',ê:'é',ai:'ai',ei:'ei',ao:'au',ou:'ou',an:'an',en:'en',ang:'ang',eng:'eng',ong:'ung',i:'i',ia:'ya',ie:'yé',iao:'yau',iu:'you',ian:'yen',in:'in',iang:'yang',ing:'ing',iong:'yung',u:'u',ua:'wa',uo:'wo',uai:'wai',ui:'wei',uan:'wan',un:'wen',uang:'wang',ueng:'weng',ü:'yu','üe':'yue','üan':'yuen','ün':'yun'};
if(f==='i'&&/^(zh|ch|sh|r|z|c|s)$/.test(onset))f='e';
let mapped=finals[f]||f;if(onset==='x'&&['ia','ie','iao','iu','ian','iang','iong','ü','üe','üan','ün'].includes(f))mapped=mapped.replace(/^y/,'');let out=(starts[onset]||'')+mapped;
if(!onset&&base.startsWith('y')&&f==='i')out='yi';
if(!onset&&base.startsWith('y')&&f==='in')out='yin';
if(!onset&&base.startsWith('y')&&f==='ing')out='ying';
if(!onset&&base.startsWith('w')&&f==='u')out='wu';
return suffixTone(out,tone,show)}
function yueSound(p,show){let m=p.match(/^([a-z]+)([1-6])$/);if(!m)return p;let b=m[1],t=m[2];if(b==='m'||b==='ng')return suffixTone(b,t,show);
let o=(b.match(/^(gw|kw|ng|[bpmfdtnlgkhzcsj])/)||[''])[0],f=b.slice(o.length);
const starts={b:'p',p:'ph',m:'m',f:'f',d:'t',t:'th',n:'n',l:'l',g:'k',k:'kh',ng:'ng',h:'h',gw:'ku',kw:'khu',z:'c',c:'ch',s:'s',j:'y'};
const finals={aa:'a',aai:'ai',aau:'au',aam:'am',aan:'an',aang:'ang',aap:'ap',aat:'at',aak:'ak',ai:'ai',au:'au',am:'em',an:'en',ang:'ang',ap:'ep',at:'at',ak:'ak',e:'é',ei:'ei',eu:'eu',em:'ém',en:'én',eng:'eng',ep:'ép',et:'ét',ek:'ék',i:'i',iu:'iu',im:'im',in:'in',ing:'ing',ip:'ip',it:'it',ik:'ik',o:'o',oi:'oi',ou:'ou',on:'on',ong:'ong',ot:'ot',ok:'ok',u:'u',ui:'ui',un:'un',ung:'ung',ut:'ut',uk:'uk',oe:'er',oeng:'eng',oek:'ek',eoi:'oi',eon:'en',eot:'et',yu:'yu',yun:'yun',yut:'yut'};
return suffixTone((starts[o]||'')+(finals[f]||f),t,show)}
const ARPA_MAP={AA:'a',AE:'a',AH:'e',AO:'o',AW:'au',AY:'ai',B:'b',CH:'c',D:'d',DH:'dh',EH:'é',ER:'er',EY:'ei',F:'f',G:'g',HH:'h',IH:'i',IY:'ii',JH:'j',K:'k',L:'l',M:'m',N:'n',NG:'ng',OW:'ou',OY:'oi',P:'p',R:'r',S:'s',SH:'sy',T:'t',TH:'th',UH:'u',UW:'uu',V:'v',W:'w',Y:'y',Z:'z',ZH:'zh'};
const VOWEL=new Set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split(' ')), clusters=new Set('PL PR BL BR TR DR KL KR GL GR FL FR THR SH R L S P T K B D G ST SP SK SL SM SN SW TW KW STR SPR SKR SPL SKW'.split(' '));
// Normalize Windows CRLF, Unix LF and legacy CR before reading dictionary rows.
export function readDict(text){const d=new Map;for(const ln of text.split(/\r\n|\n|\r/)){let row=ln.replace(/^\uFEFF/,'');let i=row.indexOf('\t');if(i>0)d.set(row.slice(0,i),row.slice(i+1))}return d}
function decodeArpa(s,index){return [...s.matchAll(/([A-Za-z])(\d?)/g)].map(m=>({p:index.arpa[index.symbol.indexOf(m[1])],s:m[2]})).filter(x=>x.p)}
function splitEnglish(phones){let v=[];phones.forEach((p,i)=>{if(VOWEL.has(p.p))v.push(i)});let cuts=[];for(let j=0;j<v.length-1;j++){let l=v[j]+1,r=v[j+1],n=r-l;if(n===0){cuts.push(r);continue}let max=Math.min(n,3),take=1;for(let k=max;k>=2;k--)if(clusters.has(phones.slice(r-k,r).map(x=>x.p).join(''))){take=k;break}cuts.push(r-take)}let groups=[],start=0;for(let cut of [...cuts,phones.length]){groups.push(phones.slice(start,cut));start=cut}return groups}
function arpaSound(phones,hyphen){return splitEnglish(phones).map(g=>g.map(x=>x.p==='AH'&&x.s!=='0'?'a':ARPA_MAP[x.p]||'').join('')).join(hyphen?'-':'')}
function guessEnglish(w){return w.toLowerCase().replace(/tion\b/g,'syen').replace(/ture\b/g,'cer').replace(/ough/g,'ou').replace(/th/g,'th').replace(/sh/g,'sy').replace(/ch/g,'c').replace(/ph/g,'f').replace(/ee|ea/g,'ii').replace(/oo/g,'uu').replace(/ai|ay/g,'ei').replace(/ow/g,'au').replace(/igh/g,'ai').replace(/qu/g,'kw').replace(/c(?=[eiy])/g,'s').replace(/c/g,'k').replace(/e$/,'')}
const EN_OVERRIDE={the:'dhe',a:'e',an:'en',of:'ev',to:'tu',you:'yu',your:'yor',are:'ar',i:'ai',says:'sez',said:'sed',one:'wan',two:'tuu',does:'daz',would:'wud',should:'syud',could:'kud',enough:'inaf',through:'thruu',though:'dhou',thought:'thot',beautiful:'byuu-ti-fel',comfortable:'kamf-ter-bel'};
export function detect(text){return /\p{Script=Han}/u.test(text)?'zh':'en'}
function convertHan(run,lang,dict,opts,stats){let chars=[...run],out=[],roman=[];let phrase=lang==='zh'?MANDARIN_PHRASES:CANTONESE_PHRASES;
for(let i=0;i<chars.length;){let p=null,n=0;for(let k=Math.min(8,chars.length-i);k>=2;k--){let v=phrase[chars.slice(i,i+k).join('')];if(v){p=v.split(' ');n=k;break}}if(!p){let ch=chars[i];let val=dict.get(ch);if(!val){stats.unknown.add(ch);p=[ch]}else p=[val];n=1}for(let j=0;j<p.length;j++){let val=p[j],ch=chars[i+Math.min(j,n-1)];roman.push(val);out.push({ch,val})}i+=n}
let plain=out.map(({ch,val},i)=>{if(/\p{Script=Han}/u.test(val))return val;if(lang==='yue')return yueSound(val,opts.tones);let res=pinSound(val,opts.tones);if(opts.tones){let a=pinyinParts(val).tone,b=out[i+1]?pinyinParts(out[i+1].val).tone:0;let t=a;if(ch==='不'&&b===4)t=2;else if(ch==='一'&&b&&b!==5)t=b===4?2:4;else if(a===3&&b===3)t=2;if(t!==a)res=res.replace(/\d$/,String(t))}return res});
return{plain:plain.join(' '),roman:roman.join(' '),ipa:out.map(({val})=>/\p{Script=Han}/u.test(val)?'['+val+']':lang==='yue'?jyutpingIPA(val):pinyinIPA(val)).join(' ')}}
export function convert(text,lang,dicts,index,opts={}){const stats={unknown:new Set(),words:0};const dictionary=dicts[lang]||new Map;let plain='',roman='',ipa='';
const tokens=text.replace(/\r\n?/g,'\n').match(/\p{Script=Han}+|[A-Za-z]+(?:['’][A-Za-z]+)*|[^\p{Script=Han}A-Za-z]+/gu)||[];
for(let t of tokens){if(/\p{Script=Han}/u.test(t)&&lang!=='en'){let r=convertHan(t,lang,dictionary,opts,stats);plain+=r.plain;roman+=r.roman;ipa+=r.ipa;stats.words+=[...t].length;continue}
if(/^[A-Za-z]/.test(t)){let w=t.toLowerCase().replace(/’/g,"'"),raw=dicts.en?.get(w);let result,phon,sound;
if(opts.custom?.[w]&&lang==='en'){result=opts.custom[w];phon='(custom)';sound=raw?arpaIPA(decodeArpa(raw,index)):'['+t+']'}
else if(raw){let p=decodeArpa(raw,index);result=EN_OVERRIDE[w]||arpaSound(p,opts.hyphen!==false);if(opts.hyphen===false)result=result.replace(/-/g,'');phon=p.map(x=>x.p+x.s).join(' ');sound=arpaIPA(p)}
else{result=guessEnglish(w);phon='?';sound='['+t+']';stats.unknown.add(t)}
if(/^[A-Z]/.test(t))result=result.charAt(0).toUpperCase()+result.slice(1);plain+=result;roman+=phon;ipa+=sound;stats.words++;continue}
plain+=t;roman+=t;ipa+=t}
return{plain,roman,ipa,unknown:[...stats.unknown],count:stats.words}}
