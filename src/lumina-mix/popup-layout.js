/* Viewport/work-area aware popup placement, shared with the locally generated menu module. */
((install) => {
    window.SpaceThemeInstallPopupLayout = install;
    install(window);
})(function installPopupLayout(window, ownerHub) {
    const document=window.document;
    const getComputedStyle=window.getComputedStyle.bind(window);
    const requestAnimationFrame=window.requestAnimationFrame.bind(window),cancelAnimationFrame=window.cancelAnimationFrame.bind(window);
    const MutationObserver=window.MutationObserver;
    if(window.SpaceThemePopupLayout)return;
    const M=8,G=6;
    let requestedBounds=null,nativeOwner=null,refreshBounds=null;
    const nativeBounds=()=>requestedBounds?{...requestedBounds}:{x:window.screenX||0,y:window.screenY||0,width:window.innerWidth,height:window.innerHeight};
    const ownerBounds=()=>{
        try {if(nativeOwner&&!nativeOwner.closed)return nativeOwner.SpaceThemePopupLayout?.nativeBounds()||{x:nativeOwner.screenX||0,y:nativeOwner.screenY||0,width:nativeOwner.innerWidth,height:nativeOwner.innerHeight};}catch{}
        return nativeBounds();
    };
    const workArea=()=>{
        try {return nativeOwner&&!nativeOwner.closed?nativeOwner.screen:window.screen;}catch{return window.screen;}
    };
    const setNativeBounds=(bounds,owner)=>{
        if(!bounds||!['x','y','width','height'].every(k=>Number.isFinite(bounds[k]))||bounds.width<=0||bounds.height<=0)return;
        if(requestedBounds&&['x','y','width','height'].every(k=>requestedBounds[k]===bounds[k])&&nativeOwner===owner)return;
        requestedBounds={x:bounds.x,y:bounds.y,width:bounds.width,height:bounds.height};nativeOwner=owner;refreshBounds?.();
    };
    const anchorRect=anchor=>{
        const r=anchor.getBoundingClientRect?anchor.getBoundingClientRect():anchor;
        // The drawer's native bounds stay fixed while its composited surface slides.
        // Anchor menus to the final layout, not the intermediate transform matrix.
        const surface=document.documentElement.classList.contains('st-sidebar-window')&&anchor.closest?.('.st-floating-surface');
        if(!surface)return r;
        const sr=surface.getBoundingClientRect(),dx=surface.offsetLeft-sr.left,dy=surface.offsetTop-sr.top;
        return {left:r.left+dx,right:r.right+dx,top:r.top+dy,bottom:r.bottom+dy,width:r.width,height:r.height};
    };
    const viewport=()=>{
        const s=workArea(),b=nativeBounds(),sx=b.x,sy=b.y;
        const hasWork=s&&s.availWidth>0&&s.availHeight>0;
        let left=hasWork?Math.max(M,(s.availLeft||0)-sx+M):M,top=hasWork?Math.max(M,(s.availTop||0)-sy+M):M;
        let right=hasWork?Math.min(b.width-M,(s.availLeft||0)+s.availWidth-sx-M):b.width-M,bottom=hasWork?Math.min(b.height-M,(s.availTop||0)+s.availHeight-sy-M):b.height-M;
        if(right<=left){left=M;right=Math.max(M+1,b.width-M);}if(bottom<=top){top=M;bottom=Math.max(M+1,b.height-M);}
        return {left,top,right,bottom,width:right-left,height:bottom-top};
    };
    const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,Math.max(lo,hi)));
    const place=(anchor,width,height,kind='click')=>{
        const r=anchorRect(anchor),v=viewport();
        const w=Math.min(width,v.width),h=Math.min(height,v.height),preferredX=(kind==='nav'||kind==='bar')?r.left+r.width/2-w/2:kind==='steam'?r.left:r.right-w;
        const choices=[
            {side:'below',x:preferredX,y:r.bottom+G,room:Math.max(0,v.bottom-r.bottom-G),axis:'y'},
            {side:'above',x:preferredX,y:r.top-G-h,room:Math.max(0,r.top-G-v.top),axis:'y'},
            {side:'right',x:r.right+G,y:r.top,room:Math.max(0,v.right-r.right-G),axis:'x'},
            {side:'left',x:r.left-G-w,y:r.top,room:Math.max(0,r.left-G-v.left),axis:'x'}
        ];
        const chosen=choices.find(c=>c.room>=(c.axis==='y'?h:w))||choices.sort((a,b)=>((b.axis==='y'?w:b.room)*Math.min(h,b.axis==='y'?b.room:h))-((a.axis==='y'?w:a.room)*Math.min(h,a.axis==='y'?a.room:h)))[0];
        const fittedH=chosen.axis==='y'?Math.min(h,chosen.room||v.height):h;
        return {x:Math.round(clamp(chosen.x,v.left,v.right-w)),y:Math.round(clamp(chosen.side==='above'?r.top-G-fittedH:chosen.y,v.top,v.bottom-fittedH)),w,h:fittedH,side:chosen.side};
    };
    const area=sizes=>{
        const v=viewport(),rects=sizes.map(s=>place(s.wrapper,s.w,s.h,s.title==='Steam Root Menu'?'steam':/Supernav$/.test(s.title)?'nav':/Root Menu$/.test(s.title)?'bar':'click'));
        if(!rects.length)return {left:v.left,top:v.top,width:1,height:1};
        const left=Math.max(v.left,Math.floor(Math.min(...rects.map(r=>r.x))-24)),top=Math.max(v.top,Math.floor(Math.min(...rects.map(r=>r.y))));
        const right=Math.min(v.right,Math.ceil(Math.max(...rects.map(r=>r.x+r.w))+24)),bottom=Math.min(v.bottom,Math.ceil(Math.max(...rects.map(r=>r.y+r.h))+24));
        return {left,top,width:right-left,height:bottom-top};
    };
    const measure=page=>{
        const keys=['max-width','max-height'],saved=keys.map(k=>[k,page.style.getPropertyValue(k),page.style.getPropertyPriority(k)]);
        keys.forEach(k=>page.style.setProperty(k,'none','important'));
        const result={w:page.offsetWidth,h:page.offsetHeight};
        saved.forEach(([k,v,p])=>{if(v)page.style.setProperty(k,v,p);else page.style.removeProperty(k);});return result;
    };
    const overlapsViews=(views,sizes)=>sizes.some(s=>{const g=place(s.wrapper,s.w,s.h,s.title==='Steam Root Menu'?'steam':/Supernav$/.test(s.title)?'nav':/Root Menu$/.test(s.title)?'bar':'click');return views.some(v=>v.left<g.x+g.w&&v.right>g.x&&v.top<g.y+g.h&&v.bottom>g.y);});
    window.SpaceThemePopupLayout={place,area,viewport,measure,overlapsViews,nativeBounds,ownerBounds,workArea,setNativeBounds};
    let started=false;
    const start=()=>{
        if(started||!document.body||(!document.body.classList.contains('DesktopUI')&&!document.documentElement.matches('.MillenniumWindow_MainSteamWindow,.st-sidebar-window,._75X6HzwBhoc-')))return;
        started=true;bootstrap.disconnect();
        const main=document.documentElement.classList.contains('MillenniumWindow_MainSteamWindow');
        const owned=main||document.documentElement.classList.contains('st-sidebar-window');
        const accounts=new WeakMap();
        const hubs=()=>{const list=[ownerHub,window];try{list.push(window.opener,window.opener?.opener);}catch{}return list.filter(Boolean);};
        const validAccount=ref=>{
            try {if(!ref?.element?.isConnected||ref.win?.closed)return false;
                const r=ref.element.getBoundingClientRect();return r.width>0&&r.height>0&&ref.win.getComputedStyle(ref.element).visibility!=='hidden';
            }catch{return false;}
        };
        const elementRef=element=>{
            const anchor=element?.closest?.('.S6nGVtyaaOo-,.VqBHOVNze5M-');
            if(!anchor)return null;
            const ref={win:anchor.ownerDocument.defaultView,element:anchor,opened:Date.now()};return validAccount(ref)?ref:null;
        };
        const accountRef=el=>{
            if(!el.matches('.FmcppMZdOcg-')&&!el.querySelector('.FmcppMZdOcg-'))return null;
            // Steam's ContextMenuPosition owns the actual trigger, including cold
            // startup and keyboard activation. Shared focus state is only a fallback.
            for(const node of [el,el.querySelector('.FmcppMZdOcg-')].filter(Boolean)){
                const key=Object.keys(node).find(k=>k.startsWith('__reactFiber'));
                for(let f=key&&node[key],i=0;f&&i<20;f=f.return,i++){
                    const direct=elementRef(f.memoizedProps?.element);
                    if(direct){accounts.set(el,direct);return direct;}
                }
            }
            let ref=accounts.get(el);if(!validAccount(ref))ref=null;
            for(const hub of hubs())try{const recent=hub.__spaceThemeAccountAnchor;if(recent&&Date.now()-recent.opened<5000&&validAccount(recent)&&(!ref||recent.opened>ref.opened))ref=recent;}catch{}
            if(!ref)return null;
            accounts.set(el,ref);return ref;
        };
        let anchor=null,raf=0,lastMove='';const watched=new Map();
        let nativeAccount=null;
        const nativeMethods=new Map();
        const accountBounds=(ref,width,height)=>{
            if(!ref?.win)return null;
            // Native popups can load before their source's theme script. Install
            // the shared geometry helper there without waiting for a Library visit.
            if(!ref.win.SpaceThemePopupLayout)installPopupLayout(ref.win);
            const layout=ref.win.SpaceThemePopupLayout,s=layout.workArea?.()||ref.win.screen;
            if(!s?.availWidth||!s.availHeight||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
            const origin=layout.nativeBounds?.()||{x:ref.win.screenX||0,y:ref.win.screenY||0,width:ref.win.innerWidth,height:ref.win.innerHeight},owner=layout.ownerBounds?.()||origin;
            const left=Math.max((s.availLeft||0)+M,owner.x+M),top=Math.max((s.availTop||0)+M,owner.y+M);
            const right=Math.min((s.availLeft||0)+s.availWidth-M,owner.x+owner.width-M),bottom=Math.min((s.availTop||0)+s.availHeight-M,owner.y+owner.height-M);
            const w=Math.min(width,Math.max(1,right-left)),h=Math.min(height,Math.max(1,bottom-top));
            const target=layout.place(ref.element,w,h,'click');
            return {x:clamp(origin.x+target.x,left,right-w),y:clamp(origin.y+target.y,top,bottom-h),w,h};
        };
        // Retained Steam menus queue PositionWindowRelative from render(), even
        // after .ready is removed and before HideWindow. Keep the account window
        // still for that closing frame, rather than following its sliding anchor
        // or restoring Steam's original left-aligned coordinates. Reopened menus
        // use the current anchor so a late render cannot undo the new placement.
        const guardNativeAccount=el=>{
            if(!document.documentElement.matches('._75X6HzwBhoc-'))return;
            nativeAccount=el;
            if(nativeMethods.size)return;
            const W=window.SteamClient?.Window;
            for(const key of ['MoveTo','PositionWindowRelative','ResizeTo']){
                const original=W?.[key];if(typeof original!=='function')continue;
                const wrapped=function(...args){
                    const menu=nativeAccount;
                    if(!menu?.isConnected||(!menu.matches('.FmcppMZdOcg-')&&!menu.querySelector('.FmcppMZdOcg-'))||document.hidden||document.documentElement.classList.contains('lm-morph-host'))return original.apply(this,args);
                    if(!menu.classList.contains('ready')||menu.matches('.lm-closing,[data-st-closing]'))return;
                    const ref=accountRef(menu);
                    const width=key==='ResizeTo'?args[0]:key==='PositionWindowRelative'?args[3]:window.outerWidth||window.innerWidth;
                    const height=key==='ResizeTo'?args[1]:key==='PositionWindowRelative'?args[4]:window.outerHeight||window.innerHeight;
                    const target=accountBounds(ref,width,height);
                    if(!target)return original.apply(this,args);
                    if(key==='MoveTo'){args[0]=target.x;args[1]=target.y;}
                    else if(key==='PositionWindowRelative'){
                        // Steam's asynchronous restore snapshot can describe the
                        // drawer's previous origin/monitor. Like the Library morph
                        // host, place this account menu in absolute client-derived
                        // screen coordinates; never apply that stale parent snapshot.
                        const move=nativeMethods.get('MoveTo')?.original;
                        if(move){
                            if(target.w!==(window.outerWidth||window.innerWidth)||target.h!==(window.outerHeight||window.innerHeight))nativeMethods.get('ResizeTo')?.original.call(this,target.w,target.h,true);
                            if(Math.abs(target.x-window.screenX)>1||Math.abs(target.y-window.screenY)>1)return move.call(this,target.x,target.y,true);
                            return;
                        }
                        const origin=ref.win.SpaceThemePopupLayout.nativeBounds?.()||{x:ref.win.screenX||0,y:ref.win.screenY||0};
                        args[1]=target.x-origin.x;args[2]=target.y-origin.y;args[3]=target.w;args[4]=target.h;
                    }else {args[0]=target.w;args[1]=target.h;}
                    const result=original.apply(this,args);
                    if(key==='ResizeTo'&&(Math.abs(target.x-window.screenX)>1||Math.abs(target.y-window.screenY)>1))nativeMethods.get('MoveTo')?.original.call(this,target.x,target.y,true);
                    return result;
                };
                nativeMethods.set(key,{original,wrapped});W[key]=wrapped;
            }
        };
        const beforeShow=()=>{
            if(owned||document.documentElement.classList.contains('lm-morph-host'))return;
            const menu=[...document.querySelectorAll('.JFSzUCtMXFw-,.tWKaLgB0owM-')].find(el=>!el.matches('[data-lm-ghost]')&&(el.matches('.FmcppMZdOcg-')||el.querySelector('.FmcppMZdOcg-')));
            if(!menu)return;
            const target=accountBounds(accountRef(menu),window.outerWidth||window.innerWidth,window.outerHeight||window.innerHeight),W=window.SteamClient?.Window;
            if(!target||!W)return;
            guardNativeAccount(menu);
            // Set bounds before the first native paint, including retained hidden
            // menus whose trigger was only created/clicked after bootstrap scan.
            if(target.w!==(window.outerWidth||window.innerWidth)||target.h!==(window.outerHeight||window.innerHeight))(nativeMethods.get('ResizeTo')?.original||W.ResizeTo)?.call(W,target.w,target.h,true);
            if(Math.abs(target.x-window.screenX)>1||Math.abs(target.y-window.screenY)>1)(nativeMethods.get('MoveTo')?.original||W.MoveTo)?.call(W,target.x,target.y,true);
        };
        window.SpaceThemePopupLayout.beforeShow=beforeShow;
        const capture=e=>{const el=e.target.closest?.('.lTKivHuJlDM- .S6nGVtyaaOo-,.lTKivHuJlDM- ._3pKfin8hHyw-,.lTKivHuJlDM- .VqBHOVNze5M-');if(el){anchor=el;
            const ref=elementRef(el);
            if(ref)for(const hub of hubs())try{
                const previous=hub.__spaceThemeAccountAnchor;
                if(e.type==='focusin'&&previous?.intent!=='focusin'&&Date.now()-previous?.opened<500&&validAccount(previous))continue;
                hub.__spaceThemeAccountAnchor={...ref,intent:e.type};
            }catch{}
        }};
        const set=(el,k,v)=>{if(el.style.getPropertyValue(k)!==v||el.style.getPropertyPriority(k)!=='important')el.style.setProperty(k,v,'important');};
        const fit=el=>{
            if(el.matches('[data-lm-ghost],.lm-closing,[data-st-closing]'))return;
            const r=el.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')return;
            const account=accountRef(el);
            if(owned){
                const forceAccount=account?.win===window;
                const v=viewport();if(!forceAccount&&!el.classList.contains('st-popup-fit')&&r.left>=v.left&&r.right<=v.right&&r.top>=v.top&&r.bottom<=v.bottom)return;
                const source=forceAccount?account.element:anchor;
                const target=source?.isConnected?place(source,r.width,el.scrollHeight||r.height):{x:clamp(r.left,v.left,v.right-r.width),y:clamp(r.top,v.top,v.bottom-r.height),w:Math.min(r.width,v.width),h:Math.min(r.height,v.height)};
                el.classList.add('st-popup-fit');for(const [k,value] of Object.entries({position:'fixed',left:target.x+'px',top:target.y+'px',right:'auto',bottom:'auto','max-width':target.w+'px','max-height':target.h+'px','overflow-y':'auto'}))set(el,k,value);
            }else if(!document.documentElement.classList.contains('lm-morph-host')){
                const W=window.SteamClient?.Window,s=window.screen;if(!W?.MoveTo||!s.availWidth||!s.availHeight)return;
                const width=Math.min(window.outerWidth||window.innerWidth,s.availWidth-2*M),height=Math.min(window.outerHeight||window.innerHeight,s.availHeight-2*M);
                const x=clamp(window.screenX,(s.availLeft||0)+M,(s.availLeft||0)+s.availWidth-width-M),y=clamp(window.screenY,(s.availTop||0)+M,(s.availTop||0)+s.availHeight-height-M);
                // Account menus in native popup windows share the source panel's right edge.
                // Use live client-relative geometry, not monitor-edge coordinates or a stale click point.
                if(account?.win){
                    const target=accountBounds(account,width,height);if(!target)return;
                    guardNativeAccount(el);
                    if(target.w<(window.outerWidth||window.innerWidth)||target.h<(window.outerHeight||window.innerHeight))W.ResizeTo?.(target.w,target.h,true);
                    if(Math.abs(target.x-window.screenX)>1||Math.abs(target.y-window.screenY)>1)W.MoveTo(target.x,target.y,true);
                    return;
                }
                const signature=[x,y,width,height].join('/');if(signature!==lastMove&&(x!==window.screenX||y!==window.screenY||width!==window.outerWidth||height!==window.outerHeight)){lastMove=signature;if(width<(window.outerWidth||window.innerWidth)||height<(window.outerHeight||window.innerHeight))W.ResizeTo?.(width,height,true);W.MoveTo(x,y,true);}
            }
        };
        function scan(){raf=0;for(const [el,o] of watched)if(!el.isConnected){o.disconnect();watched.delete(el);}for(const el of document.querySelectorAll('.JFSzUCtMXFw-.ready,.tWKaLgB0owM-.ready,.DialogMenuPosition.visible,.utQL2z8t8js-')){if(!watched.has(el)){const o=new MutationObserver(schedule);o.observe(el,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});watched.set(el,o);}fit(el);}}
        function schedule(){if(!raf)raf=requestAnimationFrame(scan);}
        refreshBounds=schedule;
        const observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true});
        for(const event of ['pointerdown','focusin','keydown','click'])window.addEventListener(event,capture,true);window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',schedule);
        window.addEventListener('pagehide',()=>{if(window.SpaceThemePopupLayout.beforeShow===beforeShow)delete window.SpaceThemePopupLayout.beforeShow;refreshBounds=null;nativeAccount=null;const W=window.SteamClient?.Window;for(const [key,hook] of nativeMethods)if(W?.[key]===hook.wrapped)W[key]=hook.original;nativeMethods.clear();for(const hub of hubs())try{if(hub.__spaceThemeAccountAnchor?.win===window)delete hub.__spaceThemeAccountAnchor;}catch{} observer.disconnect();for(const o of watched.values())o.disconnect();cancelAnimationFrame(raf);for(const event of ['pointerdown','focusin','keydown','click'])window.removeEventListener(event,capture,true);window.removeEventListener('resize',schedule);document.removeEventListener('visibilitychange',schedule);},{once:true});scan();
    };
    // Theme injection can precede Steam's body/root classes. Observe only those
    // bootstrap nodes, not the entire page, and stop as soon as installation starts.
    const bootstrap=new MutationObserver(()=>{if(document.body)bootstrap.observe(document.body,{attributes:true,attributeFilter:['class']});start();});
    if(document.documentElement)bootstrap.observe(document.documentElement,{attributes:true,attributeFilter:['class'],childList:true});
    if(document.body)bootstrap.observe(document.body,{attributes:true,attributeFilter:['class']});
    window.addEventListener('pagehide',()=>bootstrap.disconnect(),{once:true});
    document.addEventListener('DOMContentLoaded',start,{once:true});start();
});
