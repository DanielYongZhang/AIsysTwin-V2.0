import proj4 from 'proj4';
import {element,elementLimit,mapPoint} from './elements.mjs';
import {tr} from './i18n.mjs';
import {harbour} from './harbour.mjs';

// EPSG:2326, https://epsg.io/2326.proj4. Elevations are deliberately not transformed.
const grid=proj4('WGS84','+proj=tmerc +lat_0=22.3121333333333 +lon_0=114.178555555556 +k=1 +x_0=836694.05 +y_0=819069.8 +ellps=intl +towgs84=-162.619,-276.959,-161.764,-0.067753,2.243648,1.158828,-1.094246 +units=m +no_defs');
export const harbourOrigin=[114.165,22.29,0];
export const geographic=frame=>[...grid.inverse(frame.anchor.slice(0,2)),frame.anchor[2]];
const invalid=()=>{throw Error(tr('请检查香港坐标、单位和高程'));};
function horizontal(p,crs){
  if(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1]))invalid();
  const [x,y]=p;
  if(crs==='2326'){
    if(x<780000||x>900000||y<790000||y>860000)invalid();
    return [x,y];
  }
  if(crs!=='4326'||x<113.8||x>114.55||y<22.1||y>22.6)invalid();
  return grid.forward([x,y]);
}
export function registration({anchor=harbourOrigin,at=[0,0,0],angle=0,crs='4326'}={}){
  const [east,north]=horizontal(anchor,crs);
  if(!Array.isArray(at)||at.length!==3||!at.every(Number.isFinite)||!Number.isFinite(anchor[2])||!Number.isFinite(angle))invalid();
  return {anchor:[east,north,anchor[2]],at:[...at],angle,crs:'2326'};
}
export function toModel(point,crs,frame,unit){
  const [x,y]=horizontal(point,crs),[e,n,h]=frame.anchor,z=point[2]??0;
  if(!Number.isFinite(z)||!(unit>0&&unit<1e7))invalid();
  return mapPoint({scale:unit,angle:frame.angle,move:frame.at},[x-e,y-n,z-h]);
}
export function cityRows(collection,{crs,frame,unit,source,demo=false,existing=[]}){
  const features=collection?.features;
  if(collection?.type!=='FeatureCollection'||!Array.isArray(features)||!features.length||features.length+existing.length>elementLimit)
    throw Error(tr`需要非空 GeoJSON，项目最多 ${elementLimit} 个元素`);
  const declared=collection.crs?.properties?.name;
  if(collection.crs&&!String(declared).match(crs==='4326'?/(?:4326|CRS84)$/i:/2326$/))invalid();
  const ids=new Set(existing.map(e=>e.id));
  let vertices=0;
  return features.map((f,i)=>{
    const p=f?.properties??{},g=f?.geometry??{},c=g.coordinates;
    const fail=()=>{throw Error(tr`第 ${i+1} 项：不支持的几何或尺寸`);};
    const id=`${source}:${f?.id??i+1}`;
    if(ids.has(id))throw Error(tr`重复编号：${id}`);
    ids.add(id);
    const kind=p.kind??({Polygon:'building',LineString:'road',Point:'box'})[g.type];
    const height=p.height??({building:12,road:.12,area:.15,box:5,cylinder:5})[kind];
    const size=n=>{if(!Number.isFinite(n)||n<=0||n>20000)fail();return n*unit;};
    const raw={id,name:p.name||id,kind,color:p.color,assumed:demo||(!p.height&&!p.size&&kind==='building'),
      props:{source,crs:`EPSG:${crs}`},size:[1,1,size(height)],floors:p.floors??0};
    const project=q=>toModel([q[0],q[1],p.base??q[2]??0],crs,frame,unit);
    if(!Array.isArray(c)||f.type!=='Feature')fail();
    if(g.type==='Point'&&['box','cylinder'].includes(kind)){
      raw.at=project(c);raw.angle=frame.angle;
      const dimensions=p.size??[5,5,height];
      if(!Array.isArray(dimensions)||dimensions.length!==3)fail();
      raw.size=dimensions.map(size);
    }else{
      let path;
      if(g.type==='Polygon'&&['building','area'].includes(kind)){
        if(c.length!==1||!Array.isArray(c[0])||c[0].length<4||c[0][0]?.[0]!==c[0].at(-1)?.[0]||c[0][0]?.[1]!==c[0].at(-1)?.[1])fail();
        path=c[0].slice(0,-1);
      }else if(g.type==='LineString'&&kind==='road'){
        path=c;raw.width=size(p.width??8);
      }else fail();
      vertices+=path.length;
      if(vertices>50000||path.length>400||path.some(q=>!Array.isArray(q)||q.length<2||q.length>3))fail();
      raw.points=path.map(project);
      if(raw.points.some(q=>q[2]!==raw.points[0][2]))fail();
      if(kind!=='road'){
        const area=raw.points.reduce((sum,[x,y],j,a)=>sum+x*a[(j+1)%a.length][1]-y*a[(j+1)%a.length][0],0);
        if(Math.abs(area)<1e-6*unit*unit)fail();
      }
    }
    return element(raw,undefined,unit);
  });
}

export function applyCity({overlay,history,view},options={}){
  const {state}=overlay,demo=!options.collection;
  if(!view.blank()&&!state.unitKnown)throw Error(tr('请先校准模型单位'));
  if(!view.blank()&&!options.frame&&!state.geo)throw Error(tr('请先在城市面板指定 BIM 控制点'));
  const frame=state.geo??options.frame??registration(),unit=state.unit;
  const collection=options.collection??harbour();
  const rows=cityRows(collection,{frame,unit,demo,existing:state.elements,
    crs:demo?'4326':options.crs,source:demo?'HK-DEMO':options.source});
  const routes=demo?[
    {id:'HK-FERRY',name:'维港 · 模拟航线',shape:'ship',speed:22,size:85,count:3,color:'#ffba45',
      path:[[114.143,22.293,0],[114.164,22.29,0],[114.184,22.291,0],[114.198,22.297,0]]},
    {id:'HK-CAR',name:'干诺道中 · 模拟车流',shape:'car',speed:18,size:15,count:18,color:'#e04442',
      path:collection.features.find(f=>f.properties.name==='干诺道中').geometry.coordinates.map(([x,y])=>[x,y,5.6])}
  ].map(r=>({...r,loop:'back',size:r.size*unit,speed:r.speed*unit,path:r.path.map(p=>toModel(p,'4326',frame,unit))})):[];
  if(state.movers.length+routes.length>60||routes.some(r=>state.movers.some(m=>m.id===r.id)))throw Error(tr('模型容量已满'));
  const token=history.record(tr('导入城市'));
  try{
    overlay.putElements(rows);
    state.geo=frame;
    if(routes.length)overlay.setMovers([...state.movers,...routes]);
  }catch(e){history.discard(token);throw e;}
  return {rows,token};
}
