import {mkdir,writeFile,copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=new URL('../docs/',import.meta.url);
async function save(url,path){const res=await fetch(url);if(!res.ok)throw new Error(`${url}: ${res.status}`);const bytes=new Uint8Array(await res.arrayBuffer());await writeFile(new URL(path,root),bytes);console.log(path,bytes.length);}
await mkdir(new URL('vendor/',root),{recursive:true});await mkdir(new URL('model/',root),{recursive:true});
await save('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js','vendor/tf.min.js');
await save('https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js','vendor/coco-ssd.min.js');
await save('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js','vendor/heic2any.min.js');
await save('https://cdn.jsdelivr.net/npm/lucide@0.468.0/dist/umd/lucide.min.js','vendor/lucide.min.js');
const base='https://storage.googleapis.com/tfjs-models/savedmodel/ssd_mobilenet_v2/';
const response=await fetch(base+'model.json');if(!response.ok)throw new Error('Model download failed');const model=await response.json();await writeFile(new URL('model/model.json',root),JSON.stringify(model));
for(const group of model.weightsManifest)for(const path of group.paths)await save(base+path,'model/'+path);
await save('https://raw.githubusercontent.com/tensorflow/tfjs/master/LICENSE','vendor/TENSORFLOW-LICENSE.txt');
await save('https://raw.githubusercontent.com/tensorflow/tfjs-models/master/LICENSE','model/LICENSE.txt');
await save('https://cdn.jsdelivr.net/npm/lucide@0.468.0/LICENSE','vendor/LUCIDE-LICENSE.txt');
await save('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/LICENSE.md','vendor/HEIC2ANY-LICENSE.txt');
