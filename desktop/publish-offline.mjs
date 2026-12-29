// Local, read-only publication from an existing project. Never execute the embedded app here.
import {readFile,stat,writeFile} from 'node:fs/promises';
import {basename,extname} from 'node:path';
import {deflateRawSync} from 'node:zlib';
import {project} from './sensors.mjs';
import {unpack} from './model.mjs';
import {checkSource} from './studio.mjs';

const [input,output,language='zh-CN',title]=process.argv.slice(2);
if(!input||!output||extname(input).toLowerCase()!=='.aistwin'||extname(output).toLowerCase()!=='.html'||
    !['zh-CN','zh-TW','en'].includes(language)){
  throw Error('Usage: node desktop/publish-offline.mjs project.aistwin output.html [zh-CN|zh-TW|en] [title]');
}
if((await stat(input)).size>96<<20)throw Error('Project exceeds 96 MB');
const bytes=await readFile(input),n=bytes.readUInt32LE(8);
if(bytes.toString('ascii',0,8)!=='AISTWIN1'||n>32<<20||12+n>=bytes.length)throw Error('Invalid project');
const meta=JSON.parse(bytes.toString('utf8',12,12+n)),mesh=bytes.subarray(12+n);
unpack(mesh.buffer.slice(mesh.byteOffset,mesh.byteOffset+mesh.length));
const states=JSON.parse(meta.changes),visual={};
for(const [id,state] of Object.entries(states)){
  if(!/^\d+$/.test(id))continue;
  visual[id]=Object.fromEntries(Object.entries(state).filter(([k])=>['color','hidden','x','y','z','scale','angle'].includes(k)));
}
const raw=JSON.parse(meta.studio||'{}'),state=project(raw),app=raw.app;
state.feed=null;state.frozen=true;
for(const s of state.sensors)if(s.source.type==='feed')s.snapshot=true;
if(app)state.app={title:app.title,sources:[checkSource(app.sources[app.index])],index:0,rules:app.rules,links:app.links};
const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64');
const head=encode({source:'',changes:JSON.stringify(visual),selected:-1,name:title||app?.title||basename(input,extname(input)),standalone:true});
const offline={head,mesh:deflateRawSync(mesh).toString('base64'),studio:encode(state)};
const resource=name=>readFile(new URL(`./build/stage/AIsysTwin.app/Contents/Resources/${name}`,import.meta.url),'utf8');
const html=await resource('window.html'),license=await resource('Three-LICENSE.txt');
if(!html.includes('<script>')||!html.includes('id="worldBox"'))throw Error('Build desktop V2.0 first');
const page=html.replace('<script>',()=>`<script>window.aisysLanguage='${language}';window.offline=${JSON.stringify(offline)}</script><script>`);
await writeFile(output,`${page}\n<!--${license}-->`,{flag:'wx'});
console.log(`Published ${output} (${language})`);
