import {kanaSyllableIPA} from './audience.js';
// Kana conversion after the offline Kuromoji tokenizer provides contextual readings.
const KANA={
'あ':'a','い':'i','う':'u','え':'e','お':'o','か':'ka','き':'ki','く':'ku','け':'ke','こ':'ko','が':'ga','ぎ':'gi','ぐ':'gu','げ':'ge','ご':'go','さ':'sa','し':'shi','す':'su','せ':'se','そ':'so','ざ':'za','じ':'ji','ず':'zu','ぜ':'ze','ぞ':'zo','た':'ta','ち':'chi','つ':'tsu','て':'te','と':'to','だ':'da','ぢ':'ji','づ':'zu','で':'de','ど':'do','な':'na','に':'ni','ぬ':'nu','ね':'ne','の':'no','は':'ha','ひ':'hi','ふ':'fu','へ':'he','ほ':'ho','ば':'ba','び':'bi','ぶ':'bu','べ':'be','ぼ':'bo','ぱ':'pa','ぴ':'pi','ぷ':'pu','ぺ':'pe','ぽ':'po','ま':'ma','み':'mi','む':'mu','め':'me','も':'mo','や':'ya','ゆ':'yu','よ':'yo','ら':'ra','り':'ri','る':'ru','れ':'re','ろ':'ro','わ':'wa','ゐ':'i','ゑ':'e','を':'o','ん':'n','ゔ':'vu',
'ぁ':'a','ぃ':'i','ぅ':'u','ぇ':'e','ぉ':'o','ゃ':'ya','ゅ':'yu','ょ':'yo','ゎ':'wa',
'てぃ':'ti','でぃ':'di','とぅ':'tu','どぅ':'du','ふぁ':'fa','ふぃ':'fi','ふぇ':'fe','ふぉ':'fo','うぃ':'wi','うぇ':'we','うぉ':'wo','しぇ':'she','じぇ':'je','ちぇ':'che','つぁ':'tsa','つぃ':'tsi','つぇ':'tse','つぉ':'tso','ゔぁ':'va','ゔぃ':'vi','ゔぇ':'ve','ゔぉ':'vo','くぁ':'kwa','ぐぁ':'gwa','いぇ':'ye','すぃ':'si','ずぃ':'zi'
};
const YOONS={'き':'ky','ぎ':'gy','し':'sh','じ':'j','ち':'ch','ぢ':'j','に':'ny','ひ':'hy','び':'by','ぴ':'py','み':'my','り':'ry'};
for(const [k,base] of Object.entries(YOONS))for(const [v,s] of Object.entries({'ゃ':'a','ゅ':'u','ょ':'o'}))KANA[k+v]=base+s;
function hiragana(k){return [...k.normalize('NFKC')].map(c=>{let n=c.codePointAt(0);return n>=0x30a1&&n<=0x30f6?String.fromCodePoint(n-0x60):c}).join('')}
export function kanaToRoman(input){let k=hiragana(input),out=[],unknown=[],double=false;
 for(let i=0;i<k.length;){let c=k[i];if(c==='っ'){double=true;i++;continue}if(c==='ー'){let last=out.at(-1)||'';let v=last.match(/[aeiou](?!.*[aeiou])/);if(v)out[out.length-1]+=v[0];i++;continue}
  let pair=k.slice(i,i+2),s=KANA[pair];if(s)i+=2;else{s=KANA[c];i++}
  if(!s){if(/\p{Script=Han}/u.test(c))unknown.push(c);out.push(c);double=false;continue}
  if(double){s=(s.startsWith('ch')?'t':s[0])+s;double=false}out.push(s)
 }
 return{syllables:out,roman:out.join(''),unknown}
}
export function convertJapanese(text,tokenizer,opts={}){
 let plain='',roman='',ipa='',unknown=[],count=0,lines=text.split('\n');
 for(let i=0;i<lines.length;i++){
  let p=[],r=[],sounds=[];
  for(const t of tokenizer.tokenize(lines[i])){
   const original=t.surface_form||'',read=t.pronunciation||t.reading||original;
   if(!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(original)){p.push({v:original,reading:false});r.push({v:original,reading:false});sounds.push({v:original,reading:false});continue}
   let k=kanaToRoman(read);if(k.unknown.length){unknown.push(original);p.push({v:'['+original+']',reading:true});r.push({v:'['+original+']',reading:true});sounds.push({v:'['+original+']',reading:true});continue}
   // Pronunciation field handles は / へ / を particles and the long vowels correctly.
   let a=k.syllables.map(s=>s.replace(/^sh/,'sy').replace(/^ch/,'c').replace(/^j/,'j').replace(/^fu/,'fu'));
   p.push({v:a.join(opts.hyphen===false?'':'-'),reading:true});r.push({v:k.roman,reading:true});sounds.push({v:k.syllables.map(kanaSyllableIPA).join('.'),reading:true});count+=a.length;
  }
  const join=a=>a.map((x,j)=>(j&&x.reading&&a[j-1].reading?' ':'')+x.v).join('');
  plain+=join(p);roman+=join(r);ipa+=join(sounds);if(i<lines.length-1){plain+='\n';roman+='\n';ipa+='\n'}
 }
 return{plain,roman,ipa,count,unknown:[...new Set(unknown)],warnings:unknown.length?['Nama atau kanji tanpa bacaan kamus ditandai.']:[]};
}
