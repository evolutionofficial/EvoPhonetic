// Offline Hanyu Pinyin recognition. Whole-syllable validation prevents generic
// accented Latin text from being misclassified just because it has diacritics.
import {pinyinIPA} from './audience.js';
import {pinSound} from '../engine.js';

const SYLLABLES=new Set(`
a ai an ang ao e ei en eng er o ou ê m n ng
ba bai ban bang bao bei ben beng bi bian biao bie bin bing bo bu
pa pai pan pang pao pei pen peng pi pian piao pie pin ping po pou pu
ma mai man mang mao me mei men meng mi mian miao mie min ming miu mo mou mu
fa fan fang fei fen feng fo fou fu
da dai dan dang dao de dei den deng di dia dian diao die ding diu dong dou du duan dui dun duo
ta tai tan tang tao te teng ti tian tiao tie ting tong tou tu tuan tui tun tuo
na nai nan nang nao ne nei nen neng ni nian niang niao nie nin ning niu nong nou nu nuan nuo nü nüe
la lai lan lang lao le lei leng li lia lian liang liao lie lin ling liu lo long lou lu luan lun luo lü lüe
ga gai gan gang gao ge gei gen geng gong gou gu gua guai guan guang gui gun guo
ka kai kan kang kao ke kei ken keng kong kou ku kua kuai kuan kuang kui kun kuo
ha hai han hang hao he hei hen heng hong hou hu hua huai huan huang hui hun huo
ji jia jian jiang jiao jie jin jing jiong jiu ju juan jue jun
qi qia qian qiang qiao qie qin qing qiong qiu qu quan que qun
xi xia xian xiang xiao xie xin xing xiong xiu xu xuan xue xun
zha zhai zhan zhang zhao zhe zhei zhen zheng zhi zhong zhou zhu zhua zhuai zhuan zhuang zhui zhun zhuo
cha chai chan chang chao che chen cheng chi chong chou chu chua chuai chuan chuang chui chun chuo
sha shai shan shang shao she shei shen sheng shi shou shu shua shuai shuan shuang shui shun shuo
ran rang rao re ren reng ri rong rou ru rua ruan rui run ruo
za zai zan zang zao ze zei zen zeng zi zong zou zu zuan zui zun zuo
ca cai can cang cao ce cen ceng ci cong cou cu cuan cui cun cuo
sa sai san sang sao se sen seng si song sou su suan sui sun suo
ya yan yang yao ye yi yin ying yo yong you yu yuan yue yun
wa wai wan wang wei wen weng wo wu
`.trim().split(/\s+/));
const TONES=new Map([['\u0304',1],['\u0301',2],['\u030c',3],['\u0300',4]]);
const VOWELS=/[aeiouüê]/;
const words=()=>/\p{Script=Latin}(?:\p{Script=Latin}|\p{M}|[0-9]|(?<=u):)*/giu;
function parseSyllable(raw){
 let s=raw.toLowerCase().replace(/u:/g,'ü').replace(/v/g,'ü');
 let numbered=/[0-5]$/.test(s),digit=numbered?Number(s.slice(-1))||5:0;
 if(numbered)s=s.slice(0,-1);
 let base='',tone=0,strong=false;
 for(const ch of s.normalize('NFD')){
  if(TONES.has(ch)){
   if(tone||(!VOWELS.test(base.at(-1)||'')&&!/[mn]/.test(base.at(-1)||'')))return null;
   tone=TONES.get(ch);strong ||= tone===1||tone===3;
  }else if(ch==='\u0308'&&base.endsWith('u'))base=base.slice(0,-1)+'ü';
  else if(ch==='\u0302'&&base.endsWith('e'))base=base.slice(0,-1)+'ê';
  else if(/[a-z]/.test(ch))base+=ch;
  else return null;
 }
 if(numbered&&tone&&tone!==digit)return null;
 if(!SYLLABLES.has(base))return null;
 return{base,tone:tone||digit||5,marked:!!tone||numbered,strong:strong||numbered,raw};
}
// Prefer a single legal syllable, then fewer syllables (e.g. jiāo, not ji + ao).
// In joined tone-marked words such as nǐhǎo, every syllable is independently parsed.
export function splitPinyinWord(word){
 const units=word.normalize('NFC').match(/\p{Script=Latin}\p{M}*|[0-9:]/gu)||[];
 if(units.join('')!==word.normalize('NFC')||!units.length||units.length>100)return null;
 const n=units.length,dp=Array(n+1);dp[n]=[];
 for(let i=n-1;i>=0;i--){
  for(let j=Math.min(n,i+8);j>i;j--){
   if(!dp[j])continue;
   const p=parseSyllable(units.slice(i,j).join(''));
   if(!p)continue;
   // A tone-number must terminate a syllable; never leave an orphan numeral.
   const candidate=[p,...dp[j]];
   if(!dp[i]||candidate.length<dp[i].length)dp[i]=candidate;
  }
 }
 return dp[0]||null;
}
export function looksLikePinyin(text){
 const tokens=text.match(words())||[];
 if(!tokens.length)return false;
 let valid=0,marked=0,strong=0,totalSyllables=0,signature=0;
 for(const token of tokens){
  const s=splitPinyinWord(token);
  if(!s)continue;
  valid++;totalSyllables+=s.length;
  marked+=s.filter(x=>x.marked).length;strong+=s.filter(x=>x.strong).length;
  signature+=s.filter(x=>/^(?:zh|ch|sh|[jqx])/.test(x.base)||/[ü]/.test(x.base)||/^(?:wo|ni|zai|wei|shi|hao|bu|de|le|mei|you)$/.test(x.base)).length;
 }
 if(valid/tokens.length<0.78||!marked)return false;
 // Macron/caron or a tone digit is strong evidence, acute/grave alone
 // need several syllables and Mandarin-specific spelling. No tone markings:
 // deliberately require the user to select Mandarin instead of guessing.
 return strong>=2||(strong===1&&(tokens.length<=2||marked>=2))||
  (marked>=3&&marked/totalSyllables>=0.30&&signature>=2);
}
export function convertPinyin(text,opts={}){
 let count=0;const unknown=new Set();
 const plain=text.replace(words(),word=>{
  const parts=splitPinyinWord(word);
  if(!parts){unknown.add(word);return word}
  count+=parts.length;
  return parts.map(p=>pinSound(p.base+String(p.tone),!!opts.tones)).join(' ');
 });
 const ipa=text.replace(words(),word=>{const parts=splitPinyinWord(word);return parts?parts.map(p=>pinyinIPA(p.base)).join(' '):'['+word+']'});
 return{plain,roman:text,ipa,count,unknown:[...unknown],warnings:unknown.size?['Sebagian kata bukan suku kata Pinyin yang dikenali; teks aslinya dipertahankan.']:[]};
}
