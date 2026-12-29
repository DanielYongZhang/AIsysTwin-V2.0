import * as T from 'three';
import {packMesh} from './elements.mjs';

const fail=message=>{throw Error(`GLB：${message}`);};
const natural=n=>Number.isSafeInteger(n)&&n>=0;
const entry=(list,id)=>Array.isArray(list)&&natural(id)&&list[id]||fail('模型引用无效');
const vector=(v,length)=>Array.isArray(v)&&v.length===length&&v.every(Number.isFinite)?v:fail('变换或颜色数据无效');

// Read only the geometry and linear RGB channels. Never resolve URLs or decode textures.
function container(bytes){
  if(!(bytes instanceof ArrayBuffer)||bytes.byteLength<28)fail('请选择 Blender 导出的二进制 .glb 文件');
  if(bytes.byteLength>64<<20)fail('文件超过 64 MB，请先在 Blender 中简化模型');
  const view=new DataView(bytes),uint=offset=>view.getUint32(offset,true);
  if(uint(0)!==0x46546c67||uint(4)!==2)fail('仅支持二进制 glTF 2.0 (.glb)，请勿直接导入 .blend');
  if(uint(8)!==bytes.byteLength)fail('文件长度不正确');
  const length=uint(12),end=20+length;
  if(uint(16)!==0x4e4f534a||length%4||length>8<<20||end>bytes.byteLength)fail('JSON 数据损坏或超过 8 MB');
  let doc;
  try{doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(bytes,20,length)));}
  catch{fail('无法解析 JSON 数据');}
  if(doc?.asset?.version!=='2.0')fail('仅支持 glTF 2.0');
  for(const list of [doc.buffers,doc.images??[]]){
    if(!Array.isArray(list))fail('缓冲区或图片列表无效');
    if(list.some(item=>item?.uri!==undefined))fail('不支持外部引用或 URI，请将资源嵌入 GLB');
  }
  if(doc.animations?.length||doc.skins?.length)fail('仅支持静态模型，请移除动画并应用骨骼变形');
  if(!Array.isArray(doc.extensionsRequired??[])||doc.extensionsRequired?.some(name=>name!=='KHR_materials_unlit'))fail('不支持所需扩展，请关闭压缩和实例化后导出');
  const size=doc.buffers[0]?.byteLength;
  if(doc.buffers.length!==1||!natural(size)||end+8>bytes.byteLength||uint(end+4)!==0x004e4942||
     uint(end)%4||uint(end)!==Math.ceil(size/4)*4||end+8+uint(end)!==bytes.byteLength)fail('缺少完整的内嵌二进制数据');
  return {doc,bin:new DataView(bytes,end+8,size)};
}

function accessor(doc,bin,id,channel){
  const a=entry(doc.accessors,id),{count,type,componentType:component,byteOffset=0}=a;
  const width=type==='SCALAR'?1:type==='VEC3'?3:type==='VEC4'?4:0;
  const valid=channel==='位置'?width===3&&component===5126:
    channel==='索引'?width===1&&[5121,5123,5125].includes(component)&&!a.normalized:
    (width===3||width===4)&&(component===5126||([5121,5123].includes(component)&&a.normalized));
  if(!valid||a.sparse||!natural(count)||!count)fail(`${channel}格式无效或不支持稀疏数据`);
  const b=entry(doc.bufferViews,a.bufferView),start=b.byteOffset??0;
  const size=component===5121?1:component===5123?2:4,stride=b.byteStride??width*size;
  if(b.buffer!==0||b.extensions?.EXT_meshopt_compression||!natural(start)||!natural(b.byteLength)||
     start+b.byteLength>bin.byteLength||!natural(byteOffset)||!natural(stride)||stride<width*size||
     stride>252||stride%size||byteOffset+(count-1)*stride+width*size>b.byteLength)fail(`${channel}缓冲区越界或不受支持`);
  const read=component===5126?'getFloat32':component===5125?'getUint32':component===5123?'getUint16':'getUint8';
  const divisor=a.normalized&&component!==5126?(size===1?255:65535):1;
  return {count,get:(i,k=0)=>bin[read](start+byteOffset+i*stride+k*size,true)/divisor};
}

