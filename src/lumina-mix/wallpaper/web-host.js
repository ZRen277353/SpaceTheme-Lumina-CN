(()=>{
'use strict';
const send=(type,detail)=>{try{parent.postMessage({source:'spacetheme-wallpaper-preview',type,detail},'http://localhost:'+location.port);}catch{}};
const nativeRaf=window.requestAnimationFrame.bind(window), nativeCancel=window.cancelAnimationFrame.bind(window);
let muted=true,volume=1,pendingProperties={};
let stopped=false, frameId=0, nextId=1, last=0, listener=null, props=null, audioListener=null;
let queue=new Map();
function schedule(){if(!frameId&&!stopped&&queue.size)frameId=nativeRaf(tick);}
function tick(t){frameId=0;if(stopped)return;if(t-last>=1000/30-0.5){last=t;const due=queue;queue=new Map();for(const cb of due.values())try{cb(t);}catch(e){send('error',String(e.message||e));}}schedule();}
window.requestAnimationFrame=cb=>{const id=nextId++;queue.set(id,cb);schedule();return id;};
window.cancelAnimationFrame=id=>queue.delete(id);
const invoke=(key,arg)=>{try{if(typeof listener?.[key]==='function')listener[key].call(listener,arg);}catch(e){send('error',String(e.message||e));}};
function apply(){if(!listener||!props)return;invoke('applyGeneralProperties',{fps:30,audioprocessing:false});invoke('applyUserProperties',props);invoke('setPaused',stopped);}
Object.defineProperty(window,'wallpaperPropertyListener',{configurable:true,get:()=>listener,set:v=>{listener=v;queueMicrotask(apply);}});
window.wallpaperRegisterAudioListener=cb=>{audioListener=typeof cb==='function'?cb:null;};
window.wallpaperPluginListener={onPluginLoaded:()=>{}};
window.wallpaperMediaIntegration={PLAYBACK_STOPPED:0,PLAYBACK_PLAYING:1,PLAYBACK_PAUSED:2};
for(const name of ['Properties','Playback','Timeline','Thumbnail','Status'])window['wallpaperRegisterMedia'+name+'Listener']=()=>{};
const silent=new Array(128).fill(0);let audioRaf=0,lastAudio=0;
function audioTick(t){audioRaf=0;if(stopped)return;if(audioListener&&t-lastAudio>33){lastAudio=t;try{audioListener(silent);}catch(e){send('error',String(e.message||e));}}audioRaf=nativeRaf(audioTick);}
function setPaused(off){stopped=!!off;invoke('setPaused',stopped);for(const a of document.getAnimations())try{if(stopped)a.pause();else a.play();}catch{}if(stopped){nativeCancel(frameId);frameId=0;nativeCancel(audioRaf);audioRaf=0;}else{schedule();if(!audioRaf)audioRaf=nativeRaf(audioTick);}}
addEventListener('message',e=>{if(e.source!==parent||e.origin!=='http://localhost:'+location.port||e.data?.source!=='spacetheme-preview-host')return;if(e.data.type==='pointer'){const x=Math.min(innerWidth-1,Math.max(0,Number(e.data.u)*innerWidth)),y=Math.min(innerHeight-1,Math.max(0,Number(e.data.v)*innerHeight));const target=document.elementFromPoint(x,y)||document.body;if(target&&Number.isFinite(x)&&Number.isFinite(y)){target.dispatchEvent(new MouseEvent('mousemove',{bubbles:true,clientX:x,clientY:y}));if(window.PointerEvent)target.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:x,clientY:y,pointerType:'mouse'}));}return;}if(e.data.type==='properties'){Object.assign(pendingProperties,e.data.properties||{});mergeProperties();}else{if(typeof e.data.muted==='boolean')muted=e.data.muted;if(Number.isFinite(e.data.volume))volume=Math.max(0,Math.min(1,e.data.volume));mute();setPaused(e.data.paused);}});
addEventListener('error',e=>send('error',String(e.message||'网页脚本错误')));
addEventListener('unhandledrejection',e=>send('error',String(e.reason?.message||e.reason)));
function mute(){for(const media of document.querySelectorAll('video,audio')){media.muted=muted;media.volume=muted?0:volume;}}
new MutationObserver(mute).observe(document.documentElement,{childList:true,subtree:true});
function mergeProperties(){if(!props)return;const changes={};for(const [key,v]of Object.entries(pendingProperties))if(Object.hasOwn(props,key)&&v&&Object.hasOwn(v,'value'))changes[key]=props[key]={value:v.value};if(Object.keys(changes).length)invoke('applyUserProperties',changes);}
fetch(new URL('project.json',location.href)).then(r=>{if(!r.ok)throw Error('project.json unavailable');return r.json();}).then(p=>{props={};for(const [k,v]of Object.entries(p.general?.properties||{}).sort((a,b)=>a[0].localeCompare(b[0])))if(v&&Object.hasOwn(v,'value'))props[k]={value:v.type==='bool'?(v.value===true||v.value===1||String(v.value).toLowerCase()==='true'):v.type==='slider'?Number(v.value):v.value};mergeProperties();apply();send('properties','ok');}).catch(e=>send('error',e.message));
window.__spaceWebPreview=()=>({stopped,queued:queue.size,frameId,properties:props?Object.keys(props):null,values:props?JSON.parse(JSON.stringify(props)):null,animations:document.getAnimations().map(a=>({time:a.currentTime,state:a.playState})),hasFocus:document.hasFocus(),hidden:document.hidden});
function ready(){mute();apply();send('ready',{title:document.title});if(!audioRaf)audioRaf=nativeRaf(audioTick);}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
})();
