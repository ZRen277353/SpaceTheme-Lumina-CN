/* Local settings + isolated wallpaper host. Aurora does no library/renderer work. */
(() => {
    'use strict';
    if(window.SpaceThemeBackground)return;
    const html=document.documentElement,isMain=html.classList.contains('MillenniumWindow_MainSteamWindow');
    if(!isMain)return;
    const KEY='spacetheme.wallpaper.v1',CHANNEL='spacetheme-wallpaper-v1',defaults={mode:'aurora',id:null,muted:true,scale:100,blur:0};
    const ownScript=/\/lumina-mix\/background\.js(?:\?|$)/;
    const candidate=document.currentScript?.src;
    const script=(candidate&&ownScript.test(candidate)?candidate:null)||[...document.scripts].find(s=>ownScript.test(s.src))?.src;
    const sheet=[...document.querySelectorAll('link[href]')].map(link=>link.href).find(href=>href.includes('/src/lumina-mix/'));
    const sheetBase=sheet?.match(/^(.*\/src\/lumina-mix\/)/)?.[1];
    const assetBase=script?new URL('.',script):sheetBase?new URL(sheetBase):null;
    const normalize=value=>({mode:value?.mode==='wallpaper'?'wallpaper':'aurora',id:typeof value?.id==='string'&&value.id.length<160?value.id:null,muted:value?.muted!==false,scale:Math.min(150,Math.max(25,Number(value?.scale)||100)),blur:Math.min(100,Math.max(0,Number(value?.blur)||0))});
    const read=()=>{try{return normalize(JSON.parse(localStorage.getItem(KEY)));}catch{return {...defaults};}};
    let settings=read(),bridge=null,connecting=null,catalog=null,frame=null,live=false,attempt=0,status='默认使用极光',pointerRaf=0,pointer=null,controllerObserver=null,loadTimer=0;
    let bus=null;try{bus=new BroadcastChannel(CHANNEL);}catch{}
    const panels=new Map(),listeners=new Set(),notify=()=>{for(const callback of listeners)callback();};
    const fetchJson=async(url,timeout=5000)=>{const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),timeout);try{const response=await fetch(url,{signal:abort.signal,cache:'no-store',credentials:'omit'});if(!response.ok)throw Error('本地服务未响应');return await response.json();}finally{clearTimeout(timer);}};
    const parse=value=>typeof value==='string'?JSON.parse(value):value;
    function validBridge(value){try{const u=new URL(value.base);return u.protocol==='http:'&&u.hostname==='localhost'&&Number(u.port)>=49200&&Number(u.port)<49240&&/^\/[a-f0-9]{48}\/$/.test(u.pathname)?value:null;}catch{return null;}}
    const ipc=async(retry=false)=>{
        let M=window.Millennium;try{M ||= window.opener?.Millennium;}catch{}
        if(typeof M?.callServerMethod!=='function')return null;
        const response=await Promise.race([M.callServerMethod('spacetheme-wallpapers','Status',{retry}),new Promise((_,reject)=>setTimeout(()=>reject(Error('本地服务响应超时')),3500))]);return parse(response);
    };
    async function connection(){
        if(bridge)return bridge;if(connecting)return connecting;
        connecting=(async()=>{
            let result=null;try{result=await ipc();}catch{}
            for(let i=0;result?.starting&&i<24;i++){await new Promise(resolve=>setTimeout(resolve,200));try{result=await ipc();}catch{break;}}
            if(!validBridge(result)&&assetBase){try{result=await fetchJson(new URL('vendor/wallpaper-connection.json',assetBase));}catch{}}
            if(!validBridge(result))throw Error('背景服务尚未就绪。若插件列表里没有“SpaceTheme 背景服务”，请在完整源码工作区运行 Install-WallpaperService.ps1 -StartNow 安装；已经安装时请确认插件已启用，然后刷新列表。');
            try{const health=await fetchJson(result.base+'health',2000);if(health.service!=='spacetheme-wallpapers')throw Error();}
            catch{try{result=await ipc(true);for(let i=0;result?.starting&&i<24;i++){await new Promise(resolve=>setTimeout(resolve,200));result=await ipc();}if(!validBridge(result))throw Error();const health=await fetchJson(result.base+'health',2000);if(health.service!=='spacetheme-wallpapers')throw Error();}catch{throw Error('本地背景服务已停止。重新启动 Steam 后会恢复，也可以运行安装脚本启动服务。');}}
            bridge=result;return bridge;
        })().finally(()=>{connecting=null;});return connecting;
    }
    async function library(refresh=false){const conn=await connection();if(!catalog||refresh)catalog=await fetchJson(conn.base+'catalog.json'+(refresh?'?refresh=1':''));return {catalog,base:conn.base};}
    const setBackdrop=mode=>{if(!isMain)return;if(html.style.getPropertyValue('--lm-backdrop-mode')!==mode){html.style.setProperty('--lm-backdrop-mode',mode);window.dispatchEvent(new Event('lm-wall-change'));}};
    const paused=()=>document.hidden||!document.hasFocus();
    function postSettings(force=false){if(!frame||!bridge)return;if(frame.dataset.wallpaperId!==settings.id||force===true){frame.dataset.wallpaperId=settings.id;clearTimeout(loadTimer);loadTimer=setTimeout(()=>{live=false;html.removeAttribute('data-st-wallpaper');setBackdrop('aurora');status='此壁纸加载超时，已显示极光。可以重新选择壁纸重试。';notify();},32000);}frame.contentWindow?.postMessage({channel:CHANNEL,type:'settings',...settings,reload:force===true,paused:paused()},new URL(bridge.base).origin);}
    function removeFrame(){clearTimeout(loadTimer);live=false;if(frame){frame.remove();frame=null;}html.removeAttribute('data-st-wallpaper');}
    async function apply(force=false){
        const run=++attempt;
        if(!isMain){notify();return;}
        if(settings.mode==='aurora'||!settings.id){removeFrame();setBackdrop('aurora');status='正在使用极光';notify();return;}
        if(frame?.isConnected){postSettings(force);notify();return;}
        const host=document.querySelector('.sVA9AvgOey4-');if(!host){status='等待 Steam 主窗口';notify();return;}
        status='正在连接本地背景服务…';notify();
        try{
            const conn=await connection();if(run!==attempt)return;
            frame=document.createElement('iframe');frame.className='st-wallpaper-layer';frame.title='动态背景';frame.setAttribute('sandbox','allow-scripts allow-same-origin');frame.setAttribute('allow','autoplay');frame.referrerPolicy='no-referrer';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;
            frame.src=conn.base+'0/player.html';frame.onload=postSettings;host.prepend(frame);notify();
        }catch(error){if(run===attempt){status=error.message;removeFrame();setBackdrop('aurora');notify();}}
    }
    function update(patch,remote=false){const force=!remote&&Object.hasOwn(patch,'id');settings=normalize({...settings,...patch});try{localStorage.setItem(KEY,JSON.stringify(settings));}catch{}if(!remote)bus?.postMessage({settings});void apply(force);notify();}
    window.SpaceThemeBackground={getSettings:()=>({...settings}),update,library,getStatus:()=>status};
    bus?.addEventListener('message',event=>{if(event.data?.settings)update(event.data.settings,true);});
    addEventListener('storage',event=>{if(event.key===KEY){settings=read();void apply();notify();}});
    addEventListener('message',event=>{
        if(!frame||event.source!==frame.contentWindow||!bridge||event.origin!==new URL(bridge.base).origin||event.data?.channel!==CHANNEL)return;
        const data=event.data;if(data.type==='host-ready'){postSettings();return;}if(data.id!==settings.id)return;
        if(data.type==='ready'){clearTimeout(loadTimer);live=true;html.setAttribute('data-st-wallpaper','ready');setBackdrop('spacetheme-wallpaper');status='本地壁纸正在使用';}
        else if(data.type==='loading'){live=false;html.removeAttribute('data-st-wallpaper');setBackdrop('aurora');status='正在加载所选壁纸…';}
        else if(data.type==='error'){clearTimeout(loadTimer);live=false;html.removeAttribute('data-st-wallpaper');setBackdrop('aurora');status='此壁纸未能播放，已显示极光。'+String(data.detail||'').slice(0,180);}
        else if(data.type==='audio-blocked'){status=String(data.detail);}notify();
    });
    if(isMain){
        document.addEventListener('pointermove',event=>{if(!live||!frame)return;pointer={x:event.clientX,y:event.clientY};if(!pointerRaf)pointerRaf=requestAnimationFrame(()=>{pointerRaf=0;if(!frame||!pointer||!live)return;const r=frame.getBoundingClientRect();if(r.width&&r.height)frame.contentWindow?.postMessage({channel:CHANNEL,type:'pointer',u:(pointer.x-r.left)/r.width,v:(pointer.y-r.top)/r.height},new URL(bridge.base).origin);});},{capture:true,passive:true});
        for(const name of ['focus','blur'])addEventListener(name,postSettings);document.addEventListener('visibilitychange',postSettings);
    }
    const el=(tag,className,text)=>{const node=document.createElement(tag);if(className)node.className=className;if(text!=null)node.textContent=text;return node;};
    function mountSettings(row){
        if(row.dataset.stBackgroundMounted)return;row.dataset.stBackgroundMounted='1';
        let owner=window.SpaceThemeBackground;try{owner=window.opener?.SpaceThemeBackground||owner;}catch{}
        const page=el('section','st-background-page');page.setAttribute('aria-label','背景设置');row.after(page);
        const header=el('div','st-bg-header'),intro=el('div');intro.append(el('h2','', '背景设置'),el('p','st-bg-help','使用极光，或直接播放 Steam 已下载的 Wallpaper Engine 壁纸。'));header.append(intro);page.append(header);
        const choices=el('div','st-bg-modes'),aurora=el('button','','极光'),wallpaper=el('button','','本地壁纸');aurora.type=wallpaper.type='button';choices.append(aurora,wallpaper);page.append(choices);
        const controls=el('div','st-bg-controls');
        function check(label,key){const line=el('label','st-bg-control'),name=el('span','',label),input=el('input');input.type='checkbox';input.dataset.setting=key;input.onchange=()=>owner.update({[key]:input.checked});line.append(name,input);controls.append(line);return input;}
        function slider(label,key,min,max,step){const line=el('label','st-bg-control'),name=el('span','',label),group=el('span','st-bg-range'),input=el('input'),output=el('output');input.type='range';input.min=min;input.max=max;input.step=step;input.dataset.setting=key;input.oninput=()=>{output.value=input.value+'%';owner.update({[key]:Number(input.value)});};group.append(input,output);line.append(name,group);controls.append(line);return {input,output};}
        const mute=check('壁纸静音','muted'),scale=slider('渲染比例','scale',25,150,5),blur=slider('壁纸模糊度','blur',0,100,1);page.append(controls);
        page.append(el('p','st-bg-help','默认：极光 · 静音开启 · 渲染比例 100% · 模糊度 0%。渲染比例作用于 Scene 和网页画布。'));
        const current=el('p','st-bg-status');current.setAttribute('role','status');page.append(current);
        const tools=el('div','st-bg-tools'),search=el('input'),kind=el('select'),refresh=el('button','','刷新列表');search.type='search';search.placeholder='搜索已下载的壁纸';search.setAttribute('aria-label','搜索壁纸');kind.setAttribute('aria-label','壁纸类型');
        for(const [value,text]of [['all','全部类型'],['scene','Scene 场景'],['web','网页壁纸'],['video','视频壁纸']]){const option=el('option','',text);option.value=value;kind.append(option);}refresh.type='button';tools.append(search,kind,refresh);page.append(tools);
        const grid=el('div','st-bg-grid'),empty=el('p','st-bg-help','正在识别本机壁纸…');page.append(grid,empty);let entries=[],base='',loading=false,poll=0;
        const labels={scene:'Scene',web:'网页',video:'视频'};
        function render(){
            grid.replaceChildren();const q=search.value.trim().toLowerCase(),s=owner.getSettings(),filtered=entries.filter(p=>(kind.value==='all'||p.kind===kind.value)&&p.title.toLowerCase().includes(q));
            for(const item of filtered){const card=el('button','st-bg-card');card.type='button';card.dataset.wallpaperId=item.id;card.setAttribute('aria-pressed',String(s.mode==='wallpaper'&&s.id===item.id));
                const thumb=el('div','st-bg-thumb');if(item.preview){const image=el('img');image.alt='';image.loading='lazy';image.decoding='async';image.src=new URL(item.preview,new URL(item.base,base+'0/player.html')).href;image.onerror=()=>image.remove();thumb.append(image);}thumb.append(el('span','st-bg-kind',labels[item.kind]));card.append(thumb,el('span','st-bg-title',item.title||'未命名壁纸'));card.onclick=()=>owner.update({mode:'wallpaper',id:item.id});grid.append(card);}
            empty.hidden=filtered.length>0;empty.textContent=entries.length?'没有符合搜索条件的壁纸。':'没有找到可播放的本地壁纸。请先在 Steam 中下载 Wallpaper Engine 壁纸，然后刷新。';
        }
        function sync(){if(!page.isConnected){listeners.delete(sync);clearTimeout(poll);return;}const s=owner.getSettings();aurora.setAttribute('aria-pressed',String(s.mode==='aurora'));wallpaper.setAttribute('aria-pressed',String(s.mode==='wallpaper'));mute.checked=s.muted;for(const [key,control]of [['scale',scale],['blur',blur]]){control.input.value=s[key];control.output.value=s[key]+'%';}current.textContent=owner.getStatus();for(const card of grid.children)card.setAttribute('aria-pressed',String(s.mode==='wallpaper'&&card.dataset.wallpaperId===s.id));}
        async function refreshList(force=false){if(loading)return;loading=true;refresh.disabled=true;try{const result=await owner.library(force);if(!page.isConnected)return;entries=result.catalog.items;base=result.base;render();}catch(error){empty.hidden=false;empty.textContent=error.message;}finally{loading=false;refresh.disabled=false;}}
        aurora.onclick=()=>owner.update({mode:'aurora'});wallpaper.onclick=()=>{const s=owner.getSettings();if(s.id)owner.update({mode:'wallpaper'});else{search.focus();empty.hidden=entries.length>0;current.textContent='在下方选择一张壁纸即可启用。';}};
        search.oninput=render;kind.onchange=render;refresh.onclick=()=>{bridge=null;catalog=null;void refreshList(true);};listeners.add(sync);sync();void refreshList();
        function pollList(){if(!page.isConnected)return;if(!document.hidden&&page.getClientRects().length)void refreshList(true);poll=setTimeout(pollList,30000);}poll=setTimeout(pollList,30000);panels.set(page,()=>{listeners.delete(sync);clearTimeout(poll);});
    }
    let settingsRaf=0;const added=new Set();
    function scan(){
        settingsRaf=0;
        for(const node of added){if(!node.isConnected||node.closest?.('.st-background-page'))continue;if(node.matches?.('[data-condition="Background settings"]'))mountSettings(node);else for(const row of node.querySelectorAll?.('[data-condition="Background settings"]')||[])mountSettings(row);}added.clear();
        for(const [page,dispose]of panels)if(!page.isConnected){dispose();panels.delete(page);}
        if(settings.mode==='wallpaper'&&(!frame||!frame.isConnected)&&status==='等待 Steam 主窗口'&&document.querySelector('.sVA9AvgOey4-'))void apply();
    }
    function start(){
        controllerObserver=new MutationObserver(records=>{for(const record of records){if(record.target.closest?.('.st-background-page'))continue;for(const node of record.addedNodes)if(node.nodeType===1)added.add(node);}if((added.size||panels.size)&&!settingsRaf)settingsRaf=requestAnimationFrame(scan);});controllerObserver.observe(document.body,{childList:true,subtree:true});added.add(document.body);scan();void apply();
    }
    addEventListener('pagehide',()=>{++attempt;controllerObserver?.disconnect();for(const dispose of panels.values())dispose();panels.clear();cancelAnimationFrame(settingsRaf);cancelAnimationFrame(pointerRaf);removeFrame();bus?.close();},{once:true});
    if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