function localMatrix(node){
  if(node.matrix!==undefined)return new T.Matrix4().fromArray(vector(node.matrix,16));
  const t=vector(node.translation??[0,0,0],3),s=vector(node.scale??[1,1,1],3),q=vector(node.rotation??[0,0,0,1],4);
  return new T.Matrix4().compose(new T.Vector3(...t),new T.Quaternion(...q).normalize(),new T.Vector3(...s));
}

export async function readBlender(bytes){
  const {doc,bin}=container(bytes),scene=entry(doc.scenes,doc.scene??0),seen=new Set(),parts=[];
  let vertices=0,indices=0;
  function visit(id,parent,depth){
    if(depth>128||seen.size>=20000)fail('节点过多或层级过深');
    if(seen.has(id))fail('节点存在循环或重复引用');
    seen.add(id);
    const node=entry(doc.nodes,id),world=parent.clone().multiply(localMatrix(node));
    if(node.skin!==undefined||node.extensions?.EXT_mesh_gpu_instancing)fail('请先应用骨骼变形并将实例转为网格');
    if(node.mesh!==undefined){
      const {primitives}=entry(doc.meshes,node.mesh);
      if(!Array.isArray(primitives))fail('网格数据无效');
      for(const p of primitives){
        if((p?.mode??4)!==4||p?.targets?.length||p?.extensions?.KHR_draco_mesh_compression)
          fail('仅支持未压缩的静态三角网格，请应用形态键并关闭 Draco 压缩');
        const pos=accessor(doc,bin,p?.attributes?.POSITION,'位置');
        const color=p.attributes.COLOR_0===undefined?null:accessor(doc,bin,p.attributes.COLOR_0,'颜色');
        const index=p.indices===undefined?null:accessor(doc,bin,p.indices,'索引');
        const count=index?.count??pos.count;
        if(count%3||color&&color.count!==pos.count)fail('三角形索引或顶点颜色数量不正确');
        const material=p.material===undefined?null:entry(doc.materials,p.material);
        const rgb=vector(material?.pbrMetallicRoughness?.baseColorFactor??[1,1,1,1],4);
        vertices+=pos.count;indices+=count;
        if(vertices>1e6||indices>3e6||parts.length>=20000)fail('模型过于复杂，最多 100 万顶点、100 万三角形和 2 万个网格片段');
        parts.push({pos,color,index,count,rgb,world});
      }
    }
    if(!Array.isArray(node.children??[]))fail('子节点列表无效');
    for(const child of node.children??[])visit(child,world,depth+1);
  }
  if(!Array.isArray(scene.nodes))fail('场景缺少节点');
  for(const root of scene.nodes)visit(root,new T.Matrix4(),0);
  if(!parts.length)fail('场景中没有可导入的三角网格');

  // Keep world coordinates in double precision until packMesh subtracts the base centre.
  const v=new Float64Array(vertices*3),c=new Float32Array(vertices*3),i=new Uint32Array(indices),point=new T.Vector3();
  let base=0,next=0;
  for(const {pos,color,index,count,rgb,world} of parts){
    for(let n=0;n<pos.count;n++){
      point.set(pos.get(n),pos.get(n,1),pos.get(n,2)).applyMatrix4(world);
      const offset=(base+n)*3;
      v[offset]=point.x;v[offset+1]=-point.z;v[offset+2]=point.y;
      for(let k=0;k<3;k++){
        const value=rgb[k]*(color?color.get(n,k):1);
        if(!Number.isFinite(value)||Math.abs(v[offset+k])>=5e9||!Number.isFinite(v[offset+k]))fail('坐标或颜色超出有效范围');
        c[offset+k]=Math.min(1,Math.max(0,value));
      }
    }
    const flipped=world.determinant()<0;
    for(let n=0;n<count;n++){
      const j=index?index.get(n):n;
      if(j>=pos.count)fail('三角形索引超出顶点范围');
      i[next++]=base+j;
      if(flipped&&n%3===2)[i[next-2],i[next-1]]=[i[next-1],i[next-2]];
    }
    base+=pos.count;
  }
  const {data:mesh,size}=packMesh(v,c,i);
  if(!size.some(x=>x>0))fail('网格尺寸为零');
  return {mesh,size};
}
