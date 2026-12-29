// Script-aware code switching, with conservative Pinyin/Latin-language hints.
// No network calls and no assumption that one song equals one language.
import {splitSongSections,stripSongSections} from './sections.js';
import {looksLikePinyin,splitPinyinWord} from './pinyin.js';

const scripts=[
 ['kana',/[\p{Script=Hiragana}\p{Script=Katakana}]/u],['han',/\p{Script=Han}/u],
 ['ko',/\p{Script=Hangul}/u],['th',/\p{Script=Thai}/u],['he',/\p{Script=Hebrew}/u],
 ['arabic',/\p{Script=Arabic}/u],['el',/\p{Script=Greek}/u],['hy',/\p{Script=Armenian}/u],
 ['ka',/\p{Script=Georgian}/u],['bn',/\p{Script=Bengali}/u],['ta',/\p{Script=Tamil}/u],
 ['te',/\p{Script=Telugu}/u],['gu',/\p{Script=Gujarati}/u],['pa',/\p{Script=Gurmukhi}/u],
 ['si',/\p{Script=Sinhala}/u],['hi',/\p{Script=Devanagari}/u],['cyr',/\p{Script=Cyrillic}/u],
 ['latin',/\p{Script=Latin}/u]
];
function family(c,japanese){const id=scripts.find(([,re])=>re.test(c))?.[0]||null;return id==='kana'||(japanese&&id==='han')?'ja':id}
const latinWords=()=>/\p{Script=Latin}(?:\p{Script=Latin}|\p{M}|[0-9]|(?<=u):)*/giu;
const hints={
 fr:'bonjour merci comment avec vous nous suis être dans alors pour cette quand très aussi toujours beaucoup amour mon mes veux veux jamais pourquoi homme femme je tu une est qui que',
 de:'ich du dich mich nicht ein eine der die das und danke guten bitte heute morgen noch immer liebe mein meine dein deine sind bist auch für über schön',
 nl:'goedemorgen hoi dankjewel zijn hebben niet een het deze mijn jouw jij jullie wij waar hoe gaat graag liefde altijd vandaag maar omdat',
 es:'hola gracias buenos buenas días tarde noche estoy estás eres quiero contigo corazón mañana nunca siempre porque cómo dónde aquí mucho tener también',
 it:'ciao grazie buongiorno buonasera amore come stai sono voglio perché quando sempre molto tutto della nella oggi domani ancora questo questa',
 pt:'olá obrigado obrigada você vocês coração não muito estou esteja saudade também porque quando sempre amanhã bom noite quero posso',
 tr:'merhaba teşekkür nasılsın nasılsınız seni seviyorum ben sen biz siz için değil güzel bugün yarın evet hayır aşk çok bir',
 vi:'xin chào cảm ơn bạn tôi mình chúng không được muốn là những ngày yêu nhạc với của người này đây',
 pl:'cześć dzień dobry dziękuję jestem jesteś miłość kocham nie tak bardzo ponieważ zawsze dzisiaj jutro',
 sv:'hej tack jag dig och inte är med för från alltid idag imorgon kärlek',
 id:'apa kabar saya kamu aku yang tidak dengan sudah bisa dan ini itu karena untuk mau suka cinta hari'
};
const sets=Object.fromEntries(Object.entries(hints).map(([id,s])=>[id,new Set(s.split(' '))]));
function latinLanguage(text){
 const tokens=(text.toLowerCase().normalize('NFC').match(/\p{Script=Latin}+/gu)||[]);
 if(!tokens.length)return'en';
 if(/[ğışİ]/u.test(text)&&tokens.some(w=>sets.tr.has(w)))return'tr';
 if(/[ăơưđ]/iu.test(text)&&tokens.some(w=>sets.vi.has(w)))return'vi';
 // Two or more independent vocabulary cues; do not classify a single cognate.
 const ranked=Object.entries(sets).filter(([id])=>!['id'].includes(id)).map(([id,set])=>({id,score:new Set(tokens.filter(w=>set.has(w))).size})).sort((a,b)=>b.score-a.score);
 const best=ranked[0];return best&&best.score>=2&&best.score>ranked[1].score&&best.score/tokens.length>=0.25?best.id:'en';
}
function append(list,segment){
 if(!segment.text)return;
 const last=list.at(-1);
 if(last&&last.section===segment.section&&last.language===segment.language)last.text+=segment.text;
 else list.push(segment);
}
function latinSegments(text,pinyinContext){
 const matches=[...text.matchAll(latinWords())];
 const valid=matches.map(m=>splitPinyinWord(m[0]));
 const anchored=valid.map(s=>!!s?.some(p=>p.marked));
 // Use Pinyin only with high-confidence tone evidence, or the surrounding
 // song already establishes Pinyin and this span contains plausible syllables.
 let strongIsland=false,marked=0,strong=0;
 for(const s of valid){
  if(!s){marked=0;strong=0;continue}
  marked+=s.filter(p=>p.marked).length;strong+=s.filter(p=>p.strong).length;
  if(marked>=2&&strong>=2)strongIsland=true;
 }
 const active=looksLikePinyin(text)||strongIsland||(pinyinContext&&anchored.some(Boolean));
 if(!active){
  const all=valid.length>=2&&valid.every(Boolean);
  return [{text,language:pinyinContext&&all?'zh':latinLanguage(text)}];
 }
 const ids=anchored.map(v=>v?'zh':null);
 for(let i=0;i<ids.length;){
  if(ids[i]){i++;continue}
  let j=i+1;while(j<ids.length&&!ids[j])j++;
  const all=valid.slice(i,j).every(Boolean);
  const run=text.slice(matches[i].index,matches[j-1].index+matches[j-1][0].length);
  const id=all?'zh':latinLanguage(run);
  for(let k=i;k<j;k++)ids[k]=id;i=j;
 }
 const out=[];let last=0;
 // Keep punctuation and exact spaces between switched languages; same-language
 // words are grouped so Pinyin syllabification and English connected text work.
 for(let i=0;i<matches.length;i++){
  const m=matches[i],gap=text.slice(last,m.index);
  append(out,{text:gap,language:i>0&&ids[i-1]===ids[i]?ids[i]:null});
  append(out,{text:m[0],language:ids[i]});
  last=m.index+m[0].length;
 }
 append(out,{text:text.slice(last),language:null});
 return out;
}
function splitRuns(line,japanese){
 const out=[];let r=null,pending='';
 const flush=()=>{if(r){out.push(r);r=null}};
 const chars=[...line];
 for(let i=0;i<chars.length;i++){
  const c=chars[i];
  let f=family(c,japanese);
  if(!f&&r&&!pending&&(/\p{M}/u.test(c)||(r.family==='latin'&&(/[0-9]/.test(c)||(c===':'&&/[uU]$/.test(r.text)&&/[\p{L}\d]/u.test(chars[i+1]||''))))))f=r.family;
  if(!f){pending+=c;continue}
  if(r?.family===f){r.text+=pending+c;pending='';continue}
  flush();if(pending)out.push({text:pending,family:null});pending='';r={text:c,family:f};
 }
 flush();if(pending)out.push({text:pending,family:null});return out;
}
export function makeAutoSegments(text,primary){
 const lyrics=stripSongSections(text);
 const japanese=/[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(lyrics);
 const pinyinContext=looksLikePinyin(lyrics)||lyrics.split('\n').some(looksLikePinyin);
 const arabic=primary([...lyrics].filter(c=>family(c,false)==='arabic').join(''));
 const cyr=primary([...lyrics].filter(c=>family(c,false)==='cyr').join(''));
 const result=[];
 for(const part of splitSongSections(text)){
  if(part.section){append(result,{text:part.text,section:true,language:null});continue}
  const lines=part.text.split('\n');
  for(let i=0;i<lines.length;i++){
   for(const r of splitRuns(lines[i],japanese)){
    if(r.family==='latin'){for(const p of latinSegments(r.text,pinyinContext))append(result,{...p,section:false});continue}
    let lang=r.family==='han'?'zh':r.family==='arabic'?arabic:r.family==='cyr'?cyr:r.family;
    append(result,{text:r.text,section:false,language:lang});
   }
   if(i<lines.length-1)append(result,{text:'\n',section:false,language:null});
  }
 }
 return result;
}
