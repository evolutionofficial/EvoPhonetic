import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {createEngine,LANGUAGES,AUDIENCES,getOfflineAssets} from '../public/engine-v2/index.js';
const require=createRequire(import.meta.url);
const e=createEngine({loadText:href=>readFile(new URL(href),'utf8'),createJapaneseTokenizer:()=>new Promise((resolve,reject)=>require('../engine-build/node_modules/kuromoji').builder({dicPath:fileURLToPath(new URL('../engine-build/node_modules/kuromoji/dict/',import.meta.url))}).build((err,t)=>err?reject(err):resolve(t)))});
const go=(s,l,a)=>e.convertText(s,l,{audience:a,mode:'singing'});
test('reader audience is independent of source detection; default ID is unchanged',async()=>{
 const s='[Verse 1]\nNǐ hǎo, wǒ ài nǐ.\n[Chorus]\n안녕하세요, my friend!';
 const base=await e.convertText(s,'auto',{mode:'singing'});
 const id=await go(s,'auto','id'),en=await go(s,'auto','en'),zh=await go(s,'auto','zh');
 assert.deepEqual(AUDIENCES.map(x=>x.id),['id','en','zh']);
 assert.equal(id.plain,base.plain);assert.equal(en.language,'multi');assert.deepEqual(en.languages,id.languages);assert.deepEqual(zh.languages,id.languages);
 for(const r of [id,en,zh]){
  assert.equal(r.plain.split('\n').length,4);
  assert.equal(r.plain.split('\n')[0],'[Verse 1]');assert.equal(r.plain.split('\n')[2],'[Chorus]');assert.equal(r.roman,id.roman);assert.equal(r.count,id.count);
 }
 assert.match(en.plain,/nee how, waw eye nee/i);
 assert.match(en.plain,/ahn-nyuhng-hah-say-yoh/);
 assert.match(zh.plain,/Nǐ hǎo, wǒ ài nǐ/);
 assert.match(zh.plain.split('\n')[3],/\p{Script=Han}/u);
 assert.notEqual(zh.plain,id.plain);
});
test('Hanzi remains natural for Mandarin readers; Pinyin is not mistranslated',async()=>{
 assert.equal((await go('你好，我爱你。','zh','zh')).plain,'你好，我爱你。');
 assert.equal((await go('Nǐ hǎo!','zh','zh')).plain,'Nǐ hǎo!');
 assert.equal((await go('ni3hao3','zh','zh')).plain,'ni3hao3');
 assert.match((await go('你好','zh','en')).plain,/nee how/);
});
test('English CMU phonemes and Mandarin approximation do not translate meaning',async()=>{
 const source='I love you.';
 const en=await go(source,'en','en'),zh=await go(source,'en','zh');
 assert.equal(en.plain,'eye luhv yoo.');assert.equal(zh.plain,'艾 拉夫 优.');
 assert.notEqual(zh.plain,'我爱你。');
 assert.equal(en.roman,zh.roman);
});
test('native backends provide alternative audience readings, preserving punctuation and metadata',async()=>{
 for(const [language,s] of [['ko','안녕하세요'],['ja','こんにちは。'],['th','สวัสดีครับ'],['fr','Bonjour'],['de','Guten Morgen'],['ru','Привет'],['ar','مَرْحَبًا'],['yue','你好'],['la-church','Gloria in excelsis Deo']]){
  let input='[Intro]\n'+s+'\n[Outro]';
  const id=await go(input,language,'id'),en=await go(input,language,'en'),zh=await go(input,language,'zh');
  assert.equal(en.roman,id.roman,language);assert.equal(zh.roman,id.roman,language);
  assert.match(en.plain.split('\n')[1],/[a-z]/i,language);assert.match(zh.plain.split('\n')[1],/\p{Script=Han}/u,language);
  assert.equal(zh.plain.split('\n')[0],'[Intro]');assert.equal(zh.plain.split('\n').at(-1),'[Outro]');
 }
});
test('new audiences work across every advertised source language',async()=>{
 for(const l of LANGUAGES){
  for(const a of ['en','zh']){
   const r=await go(l.sample,l.id,a);
   assert.equal(r.audience,a,l.id);assert.ok(r.plain.trim().length>0,l.id+' '+a);
   assert.equal(r.language,l.id);assert.equal(r.plain.split('\n').length,1);
   assert.match(r.plain,a==='en'?/[a-z]/i:/\p{Script=Han}/u,l.id+' '+a);
  }
 }
});
test('offline module is included and unknown output target rejects clearly', async()=>{
 assert.ok(getOfflineAssets(['ko','en','zh']).some(x=>x.endsWith('/audience.js')));
 await assert.rejects(go('Hello','en','fr'),/Bahasa hasil tidak didukung/);
});
test('Indonesian source is detected and respelled for all three audiences',async()=>{
 const s='[Verse 1]\nCinta, hati, jiwa.\nSaya sedang belajar menyanyi.\n[Bridge]\nKami ingin memenangkan pertandingan!';
 const id=await go(s,'auto','id'),en=await go(s,'auto','en'),zh=await go(s,'auto','zh');
 for(const r of [id,en,zh]){assert.equal(r.language,'id');assert.deepEqual(r.unknown,[]);assert.equal(r.plain.split('\n').length,5);assert.equal(r.plain.split('\n')[0],'[Verse 1]');assert.equal(r.plain.split('\n')[3],'[Bridge]');}
 assert.equal(id.plain,s);
 assert.match(en.plain,/cheen-tah, hah-tee, jee-wah\./);
 assert.match(en.plain,/sah-yah/);assert.doesNotMatch(en.plain,/\.\.|\[Cinta\]/);
 assert.match(zh.plain,/\p{Script=Han}/u);
 assert.ok(getOfflineAssets(['id']).some(x=>x.includes('ephone')));
});
test('Indonesian auto detection handles mixed English and inflections',async()=>{
 const r=await go('Aku sedang belajar, my friend!', 'auto','en');
 assert.equal(r.language,'multi');assert.ok(r.languages.includes('id'));assert.ok(r.languages.includes('en'));
 assert.equal((await go('Cinta','auto','en')).language,'id');
 assert.equal((await go('Kami menghadapi masalah bersama.','auto','en')).language,'id');
 assert.equal((await go('Hello my friend!','auto','en')).language,'en');
});
