// Pronunciation respelling for the reader's language, not semantic translation.
// Each backend provides its native phonetic sounds. Mandarin approximations use
// common Hanzi syllables; unsupported consonant codas receive an extra syllable.
export const AUDIENCES=Object.freeze([
 Object.freeze({id:'id',label:'Indonesia',note:'Ejaan bunyi untuk penutur Indonesia.'}),
 Object.freeze({id:'en',label:'English',note:'English-style pronunciation guide: ee as in see, oo as in food, ah as in father, sh as in ship; not a translation.'}),
 Object.freeze({id:'zh',label:'中文 / Mandarin',note:'中文谐音（不是翻译）。外语辅音、声调和音节结构与普通话不同，只能近似。'})
]);
export function normalizeAudience(value='id'){if(!AUDIENCES.some(a=>a.id===value))throw new Error('Bahasa hasil tidak didukung: '+value);return value}
const ARPA={AA:'ɑ',AE:'æ',AH:'ʌ',AO:'ɔ',AW:'aʊ',AY:'aɪ',B:'b',CH:'tʃ',D:'d',DH:'ð',EH:'ɛ',ER:'ɝ',EY:'eɪ',F:'f',G:'ɡ',HH:'h',IH:'ɪ',IY:'i',JH:'dʒ',K:'k',L:'l',M:'m',N:'n',NG:'ŋ',OW:'oʊ',OY:'ɔɪ',P:'p',R:'ɹ',S:'s',SH:'ʃ',T:'t',TH:'θ',UH:'ʊ',UW:'u',V:'v',W:'w',Y:'j',Z:'z',ZH:'ʒ'};
export function arpaIPA(phones){return phones.map(x=>x.p==='AH'&&x.s==='0'?'ə':x.p==='ER'&&x.s==='0'?'ɚ':ARPA[x.p]||'').join('')}
const PIN_INITIAL={b:'p',p:'pʰ',m:'m',f:'f',d:'t',t:'tʰ',n:'n',l:'l',g:'k',k:'kʰ',h:'x',j:'tɕ',q:'tɕʰ',x:'ɕ',zh:'tʂ',ch:'tʂʰ',sh:'ʂ',r:'ʐ',z:'ts',c:'tsʰ',s:'s'};
const PIN_FINAL={a:'a',o:'ɔ',e:'ɤ','ê':'ɛ',ai:'aɪ',ei:'eɪ',ao:'aʊ',ou:'oʊ',an:'an',en:'ən',ang:'ɑŋ',eng:'əŋ',ong:'ʊŋ',i:'i',ia:'ja',ie:'jɛ',iao:'jaʊ',iu:'joʊ',ian:'jɛn',in:'in',iang:'jɑŋ',ing:'iŋ',iong:'jʊŋ',u:'u',ua:'wa',uo:'wɔ',uai:'waɪ',ui:'weɪ',uan:'wan',un:'wən',uang:'wɑŋ',ueng:'wəŋ','ü':'y','üe':'yɛ','üan':'ɥɛn','ün':'yn'};
export function pinyinIPA(base){
 let s=String(base).toLowerCase().replace(/[0-5]$/,'').normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g,'').normalize('NFC').replace(/u:|v/g,'ü');
 if(s==='er')return 'ɚ';if(['m','n','ng'].includes(s))return s==='ng'?'ŋ':s;
 if(s.startsWith('y')){s=s.slice(1);if(s.startsWith('u'))s='ü'+s.slice(1);else if(!s.startsWith('i'))s='i'+s}
 if(s.startsWith('w')){s=s.slice(1);if(!s.startsWith('u'))s='u'+s}
 let onset=s.match(/^(zh|ch|sh|[bpmfdtnlgkhjqxrzcs])/)?.[0]||'',final=s.slice(onset.length);
 if(/^[jqx]$/.test(onset)&&final.startsWith('u'))final='ü'+final.slice(1);
 if(final==='i'&&/^(zh|ch|sh|r)$/.test(onset))return (PIN_INITIAL[onset]||'')+'ɻ̩';
 if(final==='i'&&/^[zcs]$/.test(onset))return (PIN_INITIAL[onset]||'')+'ɹ̩';
 let f=PIN_FINAL[final];if(f==null)return '['+base+']';
 if(/^[jqx]$/.test(onset)&&f.startsWith('j'))f=f.slice(1);
 // The palatal initial already contributes the glide; retain rounded vowels.
 return (PIN_INITIAL[onset]||'')+f
}
const YUE_INITIAL={b:'p',p:'pʰ',m:'m',f:'f',d:'t',t:'tʰ',n:'n',l:'l',g:'k',k:'kʰ',ng:'ŋ',h:'h',gw:'kʷ',kw:'kʰʷ',z:'ts',c:'tsʰ',s:'s',j:'j'};
const YUE_FINAL={aa:'aː',aai:'aːɪ',aau:'aːʊ',aam:'aːm',aan:'aːn',aang:'aːŋ',aap:'aːp',aat:'aːt',aak:'aːk',ai:'ɐɪ',au:'ɐʊ',am:'ɐm',an:'ɐn',ang:'ɐŋ',ap:'ɐp',at:'ɐt',ak:'ɐk',e:'ɛː',ei:'eɪ',eu:'ɛːu',em:'ɛːm',en:'ɛːn',eng:'ɛːŋ',ep:'ɛːp',et:'ɛːt',ek:'ɛːk',i:'iː',iu:'iːu',im:'im',in:'in',ing:'ɪŋ',ip:'ip',it:'it',ik:'ɪk',o:'ɔː',oi:'ɔɪ',ou:'oʊ',on:'ɔn',ong:'ɔŋ',ot:'ɔt',ok:'ɔk',u:'uː',ui:'uɪ',un:'un',ung:'ʊŋ',ut:'ut',uk:'ʊk',oe:'œː',oeng:'œŋ',oek:'œk',eoi:'ɵy',eon:'ɵn',eot:'ɵt',yu:'yː',yun:'yn',yut:'yt'};
export function jyutpingIPA(word){const s=word.toLowerCase().replace(/[1-6]$/,'');if(s==='m'||s==='ng')return s==='ng'?'ŋ':'m';const o=s.match(/^(gw|kw|ng|[bpmfdtnlgkhzcsj])/)?.[0]||'',f=YUE_FINAL[s.slice(o.length)];return f==null?'['+word+']':(YUE_INITIAL[o]||'')+f}
const ROMJI={sh:'ɕ',ch:'tɕ',ts:'ts',j:'dʑ',r:'ɾ',f:'ɸ',y:'j',a:'a',i:'i',u:'ɯ',e:'e',o:'o',g:'ɡ',b:'b',d:'d',z:'z',v:'v',k:'k',s:'s',t:'t',n:'n',h:'h',m:'m',p:'p',w:'w'};
const ROMJI_KEYS=Object.keys(ROMJI).sort((a,b)=>b.length-a.length);
export function kanaSyllableIPA(s){let out='';for(let i=0;i<s.length;){const k=ROMJI_KEYS.find(k=>s.startsWith(k,i));if(!k){out+=s[i++];continue}out+=ROMJI[k];i+=k.length}return out}
// Ecclesiastical Latin's established local sound rules are close to Italian.
export function churchIPA(text){return text.toLowerCase().replace(/sy|ny|ts|kw|kh|é|c|j|r|y|g|a|e|i|o|u/g,s=>({sy:'ʃ',ny:'ɲ',ts:'ts',kw:'kw',kh:'k',é:'ɛ',c:'tʃ',j:'dʒ',r:'r',y:'j',g:'ɡ',a:'a',e:'e',i:'i',o:'o',u:'u'})[s])}
const EN_V={a:'ah',ɑ:'ah',ɒ:'ah',ɐ:'uh',æ:'a',ɶ:'eh',ʌ:'uh',ɜ:'ur',ɚ:'er',ɝ:'ur',ə:'uh',ɘ:'uh',ɞ:'uh',ɤ:'uh',ɯ:'oo',ɨ:'ih',ʉ:'oo',ɵ:'uh',ɪ:'ih',i:'ee',ɩ:'ee',e:'ay',ɛ:'eh',œ:'ur',ø:'ur',y:'ew',ʏ:'ew',u:'oo',ʊ:'oo',o:'oh',ɔ:'aw',ɷ:'oo',
 'aɪ':'eye','ɑɪ':'eye','aʊ':'ow','ɑʊ':'ow','əʊ':'oh','oʊ':'oh','ɔɪ':'oy','eɪ':'ay','ɛɪ':'ay','ɪə':'eer','eə':'air','ɛə':'air','ʊə':'oor','ɑə':'ah-uh','aə':'ah-uh','aj':'eye','aw':'ow','ej':'ay','oj':'oy','uj':'oo-ee','ew':'ay-oo','ow':'oh','iw':'ee-oo','ɐj':'eye','ɐw':'ow','œy':'ur-ee','ɛy':'eh-ee','œɪ':'ur-ee','ʊy':'oo-ee',
 'ɑ̃':'ahn','ã':'ahn','ɔ̃':'awn','õ':'ohn','ɛ̃':'ehn','œ̃':'urn','ẽ':'ayn','ɐ̃':'uhn','ɨ̃':'ihn','ĩ':'een','ũ':'oon','ʊ̃':'oon','ə̃':'uhn','ɻ̩':'rr','ɹ̩':'rr'};
