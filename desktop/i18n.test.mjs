import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import catalog from './translations.mjs';
import {command,normalizeCommand} from './model.mjs';
import {labels} from './tools.mjs';
import {types} from './devices.mjs';
import {kinds} from './elements.mjs';
import {library} from './library.mjs';

test('both translations cover static labels, model palettes, tools and template arguments',async()=>{
  const html=await readFile(new URL('./window.html',import.meta.url),'utf8');
  const keys=[...Object.values(labels),...Object.values(kinds),...Object.values({...types,...library}).map(x=>x.name)];
  for(const m of html.replace(/<select id="language".*?<\/select>/,'').matchAll(/>([^<>]+)<|(?:title|placeholder|aria-label)="([^"]+)"/g)){
    const key=(m[1]||m[2]).trim();
    if(/\p{Script=Han}/u.test(key))keys.push(key);
  }
  for(const key of keys)assert.ok(catalog[key],key);
  const slots=s=>s.match(/\{\d+\}/g)?.sort();
  for(const [key,pair] of Object.entries(catalog)){
    assert.equal(pair.length,2,key);
    for(const value of pair){
      assert.ok(value?.trim(),key);
      assert.deepEqual(slots(value),slots(key),key);
    }
  }
});

test('commands are independent of button labels and display language',()=>{
  assert.deepEqual(command('move x -2.5',{x:3}),command('沿 X 移動 -2.5',{x:3}));
  assert.deepEqual(command('set blue'),command('改為藍色'));
  assert.deepEqual(command('hide'),command('隱藏'));
  assert.equal(normalizeCommand('單獨查看'),'单独查看');
  assert.equal(normalizeCommand('please hide the boiler'),'please hide the boiler');
});

test('translate source keys, not interpolated names and special characters',async()=>{
  globalThis.aisysLanguage='en';
  try{
    const {tr}=await import('./i18n.mjs?test=en');
    const name='打开模型 {1} $& <b>删除</b>';
    assert.equal(tr`编辑 ${name}`,`Edit ${name}`);
    assert.equal(tr`依次点击${'Wall'}的${'corners'} · 双击或回车完成 · Esc 取消`,
      'Click the corners of the Wall · Double-click or Enter to finish · Esc to cancel');
  }finally{delete globalThis.aisysLanguage;}
});
