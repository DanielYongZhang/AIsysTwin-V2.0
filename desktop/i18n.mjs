import catalog from './translations.mjs';

const supported=['zh-CN','zh-TW','en'];
const key='aisystwin-language';
let stored;
try{stored=localStorage.getItem(key);}catch{}
export let language=[new URLSearchParams(globalThis.location?.search).get('lang'),
  globalThis.aisysLanguage,stored].find(v=>supported.includes(v))??'zh-CN';

// Only source literals are translated. Interpolated names, paths, etc. never enter the lookup.
export function tr(source,...args){
  const id=Array.isArray(source)?source.reduce((s,x,i)=>s+`{${i-1}}`+x):source;
  const label=catalog[id]?.[supported.indexOf(language)-1]??id;
  return args.length?label.replace(/\{(\d+)\}/g,(_,n)=>String(args[n])):label;
}

const listeners=[];
export function onLanguage(fn){listeners.push(fn);}

// Bind only pristine, application-owned templates, before any project data is rendered.
export function bindTemplate(root){
  if(!root.ownerDocument)return;
  const bindings=[];
  function bind(value,set){
    const id=value?.trim();
    if(id&&Object.hasOwn(catalog,id))bindings.push(()=>set(value.replace(id,()=>tr(id))));
  }
  for(const el of root.querySelectorAll('*')){
    if(el.matches('script,style,#language option'))continue;
    for(const child of el.childNodes)if(child.nodeType===3)bind(child.data,text=>child.data=text);
    for(const attr of ['title','placeholder','aria-label']){
      const value=el.getAttribute(attr);
      bind(value,text=>el.setAttribute(attr,text));
    }
  }
  const refresh=()=>bindings.forEach(fn=>fn());
  refresh();onLanguage(refresh);
}

export function mountLanguage(send){
  const picker=document.getElementById('language');
  document.documentElement.lang=picker.value=language;
  bindTemplate(document.body);
  picker.onchange=()=>{
    if(!supported.includes(picker.value))return;
    document.documentElement.lang=language=picker.value;
    try{localStorage.setItem(key,language);}catch{}
    send('language',{language});
    for(const fn of listeners)fn();
  };
}
