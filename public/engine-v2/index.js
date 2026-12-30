import {LANGUAGES,LANGS,LANGUAGE_BY_ID,normalizeLanguage,detectLanguage,detectLanguages,segmentLanguages,getSpeechSegments} from './languages.js';
import {splitSongSections,stripSongSections} from './sections.js';
import {convertPinyin,looksLikePinyin} from './pinyin.js';
import {ipaToIndonesian} from './ipa.js';
import {AUDIENCES,normalizeAudience,renderAudience,churchIPA} from './audience.js';
export {AUDIENCES};
import {convertThai,parseThaiDictionary} from './thai.js';
import {convertKorean} from './korean.js';
import {convertJapanese} from './japanese.js';
import {prepareArabic} from './arabic.js';
import {convertChurchLatin} from './latin.js';
import {convert as convertLegacy,readDict} from '../engine.js';
export {LANGUAGES,LANGS,detectLanguage,normalizeLanguage,ipaToIndonesian,stripSongSections,splitSongSections,detectLanguages,segmentLanguages,getSpeechSegments};
export const ENGINE_VERSION='2.3.1';
const base=new URL('./',import.meta.url), url=(p)=>new URL(p,base).href;
const CORE=['index.js','languages.js','sections.js','pinyin.js','auto-segments.js','audience.js','ipa.js','thai.js','korean.js','japanese.js','arabic.js','latin.js','../engine.js'];
const JA_DICT=['base','cc','check','tid_map','tid_pos','tid','unk_char','unk_compat','unk_invoke','unk_map','unk_pos','unk'].map(x=>'vendor/ja/dict/'+x+'.dat.gz');
const IPA_ASSETS=['vendor/ephone/ephone.js','vendor/ephone/lang/all.js','vendor/licenses/ephone-COPYING.txt','vendor/licenses/source-links.txt'];
const JA_ASSETS=['vendor/ja/kuromoji.js',...JA_DICT,'vendor/licenses/kuromoji-LICENSE.txt','vendor/licenses/kuromoji-NOTICE.md'];
const TH_ASSETS=['data/thai.tsv','data/THAI-NOTICE.txt'];
const KO_ASSETS=['vendor/ko.mjs','vendor/licenses/korean-pronunciation-Apache-2.0.txt','vendor/licenses/source-links.txt'];
const LEGACY_ASSETS=['../data/index.json',...Array.from({length:13},(_,i)=>'../data/en-'+i+'.txt'),'../data/zh-0.txt','../data/zh-1.txt','../data/yue-0.txt','../data/yue-1.txt','../licenses/CMU.txt','../licenses/Pinyin.txt','../licenses/Jyutping.txt'];
const MIXED=Object.freeze({id:'multi',label:'Campuran',backend:'multi',tone:true,note:'Otomatis per bagian lirik. Bahasa yang memakai alfabet Latin serupa dapat tetap ambigu; pilih bahasa secara manual jika perlu.',sample:'안녕하세요, hello my friend!'});
export function getLanguage(id){return id==='multi'?MIXED:LANGUAGE_BY_ID.get(normalizeLanguage(id))||null}
export function getOfflineAssets(ids=LANGUAGES.map(x=>x.id)){
 let a=new Set(CORE);
 for(const id of ids){let l=getLanguage(id);if(!l)throw new Error('Bahasa tidak didukung: '+id);let files=l.backend==='legacy'?LEGACY_ASSETS:['ipa','arabic'].includes(l.backend)?IPA_ASSETS:l.backend==='japanese'?JA_ASSETS:l.backend==='thai'?TH_ASSETS:l.backend==='korean'?KO_ASSETS:[];for(let x of files)a.add(x)}
 return[...a].map(url);
}
async function fetchText(href){let r=await fetch(href);if(!r.ok)throw new Error('Aset engine gagal dimuat: '+href+' ('+r.status+')');return r.text()}
function memo(fn){let p;return()=>p||(p=Promise.resolve().then(fn).catch(e=>{p=null;throw e}))}
function preserveNewlines(text,worker){let results=text.split('\n').map(worker);return{plain:results.map(r=>r.plain).join('\n'),roman:results.map(r=>r.roman).join('\n'),ipa:results.map(r=>r.ipa??r.roman).join('\n'),unknown:[...new Set(results.flatMap(r=>r.unknown||[]))],warnings:[...new Set(results.flatMap(r=>r.warnings||[]))],count:results.reduce((a,r)=>a+(r.count||0),0)}}
function wordCount(text){return(text.match(/[\p{L}\p{M}]+|[\p{N}]+/gu)||[]).length}
export function createEngine({loadText=fetchText,createJapaneseTokenizer=null}={}){
 const legacy=memo(async()=>{let index=JSON.parse(await loadText(url('../data/index.json'))),dicts={};await Promise.all(Object.entries(index.files).map(async([l,files])=>{dicts[l]=readDict((await Promise.all(files.map(f=>loadText(url('../'+f))))).join(''));if(dicts[l].size!==index.counts[l])throw new Error('Kamus tidak lengkap: '+l)}));return{index,dicts}});
 const ephone=memo(async()=>{const lib=await import('./vendor/ephone/ephone.js');return lib.default(lib.all)});
 const korean=memo(async()=>{const lib=await import('./vendor/ko.mjs');const G2p=lib.G2p||lib.default?.G2p;if(!G2p)throw new Error('G2P Korea gagal dimuat');return new G2p});
 const thai=memo(async()=>parseThaiDictionary(await loadText(url('data/thai.tsv'))));
 const japanese=memo(async()=>{
  if(createJapaneseTokenizer)return createJapaneseTokenizer();
  await import('./vendor/ja/kuromoji.js');
  const kuromoji=globalThis.kuromoji;
  if(!kuromoji)throw new Error('Kuromoji browser module gagal dimuat');
  const path=new URL('vendor/ja/dict/',base).pathname;
  return new Promise((resolve,reject)=>kuromoji.builder({dicPath:path}).build((error,t)=>error?reject(new Error('Kamus Jepang gagal dimuat: '+error)):resolve(t)));
 });
 async function prepareLanguage(id){let l=getLanguage(id);if(!l)throw new Error('Bahasa tidak didukung: '+id);switch(l.backend){
  case'legacy':await legacy();break;case'ipa':case'arabic':{let e=await ephone();if(!e.getVoices().some(v=>v.name===l.voice))throw new Error('Suara fonetik tidak tersedia: '+l.voice);break}
  case'korean':await korean();break;case'thai':await thai();break;case'japanese':await japanese();break;
 }return l}
 // cache is opt-in: UI can download a chosen set and show verified offline readiness.
 async function prepareOffline(ids=LANGUAGES.map(x=>x.id),{onProgress,cacheName='evophonetic-engine-v2-assets'}={}){
  if(!globalThis.caches)throw new Error('Cache Storage tidak tersedia; gunakan HTTPS/localhost.');
  const files=getOfflineAssets(ids),cache=await caches.open(cacheName);let done=0;
  for(let file of files){let hit=await cache.match(file);if(!hit){let r=await fetch(file,{cache:'reload'});if(!r.ok)throw new Error('Gagal download aset '+file);await cache.put(file,r)}onProgress?.({done:++done,total:files.length,url:file})}
  return{ready:true,files:files.length,cacheName};
 }
 async function isOfflineReady(ids,{cacheName='evophonetic-engine-v2-assets'}={}){if(!globalThis.caches)return false;const cache=await caches.open(cacheName);return(await Promise.all(getOfflineAssets(ids).map(x=>cache.match(x)))).every(Boolean)}
 // Metadata never enters a phonetic backend. Only lyric spans are converted.
 async function convertBody(text,lang,l,o,romanOnly){
  text=text.normalize('NFC');
  if(!text.trim())return{plain:text,roman:text,ipa:text,unknown:[],warnings:[],count:0};
  let result;
  if(lang==='zh'&&romanOnly)result=convertPinyin(text,o);
  else if(l.backend==='legacy'){
   let{dicts,index}=await legacy();
   if(lang==='zh')result=preserveNewlines(text,line=>looksLikePinyin(line)&&!/\p{Script=Han}/u.test(line)?convertPinyin(line,o):convertLegacy(line,lang,dicts,index,o));
   else result=convertLegacy(text,lang,dicts,index,o);
  }
  else if(l.backend==='thai')result=convertThai(text,await thai(),o);
  else if(l.backend==='korean')result=convertKorean(text,await korean(),o);
  else if(l.backend==='japanese')result=convertJapanese(text,await japanese(),o);
  else if(l.backend==='church-latin')result=convertChurchLatin(text,o);
  else {
   const engine=await ephone();engine.setVoice(l.voice);
   // The engine is single-threaded and there are no awaits during setVoice + processing.
   result=preserveNewlines(text,line=>{
    if(!line.trim())return{plain:line,roman:line,ipa:line,count:0,unknown:[],warnings:[]};
    if(!/[\p{L}\p{N}]/u.test(line))return{plain:line,roman:line,ipa:line,count:0,unknown:[],warnings:[]};
    const arabic=l.backend==='arabic'?prepareArabic(line):null;
    let ipa=engine.textToIpa(arabic?.normalized||line);
    if(lang==='id'){
     ipa=ipa.replace(/ç/g,'ʃ');
     // eSpeak sometimes appends a synthetic period. Auto mode already keeps
     // the source line's punctuation outside the converted language span.
     if(!/[.!?…。！？]\s*$/u.test(line))ipa=ipa.replace(/[.!?]+(?=\s*$)/u,'');
    }
    if(!ipa.trim())return{plain:'['+line+']',roman:'',ipa:'['+line+']',unknown:[line],warnings:['Engine tidak menghasilkan pengucapan untuk baris ini.'],count:wordCount(line)};
    const mapped=ipaToIndonesian(ipa,{...o,lang});
    const unknown=[...mapped.unknown,...(arabic?.unknown||[])];
    const warnings=[];
    if(mapped.unknown.length)warnings.push('Sebagian simbol IPA tidak mempunyai pemetaan Indonesia.');
    if(arabic?.unknown.length)warnings.push('Bacaan kata Arab tanpa harakat berikut hanya perkiraan: '+arabic.unknown.join(', '));
    if(['fa','he','ur'].includes(lang))warnings.push('Vokal pendek mungkin tidak ditulis; bacaan perlu diperiksa sesuai konteks.');
    const padStart=line.match(/^\s*/)?.[0]||'',padEnd=line.match(/\s*$/)?.[0]||'';
    return{plain:padStart+mapped.plain.trim()+padEnd,roman:padStart+ipa.trim()+padEnd,ipa:padStart+ipa.trim()+padEnd,unknown,warnings,count:wordCount(line)};
   });
  }
  // Native Indonesian spelling is already readable to Indonesian speakers.
  if(lang==='id'&&o.audience==='id')return {...result,plain:text};
  if(o.audience!=='id'){
   // Mandarin readers can already read Hanzi and standard Hanyu Pinyin.
   // Do not guess semantic characters from Pinyin-only input.
   if(lang==='zh'&&o.audience==='zh')return {...result,plain:text};
   const nativePhones=result.ipa??(l.backend==='church-latin'?churchIPA(result.plain):result.roman);
   const mapped=renderAudience(nativePhones,o.audience,{...o,hyphen:true,lang});
   result={...result,plain:mapped.plain,unknown:[...new Set([...(result.unknown||[]),...mapped.unknown])],
    warnings:(result.warnings||[]).filter(x=>!x.includes('pemetaan Indonesia'))};
  }
  return result;
 }
 async function convertText(text,id='auto',opts={}){
  text=String(text??'').replace(/\r\n?/g,'\n');
  const auto=id==='auto',lyrics=stripSongSections(text);
  const parts=auto?segmentLanguages(text):splitSongSections(text).map(p=>({...p,language:p.section?null:normalizeLanguage(id)}));
  const ids=auto?[...new Set(parts.map(p=>p.language).filter(Boolean))]:[normalizeLanguage(id)];
  const lang=ids.length>1?'multi':ids[0]||'en';
  for(const code of ids)if(!LANGUAGE_BY_ID.has(code))throw new Error('Bahasa tidak didukung: '+code);
  const audience=normalizeAudience(opts.audience??'id');
  const o={audience,tones:!!opts.tones,hyphen:opts.hyphen!==false,markStress:!!opts.markStress,...opts,audience};
  if(audience!=='id'){o.tones=false;o.custom={}}
  if(opts.mode==='singing'||opts.mode==='lyrics'){o.tones=false;o.markStress=false;if(opts.hyphen===undefined)o.hyphen=false}
  const rows=[];
  // Preserve annotation and separator chunks verbatim; convert actual lyric runs separately.
  for(const part of parts){
   const code=part.language,l=code?getLanguage(code):null;
   const romanOnly=code==='zh'&&!/\p{Script=Han}/u.test(auto?part.text:lyrics);
   rows.push(part.section||!code?{plain:part.text,roman:part.text,count:0,unknown:[],warnings:[]}:await convertBody(part.text,code,l,o,romanOnly));
  }
  const plain=rows.map(x=>x.plain).join(''),roman=rows.map(x=>x.roman).join('');
  // Preserve the backend's additional fields for unannotated input (e.g. Korean phoneticHangul).
  const extra=rows.length===1?rows[0]:{};
  return{...extra,plain,roman,standard:roman,unknown:[...new Set(rows.flatMap(x=>x.unknown||[]))],warnings:[...new Set(rows.flatMap(x=>x.warnings||[]))],count:rows.reduce((n,x)=>n+(x.count||0),0),language:lang,languages:ids,audience,engine:lang==='multi'?'multi':lang==='zh'&&!/\p{Script=Han}/u.test(lyrics)?'pinyin':getLanguage(lang).backend};
 }
 return{convertText,prepareLanguage,prepareOffline,isOfflineReady,getOfflineAssets,listLanguages:()=>LANGUAGES,getLanguage,detectLanguage};
}
let singleton;
const shared=()=>singleton||(singleton=createEngine());
export const convertText=(...args)=>shared().convertText(...args);
export const prepareLanguage=(id)=>shared().prepareLanguage(id);
export const prepareOffline=(...args)=>shared().prepareOffline(...args);
export const isOfflineReady=(...args)=>shared().isOfflineReady(...args);
