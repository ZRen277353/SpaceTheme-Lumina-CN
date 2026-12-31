/* Viewport/work-area aware popup placement, shared with the locally generated menu module. */
((install) => {
    window.SpaceThemeInstallPopupLayout = install;
    install(window);
})(function(window, ownerHub) {
    const document=window.document;
    const getComputedStyle=window.getComputedStyle.bind(window);
    const requestAnimationFrame=window.requestAnimationFrame.bind(window),cancelAnimationFrame=window.cancelAnimationFrame.bind(window);
    const MutationObserver=window.MutationObserver;
    if(window.SpaceThemePopupLayout)return;
    const M=8,G=6;
    const viewport=()=>{
        const s=window.screen, sx=window.screenX||0,sy=window.screenY||0;
        const hasWork=s&&s.availWidth>0&&s.availHeight>0;
        let left=hasWork?Math.max(M,(s.availLeft||0)-sx+M):M,top=hasWork?Math.max(M,(s.availTop||0)-sy+M):M;
        let right=hasWork?Math.min(window.innerWidth-M,(s.availLeft||0)+s.availWidth-sx-M):window.innerWidth-M,bottom=hasWork?Math.min(window.innerHeight-M,(s.availTop||0)+s.availHeight-sy-M):window.innerHeight-M;
        if(right<=left){left=M;right=Math.max(M+1,window.innerWidth-M);}if(bottom<=top){top=M;bottom=Math.max(M+1,window.innerHeight-M);}
        return {left,top,right,bottom,width:right-left,height:bottom-top};
    };
    const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,Math.max(lo,hi)));
    const place=(anchor,width,height,kind='click')=>{
        const r=anchor.getBoundingClientRect?anchor.getBoundingClientRect():anchor,v=viewport();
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
    window.SpaceThemePopupLayout={place,area,viewport,measure,overlapsViews};
    const start=()=>{
        if(!document.body?.classList.contains('DesktopUI'))return;
        const main=document.documentElement.classList.contains('MillenniumWindow_MainSteamWindow');
        const owned=main||document.documentElement.classList.contains('st-sidebar-window');
        const accounts=new WeakMap();
        const hubs=()=>{const list=[ownerHub,window];try{list.push(window.opener,window.opener?.opener);}catch{}return list.filter(Boolean);};
        const accountRef=el=>{
            if(!el.matches('.FmcppMZdOcg-')&&!el.querySelector('.FmcppMZdOcg-'))return null;
            let ref=accounts.get(el);
            for(const hub of hubs())try{const recent=hub.__spaceThemeAccountAnchor;if(recent&&Date.now()-recent.opened<5000&&(!ref||recent.opened>ref.opened))ref=recent;}catch{}
            if(!ref?.element?.isConnected||ref.win?.closed)return null;
            accounts.set(el,ref);return ref;
        };
        let anchor=null,raf=0,lastMove='';const watched=new Map();
        let nativeAccount=null;
        const nativeMethods=new Map();
        const accountBounds=(ref,width,height)=>{
            const s=window.screen;
            if(!ref?.win?.SpaceThemePopupLayout||!s?.availWidth||!s.availHeight||!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0)return null;
            const w=Math.min(width,s.availWidth-2*M),h=Math.min(height,s.availHeight-2*M);
            const target=ref.win.SpaceThemePopupLayout.place(ref.element,w,h,'click');
            return {
                x:clamp((ref.win.screenX||0)+target.x,(s.availLeft||0)+M,(s.availLeft||0)+s.availWidth-w-M),
                y:clamp((ref.win.screenY||0)+target.y,(s.availTop||0)+M,(s.availTop||0)+s.availHeight-h-M),w,h
            };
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
                        args[1]=target.x-(ref.win.screenX||0);args[2]=target.y-(ref.win.screenY||0);args[3]=target.w;args[4]=target.h;
                    }else {args[0]=target.w;args[1]=target.h;}
                    const result=original.apply(this,args);
                    if(key==='ResizeTo'&&(Math.abs(target.x-window.screenX)>1||Math.abs(target.y-window.screenY)>1))nativeMethods.get('MoveTo')?.original.call(this,target.x,target.y,true);
                    return result;
                };
                nativeMethods.set(key,{original,wrapped});W[key]=wrapped;
            }
        };
        const capture=e=>{const el=e.target.closest?.('.lTKivHuJlDM- .S6nGVtyaaOo-,.lTKivHuJlDM- ._3pKfin8hHyw-,.lTKivHuJlDM- .VqBHOVNze5M-');if(el){anchor=el;
            const account=el.closest('.S6nGVtyaaOo-')||el.closest('.VqBHOVNze5M-');
            if(account){const ref={win:window,element:account,opened:Date.now()};try{(ownerHub||window.opener||window).__spaceThemeAccountAnchor=ref;}catch{}}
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
                if(account?.win?.SpaceThemePopupLayout){
                    const target=accountBounds(account,width,height);
                    guardNativeAccount(el);
                    if(width<(window.outerWidth||window.innerWidth)||height<(window.outerHeight||window.innerHeight))W.ResizeTo?.(width,height,true);
                    if(Math.abs(target.x-window.screenX)>1||Math.abs(target.y-window.screenY)>1)W.MoveTo(target.x,target.y,true);
                    return;
                }
                const signature=[x,y,width,height].join('/');if(signature!==lastMove&&(x!==window.screenX||y!==window.screenY||width!==window.outerWidth||height!==window.outerHeight)){lastMove=signature;if(width<(window.outerWidth||window.innerWidth)||height<(window.outerHeight||window.innerHeight))W.ResizeTo?.(width,height,true);W.MoveTo(x,y,true);}
            }
        };
        function scan(){raf=0;for(const [el,o] of watched)if(!el.isConnected){o.disconnect();watched.delete(el);}for(const el of document.querySelectorAll('.JFSzUCtMXFw-.ready,.tWKaLgB0owM-.ready,.DialogMenuPosition.visible,.utQL2z8t8js-')){if(!watched.has(el)){const o=new MutationObserver(schedule);o.observe(el,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});watched.set(el,o);}fit(el);}}
        function schedule(){if(!raf)raf=requestAnimationFrame(scan);}
        const observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true});
        for(const event of ['pointerdown','focusin','keydown','click'])window.addEventListener(event,capture,true);window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',schedule);
        window.addEventListener('pagehide',()=>{nativeAccount=null;const W=window.SteamClient?.Window;for(const [key,hook] of nativeMethods)if(W?.[key]===hook.wrapped)W[key]=hook.original;nativeMethods.clear();for(const hub of hubs())try{if(hub.__spaceThemeAccountAnchor?.win===window)delete hub.__spaceThemeAccountAnchor;}catch{} observer.disconnect();for(const o of watched.values())o.disconnect();cancelAnimationFrame(raf);for(const event of ['pointerdown','focusin','keydown','click'])window.removeEventListener(event,capture,true);window.removeEventListener('resize',schedule);document.removeEventListener('visibilitychange',schedule);},{once:true});scan();
    };
    if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
});