const EN_C={p:'p',b:'b',t:'t',d:'d',k:'k',ɡ:'g',g:'g',q:'k',ɢ:'g',ʔ:"'",m:'m',ɱ:'m',n:'n',ɳ:'n',ɲ:'ny',ŋ:'ng',ɴ:'ng',f:'f',v:'v',θ:'th',ð:'th',s:'s',z:'z',ʃ:'sh',ʒ:'zh',ʂ:'sh',ʐ:'zh',ɕ:'sh',ʑ:'zh',ç:'hy',ʝ:'y',x:'kh',χ:'kh',ɣ:'gh',ʁ:'r',ħ:'h',ʕ:"'",h:'h',ɦ:'h',ɸ:'f',β:'b',ɹ:'r',ɻ:'r',ɾ:'r',ɽ:'r',r:'r',ʀ:'r',ɺ:'l',l:'l',ɫ:'l',ɭ:'l',ʎ:'ly',ʟ:'l',ɬ:'hl',ɮ:'l',j:'y',w:'w',ɥ:'y',ʋ:'v',ɰ:'w',ʍ:'hw',ʙ:'b',ʈ:'t',ɖ:'d',ɟ:'j',c:'k',ɓ:'b',ɗ:'d',ʄ:'j',ɠ:'g',ʛ:'g',ɧ:'sh',ʜ:'h',ʢ:"'",ʡ:"'",ʘ:'p',ǀ:'t',ǁ:'l',ǂ:'ch',ǃ:'t',
 'tʃ':'ch','dʒ':'j','tɕ':'ch','dʑ':'j','ts':'ts','dz':'dz','tʂ':'j','dʐ':'j','pf':'pf','pʰ':'p','tʰ':'t','kʰ':'k','tɕʰ':'ch','tʂʰ':'ch','tsʰ':'ts','tʃʰ':'ch','cʰ':'k','bʱ':'b','dʱ':'d','ɡʱ':'g','gʱ':'g','ɖʱ':'d','ɟʱ':'j','ʰ':'','ʷ':'w','ʲ':'y','ˠ':'','ˤ':'','˞':'r'};
