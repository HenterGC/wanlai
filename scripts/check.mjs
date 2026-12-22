import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const text=p=>readFileSync(p,'utf8');
const version=JSON.parse(text('package.json')).version;
assert(text('CHANGELOG.md').startsWith('# v'+version+' '));
const html=text('index.html');
const scenes=[...html.matchAll(/<option value="(cottage|apartment|pond-house)">/g)].map(m=>m[1]);
assert.deepEqual(scenes,['cottage','apartment','pond-house']);
for(const scene of scenes){
 globalThis.location={search:'?scene='+scene};
 const layout=await import('../src/layout.js?test='+scene);
 assert.equal(layout.sceneId,scene);
}
for(const dir of ['src','scripts']){
 for(const f of readdirSync(dir).filter(x=>/\.m?js$/.test(x))){
  const file=dir+'/'+f;
  execFileSync(process.execPath,['--check',file]);
  for(const [,target] of text(file).matchAll(/from\s*['"](\.[^'"]+)['"]/g))
   readFileSync(resolve(dir,target));
 }
}
for(const file of ['index.html','vendor/LICENSE',...['src','audio','vendor'].flatMap(d=>readdirSync(d).map(n=>d+'/'+n))]){
 assert(readFileSync(file).equals(readFileSync('dist/'+file)),file);
}
if(process.argv.includes('--offline')){
 const page=text('万籁-v'+version+'-离线试玩.html');
 assert(!page.includes('src="./src/main.js"'));
 assert(page.includes(text('vendor/LICENSE')) && page.includes(text('audio/SOURCES.md')));
 const audio=JSON.parse(page.match(/id="offline-audio">([^<]+)</)[1]);
 for(const f of readdirSync('audio').filter(x=>x.endsWith('.mp3'))){
  const key='audio/'+f;
  assert.equal(audio[key],'data:audio/mpeg;base64,'+readFileSync(key).toString('base64'));
 }
}
console.log('OK v'+version,scenes.join(', '));
