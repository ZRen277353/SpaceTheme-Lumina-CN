/* This document runs on loopback in its own origin, outside Steam's UI. */
(() => {
    'use strict';
    const surface=document.getElementById('surface'), channel='spacetheme-wallpaper-v1';
    let config={muted:true,scale:100,blur:0,paused:true,useEngineSettings:true,adaptiveContrast:false}, activeId=null, item=null, instance=null, video=null, web=null, gen=0, engine=null, hostOrigin=null, webReady=null,cancelLoad=null;
    const state={phase:'idle',kind:null,id:null};
    const sampler=window.SpaceThemeWallpaperContrast?.create({getMedia:()=>video||surface.querySelector('.scene canvas'),getPreview:()=>item?.preview?new URL(item.preview,new URL(item.base,location.href)).href:null,onSample:sample=>{try{parent.postMessage({channel,type:'contrast-sample',id:activeId,sample},hostOrigin||'*');}catch{}}});
    const report=(type,detail)=>{state.phase=type;try{parent.postMessage({channel,type,detail,id:activeId},hostOrigin||'*');}catch{}};
    function cleanup(){
        sampler?.reset();
        if(cancelLoad){const cancel=cancelLoad;cancelLoad=null;cancel();}
        if(video){video.pause();video.removeAttribute('src');video.load();video=null;}
        if(instance){try{instance.destroy({releasePkgCache:true});}catch{}instance=null;}
        if(web){web.src='about:blank';web.remove();web=null;}webReady=null;item=null;surface.replaceChildren();
    }
    const webControl=data=>{if(web)web.contentWindow?.postMessage({source:'spacetheme-preview-host',...data},new URL(web.src).origin);};
    const effectiveProperties=()=>config.useEngineSettings?(item?.properties||{}):{};
    const volume=()=>config.muted?0:config.useEngineSettings&&typeof item?.engineVolume==='number'?item.engineVolume:1;
    function sync(){
        sampler?.configure(config.adaptiveContrast,config.paused);
        surface.style.filter=config.blur>0?'blur('+(config.blur*.4)+'px)':'';
        if(video){video.muted=config.muted;video.volume=volume();if(config.paused)video.pause();else video.play().catch(()=>{if(!video)return;video.muted=true;video.play().catch(()=>{});report('audio-blocked','浏览器暂时阻止声音播放，已保持静音。');});}
        if(instance){instance.setVolume(volume());if(config.paused)instance.pause();else instance.resume();}
        if(web){const s=config.scale/100;web.style.width=(s*100)+'%';web.style.height=(s*100)+'%';web.style.transform='scale('+(1/s)+')';webControl({paused:config.paused,muted:config.muted,volume:volume()});webControl({type:'properties',properties:Object.fromEntries(Object.entries(effectiveProperties()).map(([key,value])=>[key,{value}]))});}
    }
    async function loadEngine(enginePath){
        if(!engine)engine=(async()=>{
            const response=await fetch(new URL(enginePath,location.href));if(!response.ok)throw Error('无法读取本地 Scene 播放器');
            const source=SpaceThemeWallpaperCompat.patchEngine(await response.text()),url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
            try{await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src=url;script.onload=()=>{script.remove();resolve();};script.onerror=()=>{script.remove();reject(Error('Scene 播放器载入失败'));};document.head.append(script);});}finally{URL.revokeObjectURL(url);}
            return window.WebWallGL;
        })().catch(error=>{engine=null;throw error;});
        return engine;
    }
    async function load(id){
        const run=++gen;cleanup();activeId=id;state.id=id;report('loading');
        try{
            const response=await fetch(new URL('../catalog.json',location.href));if(!response.ok)throw Error('无法读取本地壁纸列表');const catalog=await response.json();if(run!==gen)return;
            const canonical=Object.hasOwn(catalog.aliases||{},id)?catalog.aliases[id]:id;
            item=catalog.items.find(p=>p.id===canonical);if(!item)throw Error('此壁纸已移动或删除，请刷新列表');state.kind=item.kind;
            const base=new URL(item.base,location.href);
            if(item.kind==='video'){
                const v=video=document.createElement('video');v.loop=true;v.muted=config.muted;v.defaultMuted=true;v.playsInline=true;v.preload='auto';v.disablePictureInPicture=true;surface.append(v);
                await new Promise((resolve,reject)=>{cancelLoad=()=>reject(Error("cancelled"));v.onloadeddata=resolve;v.onerror=()=>reject(Error('此视频格式无法解码'));v.src=new URL(item.entry,base).href;});
            }else if(item.kind==='web'){
                base.hostname='127.0.0.1';const f=web=document.createElement('iframe');f.title='网页壁纸';f.setAttribute('sandbox','allow-scripts allow-same-origin');f.setAttribute('allow','autoplay');f.referrerPolicy='no-referrer';f.src=new URL(item.entry,base).href;
                await new Promise((resolve,reject)=>{const timeout=setTimeout(()=>{if(run===gen)reject(Error('网页壁纸加载超时'));},25000);cancelLoad=()=>{clearTimeout(timeout);reject(Error('cancelled'));};webReady={resolve:()=>{clearTimeout(timeout);resolve();},reject:error=>{clearTimeout(timeout);reject(error);},run};surface.append(f);sync();});
            }else if(item.kind==='scene'){
                const W=await loadEngine(catalog.engine);if(run!==gen)return;const host=document.createElement('div');host.className='scene';surface.append(host);
                const mounted=await W.mount(host,{source:W.httpSource(base.href),fit:'cover',fps:30,renderDpr:(devicePixelRatio||1)*config.scale/100,volume:volume(),properties:effectiveProperties(),autoplay:!config.paused,webSandbox:'strict'});
                if(run!==gen){mounted.destroy({releasePkgCache:true});return;}instance=mounted;
                instance.on('error',error=>{if(run===gen){cleanup();report('error',String(error?.message||error));}});
            }else throw Error('不支持此类壁纸');
            if(run!==gen)return;cancelLoad=null;sync();report('ready',{kind:item.kind});sampler?.sampleNow();
        }catch(error){if(run===gen){cleanup();report('error',String(error?.message||error));}}
    }
    addEventListener('message',event=>{
        const data=event.data;
        if(web&&event.source===web.contentWindow&&event.origin===new URL(web.src).origin&&data?.source==='spacetheme-wallpaper-preview'){
            if(data.type==='ready'){const ready=webReady;webReady=null;ready?.resolve();sync();}else if(data.type==='error'){if(webReady)webReady.reject(Error(String(data.detail)));else{cleanup();report('error',String(data.detail));}}return;
        }
        if(event.source!==parent||data?.channel!==channel||(hostOrigin&&event.origin!==hostOrigin))return;hostOrigin=event.origin;
        if(data.type==='pointer'){
            const u=Number(data.u),v=Number(data.v);if(!Number.isFinite(u)||!Number.isFinite(v))return;
            if(u<0||u>1||v<0||v>1){instance?.pointerLeave();return;}
            instance?.pushPointer(u,v,0);webControl({type:'pointer',u,v});return;
        }
        if(data.type==='settings'){
            const priorScale=config.scale;
            config={muted:data.muted!==false,scale:Math.min(150,Math.max(25,Number(data.scale)||100)),blur:Math.min(100,Math.max(0,Number(data.blur)||0)),paused:!!data.paused,useEngineSettings:data.useEngineSettings!==false,adaptiveContrast:data.adaptiveContrast===true};
            if(data.id!==activeId||data.reload===true){void load(String(data.id));return;}
            if(instance&&priorScale!==config.scale)instance.setRenderDpr((devicePixelRatio||1)*config.scale/100);sync();
        }
    });
    addEventListener('pagehide',()=>{++gen;cleanup();sampler?.destroy();},{once:true});
    window.__spaceWallpaperPlayer=()=>({...state,paused:config.paused,muted:config.muted,scale:config.scale,blur:config.blur,contrast:sampler?.getState(),properties:instance?.getProperties?.()||effectiveProperties(),savedPropertyCount:config.useEngineSettings?item?.savedPropertyCount||0:0,video:video?{muted:video.muted,time:video.currentTime,paused:video.paused}:null,scene:instance?{stats:instance.stats,info:instance.info}:null});
    report('host-ready');
})();
