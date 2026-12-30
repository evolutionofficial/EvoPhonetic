// g2p output is pre-normalized pronunciation Hangul. Map syllables after
// batchim assimilation/liaison, not original spelling.
const RR_L=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','k','t','p','h'];
const RR_V=['a','ae','ya','yae','eo','e','yeo','ye','o','wa','wae','oe','yo','u','wo','we','wi','yu','eu','ui','i'];
const RR_T=['','k','k','ks','n','nj','nh','t','l','lk','lm','lp','ls','lt','lp','lh','m','p','ps','t','t','ng','t','t','k','t','p','t'];
const ID_V=['a','é','ya','yé','o','é','yo','yé','o','wa','wé','wé','yo','u','wo','wé','wi','yu','eu','eui','i'];
const ID_T=['','k','k','k','n','n','n','t','l','k','m','p','l','l','p','l','m','p','p','t','t','ng','t','t','k','t','p','t'];
const ID_L=['g','kk','n','d','tt','r','m','b','pp','s','ss','','j','jj','ch','kh','th','ph','h'];
const IPA_L=['ɡ','k','n','d','t','ɾ','m','b','p','s','s','','dʑ','tɕ','tɕʰ','kʰ','tʰ','pʰ','h'];
const IPA_V=['a','ɛ','ja','jɛ','ʌ','e','jʌ','je','o','wa','wɛ','we','jo','u','wʌ','we','wi','ju','ɯ','ɯi','i'];
const IPA_T=['','k','k','k','n','n','n','t','l','k','m','p','l','l','p','l','m','p','p','t','t','ŋ','t','t','k','t','p','t'];
function syl(c){let v=c.codePointAt(0)-0xAC00;if(v<0||v>11171)return null;return{l:Math.floor(v/588),v:Math.floor((v%588)/28),t:v%28}}
export function koreanRespell(pronounced,opts={}){
 let p='',r='',ipa='',last='',count=0,unknown=[];
 for(const c of pronounced.normalize('NFC')){
  let s=syl(c);if(!s){p+=c;r+=c;ipa+=/[\p{Script=Hangul}\p{Script=Han}]/u.test(c)?'['+c+']':c;last='';if(/[\p{Script=Hangul}\p{Script=Han}]/u.test(c))unknown.push(c);continue}
  const prev=syl(last||' '),onset=ID_L[s.l];
  let a=onset;if((s.l===9||s.l===10)&&[2,3,6,7,12,17,20].includes(s.v))a=s.l===10?'ssy':'sy';
  if(s.l===5&&prev&&prev.t===8)a='l';
  if(prev&&opts.hyphen!==false)p+='-';p+=a+ID_V[s.v]+ID_T[s.t];
  r+=RR_L[s.l]+RR_V[s.v]+RR_T[s.t];
  let il=IPA_L[s.l];if((s.l===9||s.l===10)&&[2,3,6,7,12,17,20].includes(s.v))il='ɕ';if(s.l===5&&prev&&prev.t===8)il='l';
  ipa+=(prev?'.':'')+il+IPA_V[s.v]+IPA_T[s.t];last=c;count++;
 }
 return {plain:p,roman:r,ipa,count,unknown,phoneticHangul:pronounced,warnings:unknown.length?['Karakter Hanja/Jamo yang belum bisa dibaca ditandai.']:[]};
}
export function convertKorean(text,g2p,opts={}){
 let plain='',roman='',ipa='',phoneticHangul='',count=0,unknown=[];
 // Call the actual G2P independently per line to protect lyric structure.
 let lines=text.split('\n');for(let i=0;i<lines.length;i++){
  let pronunciation=g2p.convert(lines[i],{descriptive:true,groupVowels:false,toSyl:true});let o=koreanRespell(pronunciation,opts);plain+=o.plain;roman+=o.roman;ipa+=o.ipa;phoneticHangul+=pronunciation;count+=o.count;unknown.push(...o.unknown);if(i<lines.length-1){plain+='\n';roman+='\n';ipa+='\n';phoneticHangul+='\n'}
 }
 return{plain,roman,ipa,phoneticHangul,count,unknown:[...new Set(unknown)],warnings:unknown.length?['Huruf Korea yang tidak dikenali ditandai.']:[]};
}
