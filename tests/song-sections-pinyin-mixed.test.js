import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createEngine,detectLanguage,detectLanguages,segmentLanguages,getSpeechSegments,stripSongSections,getOfflineAssets} from '../public/engine-v2/index.js';
import {splitPinyinWord} from '../public/engine-v2/pinyin.js';
const require=createRequire(import.meta.url);
const engine=createEngine({loadText:href=>readFile(new URL(href),'utf8'),createJapaneseTokenizer:()=>new Promise((resolve,reject)=>require('../engine-build/node_modules/kuromoji').builder({dicPath:fileURLToPath(new URL('../engine-build/node_modules/kuromoji/dict/',import.meta.url))}).build((err,t)=>err?reject(err):resolve(t)))});

test('section names and explicit metadata are verbatim in both outputs and never counted',async()=>{
 const source='  [Verse 1: A]  \nHello my friend\n\nPre-Chorus 2:\nI love you [Am]\n[CHORUS X2]\n[吉他 solo]\nBridge\nGuitar Solo\n[Outro]';
 const result=await engine.convertText(source,'auto',{mode:'singing'});
 assert.equal(result.language,'en');
 for(const line of [0,2,3,5,6,7,8,9]){
  assert.equal(result.plain.split('\n')[line],source.split('\n')[line]);
  assert.equal(result.roman.split('\n')[line],source.split('\n')[line]);
 }
 assert.match(result.plain.split('\n')[4],/\[Am\]$/);
 assert.equal(result.count,6);
 assert.deepEqual(result.unknown,[]);
 assert.equal(stripSongSections(source),'Hello my friend\nI love you');
 assert.equal(getSpeechSegments(source)[0].text.replace(/\s+/g,' '),'Hello my friend I love you');
});
test('section-only text is passthrough even when no dictionary is available',async()=>{
 const noDict=createEngine({loadText:()=>{throw Error('unexpected dictionary load')}});
 const name='[Verse 1]\n[Pre-Chorus]\n[Chorus]\n[Bridge]';
 const r=await noDict.convertText(name);
 assert.equal(r.plain,name);assert.equal(r.count,0);assert.deepEqual(r.unknown,[]);
});
test('diacritic Pinyin auto-detects in song and uses same mappings as Hanzi',async()=>{
 const source='[Verse 1]\nNǐ hǎo, wǒ ài yīn yuè.\n[Chorus]\nWǒmen yīqǐ chànggē!';
 const r=await engine.convertText(source,'auto',{mode:'singing'});
 assert.equal(r.language,'zh');assert.equal(r.engine,'pinyin');assert.deepEqual(r.unknown,[]);
 assert.equal(r.plain.split('\n')[0],'[Verse 1]');assert.equal(r.plain.split('\n')[2],'[Chorus]');
 assert.match(r.plain,/ni hau, wo ai yin yue\./);assert.equal(r.roman,source);
 assert.deepEqual(detectLanguages(source),['zh']);
});
test('numbered, joined, keyboard and decomposed Pinyin; manually selected unmarked Pinyin',async()=>{
 const r=await engine.convertText('ni3hao3 wo3 ai4 ni3','auto',{mode:'reading',tones:true});
 assert.equal(r.language,'zh');assert.equal(r.plain,'ni3 hau3 wo3 ai4 ni3');
 assert.equal((await engine.convertText('ni hao wo ai ni','zh')).plain,'ni hau wo ai ni');
 assert.equal((await engine.convertText('Nǐ hǎo'.normalize('NFD'),'auto')).plain,'ni hau');
 assert.equal(splitPinyinWord('nv3')[0].base,'nü');
 assert.equal(splitPinyinWord('lu:4')[0].base,'lü');
 const s=await engine.convertText('xù lǜ nǚ','zh');assert.match(s.plain,/syu lyu nyu/);
 assert.equal(detectLanguage('Hello my friend'),'en');
 assert.equal(detectLanguage('Bonjour café à Paris'),'en');
 assert.notEqual(detectLanguage('Tôi yêu âm nhạc'),'zh');
});
test('mixed English and Korean within line and between verses, with actual G2P',async()=>{
 const src='[Verse 1]\n감사합니다 my friend\n[Chorus]\nI love you 안녕하세요';
 const out=await engine.convertText(src,'auto',{mode:'singing'});
 assert.equal(out.language,'multi');assert.deepEqual(out.languages,['ko','en']);assert.deepEqual(out.unknown,[]);
 assert.equal(out.plain.split('\n').length,4);assert.match(out.plain,/gamsahamnida mai frénd|gamsahamnida mai frend/);
 assert.match(out.plain,/ai lav yu annyong/i);
 assert.equal(out.plain.split('\n')[0],'[Verse 1]');assert.equal(out.plain.split('\n')[2],'[Chorus]');
 assert.deepEqual(getSpeechSegments(src).map(s=>s.language),['ko','en','ko']);
 assert.ok(getSpeechSegments(src).every(s=>!s.text.includes('[')));
});
test('mixed Pinyin and English in one line, do not use English g2p for marked Pinyin',async()=>{
 const text='Wǒ ài nǐ, baby I love you';
 assert.deepEqual(detectLanguages(text),['zh','en']);
 const r=await engine.convertText(text,'auto',{mode:'singing'});
 assert.equal(r.language,'multi');assert.match(r.plain,/^wo ai ni, bei.?bii? ai lav yu$/i);assert.deepEqual(r.unknown,[]);
});
test('Japanese Han and Kana are grouped, while English insert is sent to English',async()=>{
 const r=await engine.convertText('[Intro]\nこんにちは my friend 世界','auto',{mode:'singing'});
 assert.deepEqual(r.languages,['ja','en']);
 assert.match(r.plain,/^\[Intro\]\n/);
 assert.ok(!/\p{Script=Han}/u.test(r.plain));
});
test('strong European language clues and distinct scripts can switch across lines',()=>{
 assert.deepEqual(detectLanguages('I love you\nBonjour comment allez-vous\nGuten Morgen, ich liebe dich'),['en','fr','de']);
 assert.deepEqual(detectLanguages('Hello\nสวัสดีครับ\nЗдравствуйте'),['en','th','ru']);
 assert.ok(segmentLanguages('[Verse]\n한글 and English').some(p=>p.section&&p.text==='[Verse]'));
});
test('all new modules are listed in offline asset registry',()=>{
 const assets=getOfflineAssets(['ko','en','zh']);
 for(const file of ['sections.js','pinyin.js','auto-segments.js'])assert.ok(assets.some(x=>x.endsWith('/'+file)),file);
});
