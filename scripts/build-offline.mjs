import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=name=>readFileSync(path.join(root,name),'utf8');
const embedded=(name,type)=>'data:'+type+';base64,'+readFileSync(path.join(root,name)).toString('base64');
const version=JSON.parse(read('package.json')).version;
const bundle=execFileSync(process.env.WANLAI_ESBUILD??'esbuild',[
 'src/main.js','--bundle','--format=esm','--minify','--legal-comments=inline',
],{cwd:root,encoding:'utf8'}).replace(/<\/script/gi,'<\\/script');
const audio=Object.fromEntries(readdirSync(path.join(root,'audio'))
 .filter(name=>name.endsWith('.mp3')).map(name=>['audio/'+name,embedded('audio/'+name,'audio/mpeg')]));
const html=read('index.html')
 .replaceAll('./src/mark.png',embedded('src/mark.png','image/png'))
 .replace('./assets/suzhou-garden.png',embedded('assets/suzhou-garden.png','image/png'))
 .replace('<link rel="stylesheet" href="./src/style.css">','<style>'+read('src/style.css')+'</style>')
 .replace('<script type="module" src="./src/main.js"></script>',
   ()=>'<script type="application/json" id="offline-audio">'+JSON.stringify(audio)+'</script><script type="module">'+bundle+'</script>')
 .replace('</html>','<!--\n'+read('vendor/LICENSE')+'\n--></html>');
const output=process.argv[2]??path.join(root,'万籁-v'+version+'-离线试玩.html');
writeFileSync(output,html);
console.log('离线试玩已生成 '+output);
