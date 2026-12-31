/* Local settings, playlist scheduling and isolated cross-fading wallpaper hosts. */
(() => {
    'use strict';
    if (window.SpaceThemeBackground) return;
    const html = document.documentElement;
    if (!html.classList.contains('MillenniumWindow_MainSteamWindow')) return;
    const KEY = 'spacetheme.wallpaper.v1', RUNTIME_KEY = KEY + '.rotation', CHANNEL = 'spacetheme-wallpaper-v1';
    const number = (v, fallback, min, max) => Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : fallback;
    const validId = v => typeof v === 'string' && v.length > 0 && v.length < 160;
    function normalize(value = {}) {
        value ||= {};
        const lists = Array.isArray(value.playlists) ? value.playlists.slice(0, 20).filter(p => p && validId(p.id)).map(p => ({id:p.id, name:String(p.name || '未命名列表').slice(0,60), items:[...new Set((Array.isArray(p.items) ? p.items : []).filter(validId))].slice(0,200)})) : [];
        if (!lists.length) lists.push({id:'default', name:'我的播放列表', items:[]});
        const min = number(value.randomMinSeconds,60,10,86400), max = number(value.randomMaxSeconds,600,10,86400);
        return {mode:value.mode === 'wallpaper' ? 'wallpaper' : 'aurora', id:validId(value.id) ? value.id : null,
            muted:value.muted !== false, playWhenInactive:value.playWhenInactive === true, adaptiveContrast:value.adaptiveContrast === true, scale:number(value.scale,100,25,150), blur:number(value.blur,0,0,100),
            useEngineSettings:value.useEngineSettings !== false, transitionMs:number(value.transitionMs,1200,0,5000),
            playlists:lists, activePlaylist:lists.some(p=>p.id === value.activePlaylist) ? value.activePlaylist : lists[0].id,
            order:value.order === 'sequential' ? 'sequential' : 'random', rotation:['fixed','random','startup'].includes(value.rotation) ? value.rotation : 'off',
            intervalSeconds:number(value.intervalSeconds,300,10,86400), randomMinSeconds:Math.min(min,max), randomMaxSeconds:Math.max(min,max)};
    }
    const ownScript = /\/lumina-mix\/background\.js(?:\?|$)/;
    const script = [document.currentScript, ...document.scripts].find(s=>s?.src && ownScript.test(s.src))?.src;
    const sheet = [...document.querySelectorAll('link[href]')].map(n=>n.href).find(v=>v.includes('/src/lumina-mix/'));
    const assetBase = script ? new URL('.',script) : sheet ? new URL(sheet.match(/^(.*\/src\/lumina-mix\/)/)[1]) : null;
    const read = () => {try {return normalize(JSON.parse(localStorage.getItem(KEY)));} catch {return normalize();}};
    let settings = read(), bridge = null, connecting = null, catalog = null, catalogRequest = null;
    let active = null, incoming = null, outgoing = null, generation = 0, status = '默认使用极光', pointer = null, pointerRaf = 0, disposed = false;
    let rotationTimer = 0, planning = false, planAgain = false, controllerObserver = null, settingsRaf = 0;
    let runtime = {}; try {runtime = JSON.parse(localStorage.getItem(RUNTIME_KEY)) || {};} catch {}
    let bus = null; try {bus = new BroadcastChannel(CHANNEL);} catch {}
    const panels = new Map(), listeners = new Set(), added = new Set();
    const notify = () => {for (const callback of listeners) callback();};
    const saveRuntime = () => {try {localStorage.setItem(RUNTIME_KEY,JSON.stringify(runtime));} catch {}};
    const cloneSettings = () => JSON.parse(JSON.stringify(settings));
    const currentList = () => settings.playlists.find(p=>p.id === settings.activePlaylist) || settings.playlists[0];
    const fetchJson = async (url,timeout=5000) => {
        const abort = new AbortController(), timer = setTimeout(()=>abort.abort(),timeout);
        try {const response = await fetch(url,{signal:abort.signal,cache:'no-store',credentials:'omit'}); if (!response.ok) throw Error('本地服务未响应'); return await response.json();}
        finally {clearTimeout(timer);}
    };
    function validBridge(value) {
        try {const u = new URL(value.base); return u.protocol === 'http:' && u.hostname === 'localhost' && Number(u.port) >= 49200 && Number(u.port) < 49240 && /^\/[a-f0-9]{48}\/$/.test(u.pathname) ? value : null;} catch {return null;}
    }
    async function ipc(retry=false) {
        let M = window.Millennium; try {M ||= window.opener?.Millennium;} catch {}
        if (typeof M?.callServerMethod !== 'function') return null;
        const result = await Promise.race([M.callServerMethod('spacetheme-wallpapers','Status',{retry}),new Promise((_,reject)=>setTimeout(()=>reject(Error('本地服务响应超时')),3500))]);
        return typeof result === 'string' ? JSON.parse(result) : result;
    }
    async function connection() {
        if (bridge) return bridge;
        if (connecting) return connecting;
        connecting = (async () => {
            // A healthy manifest avoids waiting on an IPC backend not yet loaded this session.
            let result = null;
            if (assetBase) {try {result = await fetchJson(new URL('vendor/wallpaper-connection.json',assetBase),1500); if (!validBridge(result) || (await fetchJson(result.base+'health',1500)).service !== 'spacetheme-wallpapers') result = null;} catch {result=null;}}
            if (!result) {
                try {result = await ipc(); for (let i=0;result?.starting && i<30;i++) {await new Promise(resolve=>setTimeout(resolve,200)); result=await ipc();}
                    if (validBridge(result)) {try {if ((await fetchJson(result.base+'health',1500)).service !== 'spacetheme-wallpapers') result=null;} catch {result=await ipc(true); for(let i=0;result?.starting&&i<30;i++){await new Promise(resolve=>setTimeout(resolve,200));result=await ipc();}}}
                } catch {result=null;}
            }
            if (!validBridge(result)) throw Error('背景服务尚未就绪。若插件列表没有“SpaceTheme 背景服务”，请从完整源码工作区运行 Install-WallpaperService.ps1 -StartNow 安装，然后刷新列表。');
            if ((await fetchJson(result.base+'health',2000)).service !== 'spacetheme-wallpapers') throw Error('本地背景服务已停止，请重新启动背景服务。');
            bridge=result; return bridge;
        })().finally(()=>{connecting=null;});
        return connecting;
    }
    async function library(refresh=false) {
        const conn = await connection();
        if ((!catalog || refresh) && !catalogRequest) catalogRequest = fetchJson(conn.base+'catalog.json'+(refresh?'?refresh=1':'')).then(value=>(catalog=value)).finally(()=>{catalogRequest=null;});
        if (catalogRequest) await catalogRequest;
        const ids=new Set((catalog?.items||[]).map(item=>item.id)),aliases=catalog?.aliases||{};
        const canonical=id=>Object.hasOwn(aliases,id)&&ids.has(aliases[id])?aliases[id]:id;
        const id=canonical(settings.id),playlists=settings.playlists.map(list=>({...list,items:[...new Set(list.items.map(canonical))]}));
        if(id!==settings.id || JSON.stringify(playlists)!==JSON.stringify(settings.playlists))update({id,playlists},false,true);
        return {catalog,base:conn.base};
    }
    const setBackdrop = mode => {if (html.style.getPropertyValue('--lm-backdrop-mode') !== mode) {html.style.setProperty('--lm-backdrop-mode',mode); window.dispatchEvent(new Event('lm-wall-change'));}};
    // Losing focus is optional; a minimized/hidden client still releases playback work.
    const paused = () => document.hidden || (!settings.playWhenInactive && !document.hasFocus());
    function post(record) {
        if (!record?.frame.isConnected || !bridge) return;
        record.frame.contentWindow?.postMessage({channel:CHANNEL,type:'settings',id:record.id,muted:settings.muted || record !== active,scale:settings.scale,blur:settings.blur,useEngineSettings:settings.useEngineSettings,adaptiveContrast:settings.adaptiveContrast,paused:paused()},new URL(bridge.base).origin);
    }
    function destroy(record) {
        if (!record) return;
        clearTimeout(record.timeout); clearTimeout(record.removeTimer);
        record.frame.remove();
    }
    function removeFrames() {
        destroy(incoming); destroy(outgoing); destroy(active); incoming=outgoing=active=null;
        html.removeAttribute('data-st-wallpaper');
    }
    function fail(record, detail) {
        if (record !== incoming && record !== active) return;
        if (record === incoming) incoming=null; else active=null;
        destroy(record);
        if (active) {status='所选壁纸未能播放，保留上一张。'+String(detail||'').slice(0,150);}
        else {html.removeAttribute('data-st-wallpaper');setBackdrop('aurora');status='此壁纸未能播放，已显示极光。'+String(detail||'').slice(0,150);}
        notify();
    }
    async function apply(force=false) {
        const run=++generation;
        window.SpaceThemeReadability?.configure(settings.adaptiveContrast,settings.mode);
        if (settings.mode !== 'wallpaper' || !settings.id) {removeFrames();setBackdrop('aurora');status='正在使用极光';notify();return;}
        for (const record of [active,incoming,outgoing]) post(record);
        if (!force && incoming?.id === settings.id) return;
        if (!force && active?.id === settings.id) {destroy(incoming);incoming=null;return;}
        const host=document.querySelector('.sVA9AvgOey4-');
        if (!host) {status='等待 Steam 主窗口';notify();return;}
        status=active ? '正在预加载下一张壁纸…' : '正在连接本地背景服务…';notify();
        try {
            const conn=await connection(); if (run !== generation || disposed) return;
            destroy(incoming);incoming=null;
            const frame=document.createElement('iframe'),record={frame,id:settings.id,timeout:0,removeTimer:0};
            frame.className='st-wallpaper-layer';frame.dataset.stRole='incoming';frame.dataset.wallpaperId=record.id;frame.title='动态背景';
            frame.setAttribute('sandbox','allow-scripts allow-same-origin');frame.setAttribute('allow','autoplay');frame.setAttribute('aria-hidden','true');frame.referrerPolicy='no-referrer';frame.tabIndex=-1;
            incoming=record;frame.onload=()=>post(record);record.timeout=setTimeout(()=>fail(record,'加载超时，可以刷新后重试。'),32000);
            frame.src=conn.base+'0/player.html';host.prepend(frame);
        } catch(error) {if(run===generation){status=error.message;if(!active){removeFrames();setBackdrop('aurora');}notify();}}
    }
    function duration() {return matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : settings.transitionMs;}
    function show(record) {
        clearTimeout(record.timeout);
        destroy(outgoing);outgoing=null;
        const old=active;active=record;incoming=null;record.frame.dataset.stRole='active';
        const ms=duration();record.frame.style.setProperty('--st-wallpaper-transition',ms+'ms');
        html.setAttribute('data-st-wallpaper','ready');setBackdrop('spacetheme-wallpaper');
        window.SpaceThemeReadability?.acceptSample(record.contrastSample||null);
        // Commit the new compositor layer before beginning the opacity transition.
        record.frame.getBoundingClientRect();record.frame.classList.add('is-visible');post(record);
        // Keep a fully opaque lower layer: fading both surfaces independently darkens the midpoint.
        if(old){outgoing=old;old.frame.dataset.stRole='outgoing';old.frame.style.setProperty('--st-wallpaper-transition','0ms');old.frame.classList.add('is-visible');post(old);old.removeTimer=setTimeout(()=>{destroy(old);if(outgoing===old)outgoing=null;},ms+80);}
        status='本地壁纸正在使用';notify();
    }
    function update(patch,remote=false,automatic=false) {
        if (disposed) return;
        const previous=settings,oldId=settings.id;settings=normalize({...settings,...patch});
        if (!automatic && (Object.hasOwn(patch,'id') || previous.mode !== settings.mode)) {runtime.nextAt=0;saveRuntime();}
        try {localStorage.setItem(KEY,JSON.stringify(settings));} catch {}
        if(!remote)bus?.postMessage({settings});
        const reload=previous.useEngineSettings !== settings.useEngineSettings;
        void apply(reload && oldId === settings.id);void planRotation();notify();
    }
    const availableIds = () => {const ids=new Set((catalog?.items||[]).map(p=>p.id));return currentList().items.filter(id=>ids.has(id));};
    function pick(ids) {
        const current=active?.id || settings.id;
        if(settings.order==='sequential')return ids[(ids.indexOf(current)+1)%ids.length];
        const choices=ids.length>1?ids.filter(id=>id!==current):ids;
        return choices[Math.floor(Math.random()*choices.length)];
    }
    async function nextWallpaper() {
        try {await library();const ids=availableIds();if(!ids.length){status='当前播放列表中没有已下载的可播放壁纸。';notify();return false;}update({mode:'wallpaper',id:pick(ids)});return true;}
        catch(error){status=error.message;notify();return false;}
    }
    function interval() {
        return (settings.rotation==='random' ? settings.randomMinSeconds + Math.random()*(settings.randomMaxSeconds-settings.randomMinSeconds) : settings.intervalSeconds)*1000;
    }
    async function planRotation() {
        clearTimeout(rotationTimer);rotationTimer=0;
        if(disposed || settings.mode!=='wallpaper' || settings.rotation==='off')return;
        if(planning){planAgain=true;return;}
        planning=true;
        try {
            await library();
            if(disposed || settings.mode!=='wallpaper' || settings.rotation==='off')return;
            const ids=availableIds();if(!ids.length)return;
            const session=String(catalog.sessionId||'legacy-service');
            if(runtime.session!==session)runtime={session,nextAt:0,startupSession:null};
            const signature=JSON.stringify([settings.rotation,settings.order,settings.activePlaylist,ids,settings.intervalSeconds,settings.randomMinSeconds,settings.randomMaxSeconds]);
            if(runtime.signature!==signature){runtime.signature=signature;runtime.nextAt=0;}
            if(settings.rotation==='startup'){
                if(runtime.startupSession!==session){runtime.startupSession=session;saveRuntime();update({id:pick(ids)},false,true);}
                return;
            }
            const now=Date.now();
            if(!Number.isFinite(runtime.nextAt) || runtime.nextAt<=0)runtime.nextAt=now+interval();
            else if(runtime.nextAt<=now && !document.hidden){runtime.nextAt=now+interval();saveRuntime();update({id:pick(ids)},false,true);}
            saveRuntime();
            // Missed intervals collapse to a single switch after a minimized window returns.
            if(runtime.nextAt>now)rotationTimer=setTimeout(()=>void planRotation(),Math.max(1,runtime.nextAt-Date.now()));
        } catch(error) {status='自动切换暂不可用：'+error.message;notify();}
        finally {planning=false;notify();if(planAgain){planAgain=false;queueMicrotask(()=>void planRotation());}}
    }
    window.SpaceThemeBackground={getSettings:cloneSettings,update,library,getStatus:()=>status,nextWallpaper,
        getPlaybackState:()=>({activeId:active?.id||null,incomingId:incoming?.id||null,outgoingId:outgoing?.id||null,nextAt:settings.mode==='wallpaper'&&['fixed','random'].includes(settings.rotation)?runtime.nextAt||null:null,sessionId:runtime.session||null})};
    bus?.addEventListener('message',event=>{if(event.data?.settings)update(event.data.settings,true,true);});
    addEventListener('storage',event=>{if(event.key===KEY){settings=read();void apply();void planRotation();notify();}});
    addEventListener('message',event=>{
        const record=[incoming,active,outgoing].find(r=>r && event.source===r.frame.contentWindow);
        if(!record || !bridge || event.origin!==new URL(bridge.base).origin || event.data?.channel!==CHANNEL)return;
        const data=event.data;
        if(data.type==='host-ready'){post(record);return;}
        if(data.id!==record.id)return;
        if(data.type==='contrast-sample'){record.contrastSample=data.sample;if(record===active)window.SpaceThemeReadability?.acceptSample(data.sample);return;}
        if(data.type==='ready' && record===incoming)show(record);
        else if(data.type==='error')fail(record,data.detail);
        else if(data.type==='audio-blocked' && record===active){status=String(data.detail);notify();}
    });
    document.addEventListener('pointermove',event=>{
        pointer={x:event.clientX,y:event.clientY};if(pointerRaf || !active)return;
        pointerRaf=requestAnimationFrame(()=>{pointerRaf=0;if(!active || !bridge)return;const r=active.frame.getBoundingClientRect();if(r.width && r.height)active.frame.contentWindow?.postMessage({channel:CHANNEL,type:'pointer',u:(pointer.x-r.left)/r.width,v:(pointer.y-r.top)/r.height},new URL(bridge.base).origin);});
    },{capture:true,passive:true});
    const visibility=()=>{for(const record of [active,incoming,outgoing])post(record);void planRotation();};
    for(const name of ['focus','blur'])addEventListener(name,visibility);document.addEventListener('visibilitychange',visibility);
    const el=(tag,className,text)=>{const n=document.createElement(tag);if(className)n.className=className;if(text!=null)n.textContent=text;return n;};
    const button=(text,fn)=>{const b=el('button','',text);b.type='button';b.onclick=fn;return b;};
    function mountSettings(row) {
        if(panels.has(row) || row.dataset.condition!=='Background settings')return;
        row.dataset.stBackgroundMounted='1';
        const page=el('section','st-background-page');page.setAttribute('aria-label','背景设置');row.append(page);
        page.append(el('h2','','背景设置'),el('p','st-bg-help','使用极光，或直接播放 Steam 已下载的 Wallpaper Engine 壁纸。'));
        const modes=el('div','st-bg-modes'),aurora=button('极光',()=>update({mode:'aurora'})),wallpaper=button('本地壁纸',()=>settings.id?update({mode:'wallpaper'}):search.focus());modes.append(aurora,wallpaper);page.append(modes);
        const controls=el('div','st-bg-controls');page.append(controls);
        function check(label,key){const line=el('label','st-bg-control'),input=el('input');input.type='checkbox';input.dataset.setting=key;input.onchange=()=>update({[key]:input.checked});line.append(el('span','',label),input);controls.append(line);return input;}
        function range(label,key,min,max,step,divisor=1,unit='%'){
            const line=el('label','st-bg-control'),group=el('span','st-bg-range'),input=el('input'),output=el('output');input.type='range';input.min=min;input.max=max;input.step=step;input.dataset.setting=key;
            input.oninput=()=>{output.value=input.value+unit;update({[key]:Number(input.value)*divisor});};group.append(input,output);line.append(el('span','',label),group);controls.append(line);return {input,output,key,divisor,unit};
        }
        const mute=check('壁纸静音','muted'),inactive=check('非活动窗口时继续播放壁纸','playWhenInactive'),contrast=check('根据壁纸自动增强灰色文字和图标','adaptiveContrast'),engine=check('使用 Wallpaper Engine 已保存的参数','useEngineSettings');
        contrast.closest('label').after(el('p','st-bg-help','低频检测场景/视频亮度；网页壁纸使用预览图。仅增强中性色文字和图标，保留彩色状态，不改变壁纸本身。'));
        inactive.closest('label').after(el('p','st-bg-help','开启后，切换到其他应用时壁纸继续播放；Steam 最小化或隐藏时仍暂停，以节省资源。'));
        const ranges=[range('渲染比例','scale',25,150,5),range('壁纸模糊度','blur',0,100,1),range('切换淡入淡出','transitionMs',0,5,.1,1000,' 秒')];
        page.append(el('p','st-bg-help','默认：极光 · 静音开启 · 渲染比例 100% · 模糊度 0%。已保存参数只读导入；未设置时使用壁纸默认值。外部自选文件和当前播放器未支持的原生效果可能无法还原。'));
        const current=el('p','st-bg-status');current.setAttribute('role','status');page.append(current);
        const playlistSection=el('section','st-bg-playlists');playlistSection.append(el('h3','','播放列表与随机切换'));page.append(playlistSection);
        const lists=el('select');lists.setAttribute('aria-label','当前播放列表');lists.onchange=()=>update({activePlaylist:lists.value});
        const name=el('input');name.type='text';name.maxLength=60;name.placeholder='输入列表名称';name.setAttribute('aria-label','播放列表名称');
        const create=button('新建列表',()=>{if(settings.playlists.length>=20)return;const id=globalThis.crypto?.randomUUID?.() || 'list-'+Date.now().toString(36);update({playlists:[...settings.playlists,{id,name:name.value.trim()||'播放列表 '+(settings.playlists.length+1),items:[]}],activePlaylist:id});name.value='';});
        const rename=button('重命名',()=>{if(!name.value.trim())return;update({playlists:settings.playlists.map(p=>p.id===settings.activePlaylist?{...p,name:name.value.trim()}:p)});name.value='';});
        const removeList=button('删除列表',()=>{if(settings.playlists.length>1)update({playlists:settings.playlists.filter(p=>p.id!==settings.activePlaylist)});});
        const listTools=el('div','st-bg-tools');listTools.append(lists,name,create,rename,removeList);playlistSection.append(listTools);
        const schedule=el('div','st-bg-controls');playlistSection.append(schedule);
        function select(label,key,options){const line=el('label','st-bg-control'),input=el('select');input.dataset.setting=key;for(const [value,text]of options){const o=el('option','',text);o.value=value;input.append(o);}input.onchange=()=>update({[key]:input.value});line.append(el('span','',label),input);schedule.append(line);return input;}
        const order=select('播放顺序','order',[['random','随机（不连续重复）'],['sequential','列表顺序']]);
        const trigger=select('自动切换方式','rotation',[['off','不自动切换'],['fixed','固定时间切换'],['random','随机时间切换'],['startup','每次启动 Steam 切换']]);
        function numeric(label,key){const line=el('label','st-bg-control'),input=el('input');input.type='number';input.min=10;input.max=86400;input.step=1;input.dataset.setting=key;input.onchange=()=>update({[key]:Number(input.value)});line.append(el('span','',label),input);schedule.append(line);return {line,input};}
        const fixed=numeric('固定间隔（秒）','intervalSeconds'),minimum=numeric('随机最短间隔（秒）','randomMinSeconds'),maximum=numeric('随机最长间隔（秒）','randomMaxSeconds');
        const actions=el('div','st-bg-tools'),play=button('播放当前列表',()=>void nextWallpaper()),next=button('立即切换下一张',()=>void nextWallpaper()),addFiltered=button('加入筛选结果',()=>changeItems([...currentList().items,...filteredEntries().map(p=>p.id)])),clear=button('清空当前列表',()=>changeItems([]));actions.append(play,next,addFiltered,clear);playlistSection.append(actions);
        const summary=el('p','st-bg-help'),listItems=el('ol','st-bg-selected');playlistSection.append(summary,listItems);
        const tools=el('div','st-bg-tools'),search=el('input'),kind=el('select'),refresh=button('刷新列表',()=>{bridge=null;catalog=null;void refreshList(true);});search.type='search';search.placeholder='搜索已下载的壁纸';search.setAttribute('aria-label','搜索壁纸');kind.setAttribute('aria-label','壁纸类型');
        for(const [value,text]of [['all','全部类型'],['scene','Scene 场景'],['web','网页壁纸'],['video','视频壁纸']]){const o=el('option','',text);o.value=value;kind.append(o);}tools.append(search,kind,refresh);page.append(tools);
        const grid=el('div','st-bg-grid'),empty=el('p','st-bg-help','正在识别本机壁纸…');page.append(grid,empty);
        let entries=[],base='',loading=false,poll=0,listSignature='',listMenuSignature='';
        const filteredEntries=()=>entries.filter(p=>(kind.value==='all'||p.kind===kind.value)&&String(p.title).toLowerCase().includes(search.value.trim().toLowerCase()));
        const changeItems=items=>update({playlists:settings.playlists.map(p=>p.id===settings.activePlaylist?{...p,items}:p)});
        function render(){
            grid.replaceChildren();
            for(const item of filteredEntries()){
                const wrapper=el('article','st-bg-card-wrap'),card=button('',()=>update({mode:'wallpaper',id:item.id}));card.className='st-bg-card';card.dataset.wallpaperId=item.id;
                const thumb=el('div','st-bg-thumb');if(item.preview){const img=el('img');img.alt='';img.loading='lazy';img.decoding='async';img.src=new URL(item.preview,new URL(item.base,base+'0/player.html')).href;img.onerror=()=>img.remove();thumb.append(img);}thumb.append(el('span','st-bg-kind',({scene:'Scene',web:'网页',video:'视频'})[item.kind]));card.append(thumb,el('span','st-bg-title',item.title||'未命名壁纸'));
                const add=button('',()=>{const items=currentList().items;changeItems(items.includes(item.id)?items.filter(id=>id!==item.id):[...items,item.id]);});add.className='st-bg-add';add.dataset.playlistItem=item.id;wrapper.append(card,add);grid.append(wrapper);
            }
            empty.hidden=grid.children.length>0;empty.textContent=entries.length?'没有符合搜索条件的壁纸。':'没有找到可播放的本地壁纸，请先在 Steam 中下载壁纸，然后刷新。';listSignature='';sync();
        }
        function sync(){
            if(!row.isConnected || row.dataset.condition!=='Background settings' || !page.isConnected)return;
            const s=settings,p=currentList();aurora.setAttribute('aria-pressed',String(s.mode==='aurora'));wallpaper.setAttribute('aria-pressed',String(s.mode==='wallpaper'));mute.checked=s.muted;inactive.checked=s.playWhenInactive;contrast.checked=s.adaptiveContrast;engine.checked=s.useEngineSettings;
            for(const r of ranges){r.input.value=s[r.key]/r.divisor;r.output.value=(s[r.key]/r.divisor)+r.unit;}
            const menuSignature=JSON.stringify(s.playlists.map(p=>[p.id,p.name]));if(menuSignature!==listMenuSignature){lists.replaceChildren();for(const p of s.playlists){const o=el('option','',p.name);o.value=p.id;lists.append(o);}listMenuSignature=menuSignature;}lists.value=s.activePlaylist;
            order.value=s.order;trigger.value=s.rotation;fixed.input.value=s.intervalSeconds;minimum.input.value=s.randomMinSeconds;maximum.input.value=s.randomMaxSeconds;fixed.line.hidden=s.rotation!=='fixed';minimum.line.hidden=maximum.line.hidden=s.rotation!=='random';
            create.disabled=s.playlists.length>=20;removeList.disabled=s.playlists.length<=1;play.disabled=next.disabled=p.items.length===0;clear.disabled=p.items.length===0;
            current.textContent=status;
            const when=window.SpaceThemeBackground.getPlaybackState().nextAt;summary.textContent='当前列表 '+p.items.length+' 张。'+(s.mode==='aurora'?'播放列表已暂停，点击“播放当前列表”启用。':s.rotation==='startup'?'同一次 Steam 会话只自动切换一次，重新加载界面不会重复切换。':when?'下次切换：'+new Date(when).toLocaleTimeString():s.rotation==='off'?'自动切换未开启。':'列表中暂无可自动播放的壁纸。');
            for(const card of grid.querySelectorAll('[data-wallpaper-id]'))card.setAttribute('aria-pressed',String(s.mode==='wallpaper'&&card.dataset.wallpaperId===s.id));
            for(const add of grid.querySelectorAll('[data-playlist-item]')){const included=p.items.includes(add.dataset.playlistItem);add.textContent=included?'✓ 已加入 · 点击移出':'+ 加入当前列表';add.setAttribute('aria-pressed',String(included));}
            const signature=JSON.stringify([p,entries.map(e=>[e.id,e.title])]);if(signature!==listSignature){listSignature=signature;listItems.replaceChildren();for(const [index,id]of p.items.entries()){
                const item=entries.find(e=>e.id===id),line=el('li'),title=el('span','st-bg-selected-title',item?.title||'未下载：'+id);line.append(title);
                const up=button('↑',()=>{const items=[...p.items];[items[index-1],items[index]]=[items[index],items[index-1]];changeItems(items);});up.disabled=index===0;up.setAttribute('aria-label','上移 '+title.textContent);
                const down=button('↓',()=>{const items=[...p.items];[items[index+1],items[index]]=[items[index],items[index+1]];changeItems(items);});down.disabled=index===p.items.length-1;down.setAttribute('aria-label','下移 '+title.textContent);
                const remove=button('移出',()=>changeItems(p.items.filter(value=>value!==id)));remove.setAttribute('aria-label','从列表移除 '+title.textContent);line.append(up,down,remove);listItems.append(line);
            }}
        }
        async function refreshList(force=false){if(loading)return;loading=true;refresh.disabled=true;try{const result=await library(force);if(!page.isConnected)return;entries=result.catalog.items;base=result.base;render();void planRotation();}catch(error){empty.hidden=false;empty.textContent=error.message;}finally{loading=false;refresh.disabled=false;}}
        search.oninput=render;kind.onchange=render;listeners.add(sync);sync();void refreshList();
        function pollList(){if(!page.isConnected)return;if(!document.hidden&&page.getClientRects().length)void refreshList(true);poll=setTimeout(pollList,30000);}poll=setTimeout(pollList,30000);
        panels.set(row,{page,dispose:()=>{listeners.delete(sync);clearTimeout(poll);page.remove();delete row.dataset.stBackgroundMounted;}});
    }
    function scan(){
        settingsRaf=0;
        for(const [row,panel]of panels)if(!row.isConnected || row.dataset.condition!=='Background settings' || !panel.page.isConnected){panel.dispose();panels.delete(row);if(row.isConnected&&row.dataset.condition==='Background settings')added.add(row);}
        for(const node of added){if(!node.isConnected || node.closest?.('.st-background-page'))continue;if(node.matches?.('[data-condition="Background settings"]'))mountSettings(node);for(const row of node.querySelectorAll?.('[data-condition="Background settings"]')||[])mountSettings(row);}added.clear();
        if(settings.mode==='wallpaper' && !active && !incoming && status==='等待 Steam 主窗口' && document.querySelector('.sVA9AvgOey4-'))void apply();
    }
    function start(){
        controllerObserver=new MutationObserver(records=>{for(const record of records){if(record.target.closest?.('.st-background-page'))continue;if(record.type==='attributes')added.add(record.target);for(const node of record.addedNodes)if(node.nodeType===1)added.add(node);}if((added.size||panels.size)&&!settingsRaf)settingsRaf=requestAnimationFrame(scan);});
        controllerObserver.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['data-condition']});added.add(document.body);scan();
        // Resolve a launch-only choice before mounting the old saved wallpaper.
        if(settings.mode==='wallpaper'&&settings.rotation==='startup')void planRotation().finally(()=>apply());else{void apply();void planRotation();}
    }
    addEventListener('pagehide',()=>{disposed=true;++generation;controllerObserver?.disconnect();clearTimeout(rotationTimer);for(const p of panels.values())p.dispose();panels.clear();cancelAnimationFrame(settingsRaf);cancelAnimationFrame(pointerRaf);removeFrames();bus?.close();},{once:true});
    if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
