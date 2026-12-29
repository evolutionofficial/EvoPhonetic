// Indonesian-oriented respelling from IPA. Greedy multi-phoneme mapping.
// Combining marks are handled explicitly so unknown symbols cannot silently leak.
const BASE={
'a':'a','ɑ':'a','ɒ':'o','ɐ':'a','æ':'a','ɶ':'é','ʌ':'a','ɜ':'er','ɚ':'er','ɝ':'er','ə':'e','ɘ':'e','ɞ':'e','ɤ':'e','ɯ':'eu','ɨ':'i','ʉ':'u','ɵ':'e','ɪ':'i','i':'i','ɩ':'i','ɨ̞':'i','e':'é','ɛ':'é','ɚ':'er','œ':'eu','ø':'eu','y':'yu','ʏ':'yu','u':'u','ʊ':'u','o':'o','ɔ':'o','ɷ':'u',
'p':'p','b':'b','t':'t','d':'d','k':'k','ɡ':'g','g':'g','q':'k','ɢ':'g','ʔ':"'",'m':'m','ɱ':'m','n':'n','ɳ':'n','ɲ':'ny','ŋ':'ng','ɴ':'ng','f':'f','v':'v','θ':'th','ð':'dh','s':'s','z':'z','ʃ':'sy','ʒ':'zh','ʂ':'sy','ʐ':'zh','ɕ':'sy','ʑ':'zh','ç':'hy','ʝ':'y','x':'kh','χ':'kh','ɣ':'gh','ʁ':'r','ħ':'h','ʕ':"'",'h':'h','ɦ':'h','ɸ':'f','β':'b','ɹ':'r','ɻ':'r','ɾ':'r','ɽ':'r','r':'r','ʀ':'r','ɺ':'l','l':'l','ɫ':'l','ɭ':'l','ʎ':'ly','ʟ':'l','ɬ':'hl','ɮ':'l','j':'y','w':'w','ɥ':'y','ʋ':'v','ɰ':'w','ʍ':'hw','ʙ':'b','ʈ':'t','ɖ':'d','ɟ':'j','c':'c','ɓ':'b','ɗ':'d','ʄ':'j','ɠ':'g','ʛ':'g',
'ɧ':'sy','ɻ':'r','ɺ':'l','ʜ':'h','ʢ':"'",'ʡ':"'",'ɺ':'l','ʘ':'p','ǀ':'t','ǁ':'l','ǂ':'c','ǃ':'t','ʰ':'h','ʷ':'w','ʲ':'y','ˠ':'','ˤ':'','˞':'r',
'ɑ̃':'ang','ã':'ang','ɔ̃':'ong','õ':'ong','ɛ̃':'eng','œ̃':'eng','ẽ':'eng',
'ɐ̃':'ang','ɨ̃':'ing','ĩ':'ing','ũ':'ung','ʊ̃':'ung','ə̃':'eng',
't͡ʃ':'c','d͡ʒ':'j','t͡ɕ':'c','d͡ʑ':'j','t͡s':'ts','d͡z':'dz','t͡ʂ':'c','d͡ʐ':'j','tʃ':'c','dʒ':'j','tɕ':'c','dʑ':'j','ts':'ts','dz':'dz','tʂ':'c','dʐ':'j','p͡f':'pf','pf':'pf',
't͡ɕʰ':'ch','tɕʰ':'ch','t͡ʃʰ':'ch','tʃʰ':'ch','t͡sʰ':'tsh','tsʰ':'tsh','pʰ':'ph','tʰ':'th','kʰ':'kh','cʰ':'ch','bʱ':'bh','dʱ':'dh','ɡʱ':'gh','gʱ':'gh','ɖʱ':'dh','ɟʱ':'jh',
'aɪ':'ai','ɑɪ':'ai','aʊ':'au','ɑʊ':'au','əʊ':'ou','oʊ':'ou','ɔɪ':'oi','eɪ':'ei','ɛɪ':'ei','ɪə':'ie','eə':'ée','ɛə':'ée','ʊə':'ue','ɑə':'ae','aə':'ae','aj':'ai','aw':'au','ej':'ei','oj':'oi','uj':'ui','ew':'éu','ow':'ou','iw':'iu','ɐj':'ai','ɐw':'au','œy':'euy','ɛy':'éy','œɪ':'eui','ʊy':'uy',
};
const LONG_MAP={'i':'ii','u':'uu','a':'aa','é':'éé','e':'ee','o':'oo','eu':'eu','yu':'yuu'};
const MAP_KEYS=Object.keys(BASE).sort((a,b)=>b.length-a.length);
const MARKS=/[\u0300-\u036f\u1ab0-\u1aff\u1dc0-\u1dff\u20d0-\u20ff\ufe20-\ufe2f]/u;
export const TONE_SYMBOLS={'˧':1,'˨˩':2,'˥˩':3,'˦˥':4,'˩˩˦':5,'˩˦':5,'˩˧':5,'˧˥':4,'˥':4,'˩':2,'˨':2,'˦':4,'˧˩':3,'˥˧':3};
const TONE_KEYS=Object.keys(TONE_SYMBOLS).sort((a,b)=>b.length-a.length);
export function ipaToIndonesian(ipa,{tones=false,hyphen=true,lang='',markStress=false}={}){
 let s=String(ipa).normalize('NFD').replace(/[\u200c\u200d\ufeff]/g,'').replace(/\(en\)|\(\w{2,3}\)/g,'');
 let plain='',unknown=[],lastSound='',stress=false;
 for(let i=0;i<s.length;){
  const c=s[i];
  if(c==='ˈ'||c==='ˌ'){if(markStress&&c==='ˈ')stress=true;i++;continue}
  let tone=TONE_KEYS.find(t=>s.startsWith(t,i));if(tone){if(tones)plain+=TONE_SYMBOLS[tone];i+=tone.length;continue}
  if(/[1-9]/.test(c)&&['th','vi','vi-central','vi-south'].includes(lang)){if(tones)plain+=c;i++;continue}
  if(c==='ː'||c==='ˑ'){if(c==='ː'&&LONG_MAP[lastSound]&&plain.endsWith(lastSound))plain=plain.slice(0,-lastSound.length)+LONG_MAP[lastSound];i++;continue}
  if(c==='.'&&/^[^\s.,!?;:]$/.test(s[i-1]||'')&&/^[^\s.,!?;:]$/.test(s[i+1]||'')){plain+=hyphen?'-':'';lastSound='';i++;continue}
  if(c==='#'||c==='_'||c==='‿'||c==='͜'||c==='͡'||c==='̆'||c==='̚'||c==='̯'||c==='ᵝ'||c==='ᵊ'){i++;continue}
  if(c==='/'||c==='['||c===']'){i++;continue}
  let key=MAP_KEYS.find(k=>s.startsWith(k,i));
  if(key){let mapped=BASE[key];if(lang==='de'&&key==='ʁ')mapped='r';if(lang==='nl'&&(key==='ɣ'||key==='x'))mapped=key==='ɣ'?'gh':'kh';if(lang==='ru'&&key==='ʲ')mapped='';if(lang==='tr'&&key==='ɯ')mapped='e';if(stress&&mapped){mapped=mapped[0].toUpperCase()+mapped.slice(1);stress=false}plain+=mapped;lastSound=mapped;i+=key.length;continue}
  if(MARKS.test(c)){i++;continue}
  if(/[\s\p{P}\p{N}]/u.test(c)){plain+=c;lastSound='';i++;continue}
  // IPA may include an unsupported or foreign symbol; preserve and flag it.
  plain+=c;unknown.push(c);lastSound='';i++;
 }
 return {plain:plain.replace(/ {2,}/g,' '),unknown:[...new Set(unknown)]};
}
