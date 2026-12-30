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
// Lexical evidence rather than treating every Latin-script word as English.
// Distinct Malay spelling is recognized separately; common words default to
// Indonesian when the two varieties cannot be distinguished.
const idWords=new Set((hints.id+' '+`
aku engkau kau kalian kita kami mereka diriku dirimu dia beliau saya anda siapa apa bagaimana mengapa kenapa kapan berapa apakah
yang dengan untuk kepada daripada dari dalam tanpa terhadap antara karena sebab tidak bukan jangan belum sudah telah pernah akan ingin mau boleh harus dapat bisa ada
adalah ialah menjadi sampai hingga agar supaya apabila kalau bila ketika jika meski walaupun namun tetapi bahkan juga saja hanya lagi masih selalu semua setiap segala seluruh bahwa sedang hebat pertandingan
sebuah seorang sangat begitu terlalu semakin cukup lebih kurang paling serta sambil setelah sebelum selama sejak lalu kemudian akhirnya ternyata mungkin
tiada takkan sungguh benar tentu pasti memang sayang hati jiwa dunia hidup kehidupan mati mimpi impian harapan bahagia sedih luka sakit rindu kasih kisah kenangan
sahabat persahabatan teman kawan keluarga anak ayah ibu adik kakak saudara manusia orang lahir waktu masa malam pagi siang sore petang senja besok kemarin dahulu nanti
langit bumi bintang bulan matahari awan hujan angin laut pantai gunung sungai jalan langkah tempat rumah kota desa negeri negara tanah ruang pintu jendela
mata tangan kaki kepala wajah senyum suara musik lagu lirik nada cerita kata bahasa indonesia belajar menyanyi bernyanyi nyanyi menari bermain mendengar melihat
mendengarkan berbicara berkata bertanya menjawab membaca menulis mengerti ingat mengenang melupakan lupa percaya yakin merasa perasaan pikir berpikir mencari
menemukan menunggu menanti menatap datang pergi kembali pulang tinggal berjalan berlari terbang jatuh bangun berdiri duduk tidur terjaga kuat lemah besar kecil
panjang pendek tinggi rendah dekat jauh mudah sulit berat ringan cantik indah bagus baik buruk terang gelap tenang damai nyaman baru lama cepat lambat pelan
perlahan kosong penuh hampa sunyi sepi ramai satu dua tiga empat lima enam tujuh delapan sembilan sepuluh pertama kedua ketiga arah atas bawah depan belakang
kiri kanan tengah sisi ujung bersama sendiri sendirian berbeda bertemu berpisah terpisah kehilangan selamat terima kasih tolong maaf permisi silakan syukur
tantang menantang tantangan takluk menaklukkan menang kemenangan kalah kekalahan perjuangan berjuang berharap mengharap bertahan bertumbuh tumbuh berubah perubahan
hancur membangun membuat membuka menutup menjaga menggenggam membawa memberi menerima mengambil membiarkan menyimpan bekerja pekerjaan makan minum membeli menjual
perjalanan tujuan kesempatan kebahagiaan kesedihan memahami mengenal mencintai disayang disayangi penyesalan janji berjanji memaafkan kesalahan kekuatan
kelemahan sejati abadi selamanya sebenarnya seharusnya semoga semangat merdeka banyak sedikit masing sesuatu apapun segalanya semuanya
bernyawa bernapas nafas napas berani keberanian takut ketakutan nyata kenyataan hitam putih merah biru hijau kuning warna nusantara jakarta jawa bali jogja
`).trim().split(/\s+/));
const idWeak=new Set('di ke se dan ini itu kan tak ku mu nya pun lah kah air rasa atas sama iya'.split(' '));
const idRoots=new Set(`ajar ajak ambil angkat arah atur baca bagi bangun bantu bayar beri baik balik bawa beli buka buat cabut capai cari cinta coba dengar diam duduk
hadap hidup hitung ingat isi ikut jalan jaga jatuh jawab jujur jual kalah kasih kata kenal kerja kuat kumpul kembali laku lambat lepas lihat lupa makan maju mandi
masuk mati menang main minta minum naik nama nanti nilai nyanyi pakai pandang rasa percaya pergi pilih pikir pulang putus rangkul raih rindu rehat ringan rusak
sabar salah sampai sayang sedih selesai senang simpan singgah siap suara susun tahan takluk tantang tanya tarik tatap teman temu terbang tertawa tinggal tiru
tolong tulis tutup ucap ubah ukur ulang undur usaha yakin jauh harap henti hancur satu pisah tumbuh patah sadar takut janji terang damai bicara besar kecil
jiwa hati kisah diri semua luka sama`.trim().split(/\s+/));
const msWords=new Set('khabar awak kerana mahu bolehkah tandas kereta basikal kilang comel percuma pelajar universiti cenderamata'.split(' '));
const englishWords=new Set(`i you he she it we they me my mine your yours his her ours their them us the a an and or but if of to in on for from with as at
is are was were be been being have has had do does did not no never can could shall should would will must love loved loving baby darling honey sweetheart
heart dreams dream world night day hello hi hey oh yeah ooh woo wow please thanks thank sorry friend friends want need know believe feel feeling think see
look hear listen say tell sing song come go stay leave walk run fly follow take make let give get keep hold live life time morning tonight tomorrow yesterday
now here there when where why how so very ever always forever together away again more much every all everything nothing something anything somebody
anybody nobody goodbye good bad right wrong yes okay beautiful happy sad remember remembering alone lonely without inside`.trim().split(/\s+/));
const lexicalTokens=text=>text.toLowerCase().normalize('NFC').match(/\p{Script=Latin}+(?:[-'’]\p{Script=Latin}+)*/gu)||[];
function idCue(word){
 if(idWeak.has(word)||englishWords.has(word))return 0;
 if(idWords.has(word))return 2;
 if(word.includes('-')){const parts=word.split('-');if(parts.length===2&&parts[0]===parts[1]&&idWords.has(parts[0]))return 2}
 // Morphology only counts when the resulting stem is a known word/root.
 // This avoids accidental English matches from generic prefixes.
 const stems=[word];
 for(const ending of ['lah','kah','pun','nya','ku','mu','kan','an','i'])if(word.endsWith(ending)&&word.length-ending.length>=3)stems.push(word.slice(0,-ending.length));
 for(const stem of stems){
  if(stem!==word&&(idRoots.has(stem)||idWords.has(stem)))return 2;
  for(const [prefix,restore] of [['meng','k'],['meny','s'],['men','t'],['mem','p'],['me',''],['peng','k'],['peny','s'],['pen','t'],['pem','p'],['pe',''],['ber',''],['bel',''],['ter',''],['per',''],['di',''],['ke',''],['se','']]){
   if(stem.startsWith(prefix)&&stem.length-prefix.length>=3){const root=stem.slice(prefix.length);if(idRoots.has(root)||(restore&&idRoots.has(restore+root)))return 2}
  }
 }
 return 0
}
const idEvidence=tokens=>[...new Set(tokens)].reduce((n,w)=>n+idCue(w),0);
const englishEvidence=tokens=>[...new Set(tokens)].filter(w=>englishWords.has(w)).length;
function otherRanked(tokens){return Object.entries(sets).filter(([id])=>id!=='id').map(([id,set])=>({id,score:new Set(tokens.filter(w=>set.has(w))).size})).sort((a,b)=>b.score-a.score)}
function idOrMalay(tokens,context){const ms=[...new Set(tokens.filter(w=>msWords.has(w)))];return ms.includes('khabar')||ms.length>=2||context==='ms'?'ms':'id'}
export function detectLatinLanguage(text,context=null){
 const tokens=lexicalTokens(text);
 if(!tokens.length)return'en';
 if(/[ğışİ]/u.test(text)&&tokens.some(w=>sets.tr.has(w)))return'tr';
 if(/[ăơưđ]/iu.test(text)&&tokens.some(w=>sets.vi.has(w)))return'vi';
 const ranked=otherRanked(tokens),best=ranked[0],other=best&&best.score>=2&&best.score>ranked[1].score&&best.score/tokens.length>=0.25?best:null;
 const score=idEvidence(tokens),en=englishEvidence(tokens),malay=tokens.some(w=>msWords.has(w));
 if(other&&other.score*2>score&&other.score>=en)return other.id;
 if((score>=4&&score>=en*2)||(score>=2&&en===0&&(tokens.length<=3||score/tokens.length>=0.4))||(malay&&en===0))return idOrMalay(tokens,context);
 if(en>=2||en===1&&tokens.length<=2&&score===0)return'en';
 if(other)return other.id;
 if((context==='id'||context==='ms')&&(en===0||score>0))return idOrMalay(tokens,context);
 return'en';
}
function idContext(text){
 const tokens=lexicalTokens(text),score=idEvidence(tokens),en=englishEvidence(tokens),other=otherRanked(tokens)[0]?.score||0;
 return score>=6&&score>=en*1.5&&score>=other*2&&score/tokens.length>=0.22?idOrMalay(tokens,null):null
}
function idEnglishSegments(text,context){
 const matches=[...text.matchAll(latinWords())],tokens=matches.map(m=>m[0].toLowerCase().normalize('NFC'));
 const idCount=idEvidence(tokens),enCount=englishEvidence(tokens),lang=detectLatinLanguage(text,context);
 if(!['id','ms','en'].includes(lang)||idCount<2||enCount<2||(!(context==='id'||context==='ms')&&idCount<4))return [{text,language:lang}];
 const id=idOrMalay(tokens,context),ids=tokens.map(w=>idCue(w)?id:englishWords.has(w)?'en':null);
 if(!ids.includes(id)||!ids.includes('en'))return [{text,language:lang}];
 for(let i=0;i<ids.length;){if(ids[i]){i++;continue}let j=i+1;while(j<ids.length&&!ids[j])j++;const fill=ids[i-1]||ids[j]||lang;for(let k=i;k<j;k++)ids[k]=fill;i=j}
 const out=[];let last=0;
 for(let i=0;i<matches.length;i++){const m=matches[i],gap=text.slice(last,m.index);append(out,{text:gap,language:i>0&&ids[i-1]===ids[i]?ids[i]:null});append(out,{text:m[0],language:ids[i]});last=m.index+m[0].length}
 append(out,{text:text.slice(last),language:null});return out
}
function append(list,segment){
 if(!segment.text)return;
 const last=list.at(-1);
 if(last&&last.section===segment.section&&last.language===segment.language)last.text+=segment.text;
 else list.push(segment);
}
function latinSegments(text,pinyinContext,context){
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
  const all=valid.length>=2&&valid.every(Boolean)&&idEvidence(lexicalTokens(text))<2;
  return pinyinContext&&all?[{text,language:'zh'}]:idEnglishSegments(text,context);
 }
 const ids=anchored.map(v=>v?'zh':null);
 for(let i=0;i<ids.length;){
  if(ids[i]){i++;continue}
  let j=i+1;while(j<ids.length&&!ids[j])j++;
  const all=valid.slice(i,j).every(Boolean);
  const run=text.slice(matches[i].index,matches[j-1].index+matches[j-1][0].length);
  const id=all?'zh':detectLatinLanguage(run,context);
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
 const context=idContext(lyrics);
 const arabic=primary([...lyrics].filter(c=>family(c,false)==='arabic').join(''));
 const cyr=primary([...lyrics].filter(c=>family(c,false)==='cyr').join(''));
 const result=[];
 for(const part of splitSongSections(text)){
  if(part.section){append(result,{text:part.text,section:true,language:null});continue}
  const lines=part.text.split('\n');
  for(let i=0;i<lines.length;i++){
   for(const r of splitRuns(lines[i],japanese)){
    if(r.family==='latin'){for(const p of latinSegments(r.text,pinyinContext,context))append(result,{...p,section:false});continue}
    let lang=r.family==='han'?'zh':r.family==='arabic'?arabic:r.family==='cyr'?cyr:r.family;
    append(result,{text:r.text,section:false,language:lang});
   }
   if(i<lines.length-1)append(result,{text:'\n',section:false,language:null});
  }
 }
 return result;
}
