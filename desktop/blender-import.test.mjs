import test from 'node:test';
import assert from 'node:assert/strict';
import {readBlender} from './blender-import.mjs';
import {unpackMesh,validMesh} from './elements.mjs';

function glb(edit=()=>{}){
  const bin=new Uint8Array(56);
  for(const [n,xyz] of [[0,[0,0,0]],[1,[2,0,0]],[2,[0,3,4]]]){
    new Float32Array(bin.buffer,16*n,3).set(xyz);
    bin.set([255,128,n*100,255],16*n+12);
  }
  new Uint16Array(bin.buffer,48,3).set([0,2,1]);
  const doc={
    asset:{version:'2.0'},scene:1,scenes:[{nodes:[]},{nodes:[0]}],
    nodes:[{translation:[9,20,-10],children:[1]},{mesh:0,scale:[-2,3,1]}],
    meshes:[{primitives:[{attributes:{POSITION:0,COLOR_0:1},indices:2,material:0}]}],
    materials:[{pbrMetallicRoughness:{baseColorFactor:[.5,.25,1,1]}}],
    buffers:[{byteLength:54}],bufferViews:[{buffer:0,byteLength:48,byteStride:16},{buffer:0,byteOffset:48,byteLength:6}],
    accessors:[
      {bufferView:0,componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[2,3,4]},
      {bufferView:0,byteOffset:12,componentType:5121,normalized:true,count:3,type:'VEC4'},
      {bufferView:1,componentType:5123,count:3,type:'SCALAR'}
    ]
  };
  edit(doc,bin);
  const json=new TextEncoder().encode(JSON.stringify(doc)),length=Math.ceil(json.length/4)*4;
  const bytes=new ArrayBuffer(28+length+bin.length);
  new Uint32Array(bytes,0,5).set([0x46546c67,2,bytes.byteLength,length,0x4e4f534a]);
  new Uint8Array(bytes,20,length).fill(32).set(json);
  new Uint32Array(bytes,20+length,2).set([bin.length,0x004e4942]);
  new Uint8Array(bytes,28+length).set(bin);
  return bytes;
}

test('GLB: default scene, mirrored winding, Z-up base centre and linear vertex × material color',async()=>{
  const {mesh,size}=await readBlender(glb());
  assert.ok(validMesh(mesh));
  assert.deepEqual(size,[4,4,9]);
  const {v,c,i}=unpackMesh(mesh);
  assert.deepEqual([...v],[2,2,0,-2,2,0,2,-2,9]);
  assert.deepEqual([...i],[0,1,2]);
  assert.deepEqual(Array.from(c,x=>Math.round(x*255)),[128,32,0,128,32,100,128,32,200]);
});

test('GLB: compose parent rotation and child matrix, merge non-indexed instances',async()=>{
  const {mesh,size}=await readBlender(glb(doc=>{
    doc.nodes=[{rotation:[0,1,0,0],children:[1,2]},{mesh:0},
      {mesh:0,matrix:[1,0,0,0,0,1,0,0,0,0,1,0,6,0,0,1]}];
    doc.meshes[0].primitives=[{attributes:{POSITION:0},material:0}];
  }));
  assert.deepEqual(size,[8,4,3]);
  const {v,c,i}=unpackMesh(mesh);
  assert.deepEqual([...v],[4,-2,0,2,-2,0,4,2,3,-2,-2,0,-4,-2,0,-2,2,3]);
  assert.deepEqual([...i],[0,1,2,3,4,5]);
  assert.deepEqual(Array.from(c.slice(0,3),x=>Math.round(x*255)),[128,64,255]);
});

test('GLB: reject external resources, non-static scenes and invalid geometry',async()=>{
  await assert.rejects(readBlender(glb().slice(0,-4)),/文件长度/);
  for(const [edit,reason] of [
    [d=>d.buffers[0].uri='model.bin',/外部引用/],
    [d=>d.images=[{uri:'https://example.invalid/map.png'}],/外部引用/],
    [d=>d.animations=[{}],/静态/],
    [d=>d.nodes[1].children=[0],/循环/],
    [d=>d.scene=0,/没有可导入/],
    [d=>d.accessors[0].count=1e9,/越界/],
    [(_,bin)=>bin[48]=3,/索引超出/],
    [(_,bin)=>new Float32Array(bin.buffer)[0]=NaN,/坐标/],
    [d=>d.nodes=Array.from({length:131},(_,n)=>({children:[n+1]})),/层级过深/]
  ])await assert.rejects(readBlender(glb(edit)),reason);
});
