import {cp,mkdir,access,readdir,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const dist=path.join(root,'dist');
await rm(dist,{recursive:true,force:true});
await mkdir(dist,{recursive:true});
for(const entry of ['index.html','src','vendor','audio','assets']){
 const source=path.join(root,entry);
 if(entry==='audio'){
  try{await access(source);}catch{continue;}
 }
 await cp(source,path.join(dist,entry),{recursive:true});
}
console.log('静态文件已生成：'+dist);
console.log((await readdir(dist)).join('、'));
