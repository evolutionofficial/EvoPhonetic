import {ipaToIndonesian} from './ipa.js';
const EXTRA={
 'สบายดี':'sa˨˩.baːj˧.diː˧','ภาษาไทย':'pʰaː˧.saː˩˩˦.tʰaj˧','จ๊ะ':'t͡ɕaʔ˦˥','จ้ะ':'t͡ɕaʔ˥˩','ค่ะ':'kʰaʔ˥˩','คะ':'kʰaʔ˦˥','นะ':'naʔ˦˥','ฉัน':'t͡ɕʰan˩˩˦','ไหม':'maj˩˩˦','สวัสดี':'sa˨˩.wat̚˨˩.diː˧',
 'สวัสดีครับ':'sa˨˩.wat̚˨˩.diː˧.kʰrap̚˦˥','สวัสดีค่ะ':'sa˨˩.wat̚˨˩.diː˧.kʰaʔ˥˩','ขอบคุณครับ':'kʰɔːp̚˨˩.kʰun˧.kʰrap̚˦˥','ขอบคุณค่ะ':'kʰɔːp̚˨˩.kʰun˧.kʰaʔ˥˩',
 'ผม':'pʰom˩˩˦','รัก':'rak̚˦˥','คุณ':'kʰun˧','ลาก่อน':'laː˧.kɔːn˨˩','ใช่':'t͡ɕʰaj˥˩','ไม่ใช่':'maj˥˩.t͡ɕʰaj˥˩',
};
export function parseThaiDictionary(tsv){
 let dict=new Map();
 for(let line of tsv.split(/\r?\n/)){const p=line.indexOf('\t');if(p>0){const key=line.slice(0,p);if(/^[ก-ฮ]$/u.test(key)&&key!=='ณ')continue;dict.set(key,line.slice(p+1))}}
 for(const [k,v] of Object.entries(EXTRA))dict.set(k,v);
 return dict;
}
// Maximize dictionary coverage, then minimize the number of segments. Unknown
// graphemes are grouped and explicitly surfaced rather than fabricating a reading.
export function segmentThai(text,dict){
 const chars=[...text],n=chars.length,max=40;
 const best=Array(n+1);best[n]={coverage:0,parts:0,next:n,known:true};
 for(let i=n-1;i>=0;i--){
  let state={coverage:best[i+1].coverage,parts:1+best[i+1].parts,next:i+1,known:false},word='';
  for(let j=i;j<Math.min(n,i+max);j++){word+=chars[j];if(!dict.has(word))continue;const c={coverage:j-i+1+best[j+1].coverage,parts:1+best[j+1].parts,next:j+1,known:true};if(c.coverage>state.coverage||(c.coverage===state.coverage&&(c.parts<state.parts||(c.parts===state.parts&&c.next>state.next))))state=c}
  best[i]=state;
 }
 let out=[];for(let i=0;i<n;){let b=best[i],word=chars.slice(i,b.next).join('');if(!b.known&&out.length&&!out.at(-1).known)out.at(-1).word+=word;else out.push({word,known:b.known});i=b.next}return out;
}
export function convertThai(text,dict,opts={}){
 let plain='',roman='',unknown=[],count=0;
 for(const token of (text.match(/\p{Script=Thai}+|[^\p{Script=Thai}]+/gu)||[])){
  if(!/\p{Script=Thai}/u.test(token)){plain+=token;roman+=token;continue}
  let p=[],r=[];for(let item of segmentThai(token,dict)){count++;if(!item.known){unknown.push(item.word);p.push('['+item.word+']');r.push('['+item.word+']');continue}let ipa=dict.get(item.word);let converted=ipaToIndonesian(ipa,{...opts,lang:'th'});p.push(converted.plain);r.push(ipa);if(converted.unknown.length)unknown.push(item.word)}
  plain+=p.join(' ');roman+=r.join(' ');
 }
 return{plain,roman,unknown:[...new Set(unknown)],count,warnings:unknown.length?['Sebagian kata Thai belum ada dalam kamus. Kata tersebut dibiarkan dalam kurung siku untuk diperiksa.']:[]};
}
