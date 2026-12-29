import {tr} from './i18n.mjs';
import {applyCity,geographic,registration,harbourOrigin} from './world.mjs';
import {elementGeometry,elementLimit} from './elements.mjs';
import {readBlender} from './blender-import.mjs';

const $=id=>document.getElementById(id);
function triple(id){
  const values=$(id).value.trim().split(/[\s,，]+/).map(Number);
  if(values.length!==3||!values.every(Number.isFinite))throw Error(tr('请检查香港坐标、单位和高程'));
  return values;
}

export function mountWorld({view,overlay,history,runner,studio,status,ask,touch,inspector}){
  const box=$('worldBox'),message=$('worldMessage'),place=$('worldPlace');
  const selected=()=>overlay.state.elements.find(e=>e.id===overlay.chosen&&!['plan','text'].includes(e.kind)&&!e.hidden);
  const city=()=>overlay.state.elements.filter(e=>e.props?.crs&&!e.hidden);
  const focus=ids=>{box.close();studio.show('scene');view.focusElements(ids);};
  const create=async name=>{if(!view.ready())await runner.run('create_model',{name});};
  let busy=false;
  function action(id,fn){
    $(id).onclick=async()=>{
      if(busy)return;
      busy=true;message.textContent='';
      try{await fn();}
      catch(e){if(box.open)message.textContent=e.message;else status(e.message,true);}
      finally{busy=false;}
    };
  }
  $('worldClose').onclick=()=>box.close();
  $('worldOpen').onclick=()=>{
    const s=overlay.state,geo=s.geo,rows=city(),target=selected();
    message.textContent='';
    $('worldFrame').disabled=!!geo;
    $('worldAnchor').value=(geo?geographic(geo).map(x=>+x.toFixed(8)):harbourOrigin).join(', ');
    $('worldAt').value=(geo?.at??(view.ready()&&!view.blank()?view.hit():[0,0,0]))?.join(', ')??'';
    $('worldHit').disabled=!view.ready()||!view.hit();
    $('worldAngle').value=geo?.angle??0;
    $('worldSummary').textContent=geo?`HK80 · ${geo.anchor.map(x=>x.toFixed(2)).join(', ')} m`:
      view.ready()&&!view.blank()&&!s.unitKnown?tr('请先校准模型单位'):tr('首次导入固定锚点；请核实北向和高程基准。');
    place.replaceChildren();
    for(const name of new Set(rows.map(e=>e.name)))place.add(new Option(name,name));
    $('worldOverview').disabled=$('worldGo').disabled=place.disabled=!rows.length;
    $('worldLight').disabled=!view.ready();
    $('worldExport').disabled=!target;
    $('worldTarget').textContent=target?tr`回填至 ${target.name} · ${target.id}`:tr('未选中可编辑元素，将新增模型。');
    box.showModal();
  };
  action('worldHit',()=>{$('worldAt').value=view.hit().join(', ');});
  action('worldOverview',()=>focus(city().map(e=>e.id)));
  action('worldLight',()=>{box.close();view.toggleNight();});
  action('worldGo',()=>focus(city().filter(e=>e.name===place.value).map(e=>e.id)));
  async function add(collection,source){
    const frame=overlay.state.geo??registration({anchor:triple('worldAnchor'),at:triple('worldAt'),angle:$('worldAngle').valueAsNumber});
    const crs=$('worldCrs').value;
    await create(source??tr('维多利亚港 · 示意'));
    const {rows}=applyCity({view,overlay,history},{collection,source,frame,crs});
    box.close();studio.show('scene');inspector.render();touch();
    if(view.blank())view.preset('home');else view.focusElements(rows.map(e=>e.id));
    status(`${source??tr('维多利亚港 · 示意')} · ${rows.length} · ${tr('可撤销')}`);
  }
  action('worldDemo',()=>add());
  function picker(button,input,load){
    const field=$(input);
    action(button,()=>{field.value='';field.click();});
    field.onchange=async()=>{
      const file=field.files[0];if(!file||busy)return;
      busy=true;message.textContent=tr('正在读取…');
      try{await load(file);if(!box.open)message.textContent='';}
      catch(e){if(box.open)message.textContent=e.message;else status(e.message,true);}
      finally{busy=false;}
    };
  }
  picker('worldImport','worldFile',async file=>{
    if(file.size>8<<20)throw Error('GeoJSON ≤ 8 MiB');
    await add(JSON.parse(await file.text()),file.name.replace(/\.(geo)?json$/i,'').slice(0,36));
  });
  action('worldExport',async()=>{
    const e=selected();
    const item={name:e.name,props:{...e.props,elementId:e.id},parts:[{...elementGeometry(e,overlay.state),at:[0,0,0]}]};
    const result=await view.exportModel('glb',e.id.replace(/[^\w-]/g,'_'),[item]);
    message.textContent=tr('已导出：')+result.name;
  });
  picker('worldGlb','worldAsset',async file=>{
    if(file.size>64<<20)throw Error('GLB ≤ 64 MiB');
    const target=selected(),before=overlay.state;
    const {mesh,size}=await readBlender(await file.arrayBuffer());
    const dims=size.map(v=>+v.toFixed(3)).join(' × ');
    if(!await ask(`${target?tr`回填至 ${target.name} · ${target.id}`:tr('未选中可编辑元素，将新增模型。')}\n${file.name} · ${dims} m`)){
      message.textContent='';return;
    }
    if(before!==overlay.state||target!==selected())throw Error(tr('项目已更改，请重试'));
    await create(file.name);
    const {state}=overlay;
    if(!view.blank()&&!state.unitKnown)throw Error(tr('请先校准模型单位'));
    if(Object.keys(state.meshes).length>=400||(!target&&state.elements.length>=elementLimit))throw Error(tr('模型容量已满'));
    const key=crypto.randomUUID(),id=target?.id??`GLB-${key}`;
    const at=target?.at??view.hit()??(view.blank()?[0,0,0]:view.siteBox().slice(0,3));
    const token=history.record(tr('导入 GLB'));
    try{
      overlay.addMesh(key,mesh);
      overlay.putElements([{id,name:target?.name??file.name.slice(0,80),at,kind:'mesh',mesh:key,tinted:false,
        size:size.map(v=>v*state.unit),props:{Blender:file.name.slice(0,200)}}]);
    }catch(e){delete state.meshes[key];history.discard(token);throw e;}
    overlay.choose(id);view.regrip();inspector.render();touch();focus([id]);
    status(`${file.name} · ${dims} m · ${tr('可撤销')}`);
  });
}