const VKEYS=Object.keys(EN_V).sort((a,b)=>b.length-a.length);
const CKEYS=Object.keys(EN_C).sort((a,b)=>b.length-a.length);
const PHONE_KEYS=[...VKEYS,...CKEYS].sort((a,b)=>b.length-a.length);
const VOWEL=new Set(VKEYS);
const TONE=/[˥˦˧˨˩]/u,MARK=/\p{M}/u;
const LETTER=/[\p{Script=Latin}\p{M}ˈˌːˑʰʷʲˠˤ˞˥˦˧˨˩‿]/u;
function tokenizeWord(word){
 const s=word.normalize('NFD').replace(/[͜͡\u200c\u200d\ufeff]/g,'').replace(/\(\w{2,3}\)/g,'');
 const phones=[];let stress=false,boundary=false,unknown=[];
 for(let i=0;i<s.length;){let c=s[i];if(c==='ˈ'||c==='ˌ'){stress=c==='ˈ';i++;continue}
  if(c==='.'){boundary=true;i++;continue}
  if(TONE.test(c)||c==='ː'||c==='ˑ'||MARK.test(c)||/[#_‿]/u.test(c)){i++;continue}
  const p=PHONE_KEYS.find(k=>s.startsWith(k,i));if(p){phones.push({p,v:VOWEL.has(p),stress,boundary});stress=false;boundary=false;i+=p.length;continue}
  unknown.push(c);phones.push({p:c,v:false,unknown:true,boundary});boundary=false;i++;
 }return{phones,unknown}
}
// Explicit phonetic syllables win. Otherwise assign a single consonant to the
// next onset and keep the preceding consonants as coda; preserve glide pairs.
function syllabify(phones){
 let groups=[],start=0,v=-1;
 for(let i=0;i<phones.length;i++){
  if(phones[i].boundary&&i>start){groups.push(phones.slice(start,i));start=i;v=-1}
  if(!phones[i].v)continue;
  if(v>=start){let cut=i,inter=phones.slice(v+1,i);if(inter.length){cut=i-1;if(inter.length>=2&&['j','w','ɥ','l','ɹ','r','ɾ'].includes(inter.at(-1).p)&&/^[pbtdkɡgfmnsʃɕ]$/.test(inter.at(-2).p))cut=i-2}if(cut>start){groups.push(phones.slice(start,cut));start=cut}}
  v=i;
 }if(start<phones.length)groups.push(phones.slice(start));return groups
}
function enGroup(group){const finalEye=group.findIndex((x,i)=>i>0&&i<group.length-1&&['aɪ','ɑɪ','aj','ɐj'].includes(x.p));return group.map(({p,v,unknown},i)=>{
 if(unknown)return p;
 if(p==='aɪ'||p==='ɑɪ'||p==='aj'||p==='ɐj')return i===0?'eye':'y';
 return v?EN_V[p]:EN_C[p]??p
 }).join('')+(finalEye>=0?'e':'')}
function englishWord(phones,{hyphen=true,lang=''}={}){return syllabify(phones).map(group=>enGroup(group.map(x=>lang==='zh'&&x.p==='x'?{...x,p:'h'}:lang==='zh'&&x.p==='tɕ'?{...x,p:'dʒ'}:x))).join(hyphen?'-':'')}
// A compact Mandarin syllable inventory. Characters are selected for common
// pronunciations, not for their meaning. Nearest legal Mandarin onset/final
// is used before adding epenthetic characters for unrepresentable codas.
const HAN_ROWS={
 '':'a:阿 ai:艾 an:安 ang:昂 ao:奥 e:呃 ei:诶 en:恩 eng:嗯 er:儿 o:哦 ou:欧',
 b:'a:巴 ai:拜 an:班 ang:邦 ao:包 ei:贝 en:本 eng:崩 i:比 ia:比呀 ie:别 iao:标 ian:边 in:宾 ing:冰 o:波 u:布',
 p:'a:帕 ai:派 an:潘 ang:庞 ao:泡 ei:佩 en:喷 eng:朋 i:皮 ie:撇 iao:飘 ian:片 in:拼 ing:平 o:坡 u:普',
 m:'a:妈 ai:迈 an:曼 ang:芒 ao:猫 e:么 ei:梅 en:门 eng:蒙 i:米 ie:咩 iao:苗 ian:棉 in:民 ing:明 o:莫 ou:谋 u:姆',
 f:'a:发 an:凡 ang:方 ei:菲 en:芬 eng:风 o:佛 ou:否 u:夫',
 d:'a:达 ai:代 an:丹 ang:当 ao:道 e:德 ei:得 en:登 eng:登 i:迪 ia:迪呀 ie:迭 iao:迪奥 ian:电 ing:丁 iu:丢 o:多 ong:东 ou:都 u:杜 ua:杜阿 uan:端 ui:对 un:顿 uo:多',
 t:'a:塔 ai:泰 an:坦 ang:汤 ao:陶 e:特 eng:腾 i:提 ie:铁 iao:条 ian:天 ing:听 ong:通 ou:头 u:图 uan:团 ui:推 un:吞 uo:托',
 n:'a:纳 ai:奈 an:南 ang:囊 ao:瑙 e:呢 ei:内 en:嫩 eng:能 i:尼 ie:涅 iao:鸟 ian:年 iang:娘 in:您 ing:宁 iu:纽 ong:农 ou:诺 u:努 uan:暖 uo:诺 ü:女 üe:虐',
 l:'a:拉 ai:莱 an:兰 ang:朗 ao:劳 e:勒 ei:雷 eng:冷 i:莉 ia:俩 ie:列 iao:辽 ian:连 iang:良 in:林 ing:灵 iu:刘 ong:隆 ou:喽 u:卢 uan:栾 un:伦 uo:罗 ü:吕 üe:略',
 g:'a:嘎 ai:盖 an:甘 ang:冈 ao:高 e:格 ei:给 en:根 eng:耕 ong:工 ou:勾 u:古 ua:瓜 uai:乖 uan:关 uang:光 ui:归 un:滚 uo:郭',
 k:'a:卡 ai:开 an:坎 ang:康 ao:考 e:克 en:肯 eng:坑 ong:空 ou:寇 u:库 ua:夸 uai:快 uan:宽 uang:匡 ui:奎 un:昆 uo:阔',
 h:'a:哈 ai:嗨 an:汉 ang:航 ao:好 e:赫 ei:黑 en:亨 eng:亨 ong:洪 ou:侯 u:胡 ua:华 uai:怀 uan:欢 uang:黄 ui:辉 un:浑 uo:霍',
 j:'i:吉 ia:嘉 ie:杰 iao:焦 ian:坚 in:金 iang:江 ing:京 iong:炯 iu:九 ü:居 üe:觉 üan:娟 ün:军',
 q:'i:奇 ia:恰 ie:切 iao:乔 ian:千 in:琴 iang:强 ing:清 iong:穷 iu:秋 ü:曲 üe:雀 üan:泉 ün:群',
 x:'i:希 ia:夏 ie:谢 iao:肖 ian:先 in:辛 iang:湘 ing:星 iong:熊 iu:休 ü:需 üe:薛 üan:宣 ün:勋',
 zh:'a:扎 ai:寨 an:詹 ang:张 ao:赵 e:哲 en:珍 eng:征 i:之 ong:中 ou:周 u:朱 ua:抓 uai:拽 uan:专 uang:庄 ui:追 un:准 uo:卓',
 ch:'a:查 ai:柴 an:缠 ang:昌 ao:超 e:车 en:陈 eng:成 i:吃 ong:充 ou:抽 u:楚 ua:欻 uai:揣 uan:川 uang:窗 ui:吹 un:春 uo:绰',
 sh:'a:沙 ai:晒 an:山 ang:尚 ao:绍 e:舍 ei:谁 en:申 eng:生 i:诗 ou:收 u:舒 ua:刷 uai:帅 uan:栓 uang:双 ui:水 un:顺 uo:说',
 r:'an:然 ang:让 ao:饶 e:热 en:任 eng:仍 i:日 ong:荣 ou:柔 u:如 ua:如阿 uan:软 ui:瑞 un:润 uo:若',
 z:'a:扎 ai:在 an:赞 ang:臧 ao:早 e:泽 ei:贼 en:怎 eng:曾 i:兹 ong:宗 ou:邹 u:祖 uan:钻 ui:嘴 un:尊 uo:佐',
 c:'a:擦 ai:蔡 an:参 ang:仓 ao:曹 e:策 en:岑 eng:层 i:次 ong:聪 ou:凑 u:粗 uan:窜 ui:崔 un:村 uo:措',
 s:'a:萨 ai:赛 ei:塞 an:三 ang:桑 ao:骚 e:瑟 en:森 eng:僧 i:斯 ong:松 ou:搜 u:苏 uan:酸 ui:绥 un:孙 uo:索',
 y:'i:伊 in:音 ing:英 a:呀 an:燕 ang:扬 ao:尧 e:耶 o:哟 ou:优 ong:永 u:尤 ü:于 üe:约 üan:元 ün:云',
 w:'a:哇 ai:歪 an:万 ang:汪 ei:威 en:文 eng:翁 o:沃 u:乌'
};
const HAN=Object.fromEntries(Object.entries(HAN_ROWS).map(([o,line])=>[o,Object.fromEntries(line.split(' ').map(x=>x.split(':')))]));
const ZH_ON={p:'b','pʰ':'p',b:'b',t:'d','tʰ':'t',d:'d',k:'g','kʰ':'k',ɡ:'g',g:'g',q:'k',m:'m',n:'n',ŋ:'n',ɳ:'n',ɲ:'n',ɱ:'m',f:'f',v:'w',θ:'s',ð:'z',s:'s',z:'z',ʃ:'sh',ʒ:'r',ʂ:'sh',ʐ:'r',ɕ:'x',ʑ:'j',ç:'x',x:'h',χ:'h',ɣ:'g',ʁ:'r',ħ:'h',h:'h',ɦ:'h',ɸ:'f',β:'b',ɹ:'r',ɾ:'l',r:'r',ɻ:'r',l:'l',ɫ:'l',ɭ:'l',ʎ:'l',j:'y',w:'w',ɥ:'y',ʋ:'w',tʃ:'ch',dʒ:'zh',tɕ:'j','tɕʰ':'q','tʂ':'zh','tʂʰ':'ch',ts:'z','tsʰ':'c',dz:'z',ʈ:'d',ɖ:'d',ɟ:'j',c:'j',ʔ:''};
const ZH_V={a:'a',ɑ:'a',ɒ:'o',ɐ:'a',æ:'a',ʌ:'a',ə:'e',ɜ:'e',ɚ:'er',ɝ:'er',ɤ:'e',ɨ:'i',ɯ:'u',ɪ:'i',i:'i',e:'ei',ɛ:'e',y:'ü',ʏ:'ü',u:'u',ʊ:'u',o:'o',ɔ:'o',œ:'e',ø:'e',ɘ:'e',ɞ:'e',ʉ:'u',ɵ:'e',ɶ:'e',ɩ:'i',ɷ:'u',
 'aɪ':'ai','ɑɪ':'ai','aʊ':'ao','ɑʊ':'ao','oʊ':'ou','əʊ':'ou','ɔɪ':'ui','eɪ':'ei','ɛɪ':'ei','ɪə':'ie','eə':'e','ɛə':'e','ʊə':'uo','ɑə':'a','aə':'a','aj':'ai','aw':'ao','ej':'ei','oj':'ui','uj':'ui','ew':'ou','ow':'ou','iw':'iu','ɐj':'ai','ɐw':'ao','œy':'üe','ɛy':'ei','œɪ':'ei','ʊy':'ui',
 'ɑ̃':'ang','ã':'ang','ɔ̃':'ong','õ':'ong','ɛ̃':'en','œ̃':'en','ẽ':'en','ɐ̃':'ang','ɨ̃':'in','ĩ':'in','ũ':'un','ʊ̃':'un','ə̃':'en','ɻ̩':'i','ɹ̩':'i'};
const EXTRA={p:'普','pʰ':'普',b:'布',t:'特','tʰ':'特',d:'德',k:'克','kʰ':'克',ɡ:'格',g:'格',m:'姆',n:'恩',ŋ:'恩',f:'夫',v:'夫',θ:'斯',ð:'兹',s:'斯',z:'兹',ʃ:'什',ʒ:'日',ʂ:'什',ʐ:'日',ɕ:'希',ʑ:'日',x:'赫',χ:'赫',ɣ:'格',ʁ:'尔',ɹ:'尔',ɻ:'尔',r:'尔',ɾ:'尔',l:'勒',ɫ:'勒',j:'伊',w:'乌',tʃ:'奇',dʒ:'吉',tɕ:'奇',ts:'茨',dz:'兹',h:'哈',ʔ:'','ʰ':'','ʷ':'乌','ʲ':'伊','˞':'尔'};
function extra(p){return EXTRA[p]??HAN[ZH_ON[p]||'']?.u??(p==='ɥ'?'于':'呃')}
function hanSyllable(on,fin){
 // Mandarin's palatals only occur with i/ü; retroflexes use apical i.
 if(/^[jqx]$/.test(on)&&!/^[iü]/.test(fin))fin=({a:'ia',an:'ian',ang:'iang',ao:'iao',e:'ie',ei:'ie',en:'in',eng:'ing',o:'iong',ong:'iong',ou:'iu',u:'ü',un:'ün',uo:'üe'})[fin]||'i';
 if(on===''&&/^[iüu]/.test(fin)){if(fin==='i'||fin==='in'||fin==='ing'||fin.startsWith('ü'))on='y';else if(fin.startsWith('i')){on='y';fin=({ia:'a',ie:'e',iao:'ao',ian:'an',iang:'ang',iong:'ong',iu:'ou'})[fin]||'i'}else{on='w';fin=({u:'u',ua:'a',uai:'ai',uan:'an',uang:'ang',uo:'o',ui:'ei',un:'en'})[fin]||'u'}}
 if(on==='y'&&fin==='u')return '优';
 if(on==='w'&&fin==='i')return '威';
 if(on==='y'&&fin==='e')return '耶';
 if(on==='y'&&fin==='ie')return '耶';
 if(on==='y'&&fin==='en')return '音';
 if(on==='y'&&fin==='ong')return '永';
 if(on==='w'&&fin==='o')return '沃';
 if(['g','k','h'].includes(on)&&fin.startsWith('i'))on={g:'j',k:'q',h:'x'}[on];
 if(['zh','ch','sh','r','z','c','s'].includes(on)&&fin.startsWith('i')&&fin!=='i'){on={zh:'j',ch:'q',sh:'x',r:'r',z:'j',c:'q',s:'x'}[on]}
 const row=HAN[on]||HAN[''];if(row[fin])return row[fin];
 const near={er:'e',ü:'u',üe:'ie',üan:'ian',ün:'in',ia:'a',ie:'e',iao:'ao',ian:'an',iang:'ang',iong:'ong',iu:'ou',ua:'a',uai:'ai',uan:'an',uang:'ang',uo:'o',ui:'ei',un:'en',ing:'in',eng:'en',in:'en',ong:'ang',ou:'o',ei:'e',o:'u'};
 return row[near[fin]]||row.a||row.u||(HAN[''][fin]||HAN[''][near[fin]]||'呃')
}
function mandarinGroup(g){
 const v=g.findIndex(x=>x.v);if(v<0)return g.map(x=>extra(x.p)).join('');
 let before=g.slice(0,v).map(x=>x.p),after=g.slice(v+1).map(x=>x.p),p=g[v].p,fin=ZH_V[p]||'e',on='',prefix='';
 if(before.length){const last=before.pop();on=ZH_ON[last]??'';if(before.length&&['j','w','ɥ'].includes(last)){let c=before.pop();on=ZH_ON[c]||'';if(last==='j')fin=({a:'ia',e:'ie',ei:'ie',ao:'iao',an:'ian',ang:'iang',o:'iong',ou:'iu',u:'ü'})[fin]||fin;else if(last==='w')fin=({a:'ua',ai:'uai',an:'uan',ang:'uang',o:'uo',e:'uo',ei:'ui',en:'un'})[fin]||fin;else fin=({e:'üe',an:'üan',en:'ün'})[fin]||'ü'}else if(on==='y'){fin=({i:'i',u:'u',o:'o',e:'e',a:'a'})[fin]||fin}prefix=before.map(extra).join('')}
 // Legal Mandarin codas are n and ng. Other sounds need a light extra syllable.
 if(after[0]==='n'){if(/^(a|e|i|u|ü|ia|ua)$/.test(fin)){fin+='n';after.shift()}}
 if(after[0]==='ŋ'){let nasal={a:'ang',e:'eng',i:'ing',u:'ong',o:'ong',ü:'iong',ia:'iang',ua:'uang'}[fin];if(nasal){fin=nasal;after.shift()}}
 if(after[0]==='j'||after[0]==='w'){const dip=({aj:'ai',ej:'ei',aw:'ao',ow:'ou'})[fin+after[0]];if(dip){fin=dip;after.shift()}}
 return prefix+hanSyllable(on,fin)+after.map(extra).join('')
}
function respellStream(ipa,audience,opts={}){
 let out='',unknown=new Set(),i=0;let text=String(ipa).normalize('NFC');
 // In Indonesian, an intervocalic y/w is usually the next syllable's onset
 // (e.g. /sa.ja/, /dʒi.wa/), not an English-style vowel diphthong.
 if(opts.lang==='id')text=text.replace(/([aɑæɐəɛeiouɔʊɪʌ])([ˈˌ]?)([jw])(?=[ˈˌ]?[aɑæɐəɛeiouɔʊɪʌ])/gu,'$1.$2$3');
 while(i<text.length){let c=text[i];if(c==='['){let end=text.indexOf(']',i+1);if(end>=0){out+=text.slice(i,end+1);i=end+1;continue}}
  if(c==='('){let m=text.slice(i).match(/^\([a-z]{2,3}\)/i);if(m){i+=m[0].length;continue}}
  if(!LETTER.test(c)){out+=c;i++;continue}
  let j=i+1;while(j<text.length&&(LETTER.test(text[j])||(text[j]==='.'&&LETTER.test(text[j+1]||''))))j++;
  const raw=text.slice(i,j),{phones,unknown:u}=tokenizeWord(raw);u.forEach(x=>unknown.add(x));
  if(!phones.length){i=j;continue}
  const groups=syllabify(phones);
  out+=audience==='en'?englishWord(phones,opts):groups.map(mandarinGroup).join('');
  i=j;
 }return{plain:out,unknown:[...unknown]}
}
export function renderAudience(ipa,audience,opts={}){return respellStream(ipa,audience,opts)}
