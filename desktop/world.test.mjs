import test from 'node:test';
import assert from 'node:assert/strict';
import {applyCity,cityRows,geographic,registration,toModel} from './world.mjs';
import {project} from './sensors.mjs';
import {element,elementGeometry} from './elements.mjs';

test('Victoria Harbour and HK80 layers coincide in a rotated millimetre BIM',()=>{
  const frame=registration({anchor:[114.165,22.29,7],at:[10,20,30],angle:90});
  const [e,n]=frame.anchor;
  assert.ok(Math.hypot(e-835026.36,n-816735.49)<.1);
  assert.deepEqual(toModel([e+3,n+2,8],'2326',frame,1000).map(Math.round),[-1990,3020,1030]);
  assert.ok(Math.abs(geographic(frame)[0]-114.165)<1e-6);
  const collection={type:'FeatureCollection',features:[{type:'Feature',geometry:{type:'Polygon',
    coordinates:[[[e,n],[e+2,n],[e+2,n+5],[e,n]]]},properties:{base:7,height:9}}]};
  const options={crs:'2326',frame,unit:1000,source:'BIM'};
  const [item]=cityRows(collection,options);
  assert.deepEqual(item.size.map(Math.round),[5000,2000,9000]);
  assert.equal(item.at[2],30);
  collection.features[0].geometry.coordinates.push([]);
  assert.throws(()=>cityRows(collection,options));
  assert.throws(()=>registration({anchor:[22,114,7]}));
});

test('harbour is editable, reloadable, and duplicate import cannot overwrite work',()=>{
  const state=project({unitKnown:true});
  const env={view:{blank:()=>false},history:{record:()=>1},overlay:{state,putElements(rows){state.elements=rows;},setMovers(rows){state.movers=rows;}}};
  assert.throws(()=>applyCity(env),/BIM/);
  applyCity(env,{frame:registration()});
  const copy=project(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(copy.geo,state.geo);
  assert.equal(copy.movers.find(m=>m.shape==='ship').path.length,4);
  assert.ok(copy.elements.some(e=>e.name.includes('中银')));
  for(const e of copy.elements){
    const g=elementGeometry(e,copy);
    assert.ok(g.i.length&&g.v.every(Number.isFinite)&&e.assumed,e.name);
  }
  assert.throws(()=>applyCity(env),/HK-DEMO/);
  const old=copy.elements.find(e=>e.kind==='building');
  const replacement=element({id:old.id,kind:'mesh',mesh:'glb',tinted:false,size:[1,2,3]},old);
  assert.equal(replacement.outline,undefined);
  assert.deepEqual(replacement.props,old.props);
  assert.deepEqual(replacement.at,old.at);
  assert.equal(element(replacement).tinted,false);
});
