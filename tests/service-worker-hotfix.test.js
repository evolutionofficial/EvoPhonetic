import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

test('hotfix service worker updates the parser without deleting downloaded dictionaries',async()=>{
 const origin='https://evo-phonetics.pages.dev';
 const abs=key=>new URL(typeof key==='string'?key:key.url,origin).href;
 class Cache {
  constructor(){this.entries=new Map()}
  async match(key){return this.entries.get(abs(key))?.clone()}
  async put(key,res){this.entries.set(abs(key),res.clone())}
  async addAll(keys){for(const key of keys){assert.equal(key.cache,'reload');await this.put(key,new Response(key.url.endsWith('/engine.js')?'fixed parser':'other shell'))}}
 }
 const map=new Map();
 const caches={open:async k=>{if(!map.has(k))map.set(k,new Cache);return map.get(k)},has:async k=>map.has(k),keys:async()=>[...map.keys()],delete:async k=>map.delete(k),match:async key=>{for(const cache of map.values()){const found=await cache.match(key);if(found)return found}}};
 const old=await caches.open('evo-phonetics-shell-v2.1.0'), engine=await caches.open('evophonetic-engine-v2-assets');
 await old.put('/engine.js',new Response('stale shell parser'));
 await engine.put('/engine.js',new Response('stale offline parser'));
 await engine.put('/engine-v2/index.js',new Response('stale index'));
 await engine.put('/engine-v2/languages.js',new Response('stale language registry'));
 await engine.put('/data/zh-0.txt',new Response('downloaded dictionary'));
 const handlers={};let controlled=false;
 const self={location:{origin},addEventListener:(event,handler)=>{handlers[event]=handler},skipWaiting:async()=>{},clients:{claim:async()=>{controlled=true}}};
 vm.runInNewContext(await readFile(new URL('../public/sw.js',import.meta.url),'utf8'),{self,caches,URL,Request,location:self.location,fetch:async()=>{throw Error('unexpected network request')}});
 for(const name of ['install','activate']){let done;handlers[name]({waitUntil:p=>{done=p}});await done}
 assert.equal(controlled,true);
 assert.equal(await caches.has('evo-phonetics-shell-v2.1.0'),false);
 assert.equal(await (await engine.match('/engine.js')).text(),'fixed parser');
 assert.equal(await (await engine.match('/data/zh-0.txt')).text(),'downloaded dictionary');
 for(const name of ['index.js','languages.js','sections.js','pinyin.js','auto-segments.js'])assert.equal(await (await engine.match('/engine-v2/'+name)).text(),'other shell');
 let response;handlers.fetch({request:new Request(origin+'/engine.js'),respondWith:p=>{response=p}});
 assert.equal(await (await response).text(),'fixed parser');
});
