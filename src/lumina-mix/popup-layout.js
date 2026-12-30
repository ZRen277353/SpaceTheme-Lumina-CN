/* Viewport/work-area aware popup placement, shared with the locally generated menu module. */
(() => {
    if(window.SpaceThemePopupLayout)return;
    const M=8,G=6;
    const viewport=()=>{
        const s=window.screen, sx=window.screenX||0,sy=window.screenY||0;
        const hasWork=s&&s.availWidth>0&&s.availHeight>0;
        let left=hasWork?Math.max(M,(s.availLeft||0)-sx+M):M,top=hasWork?Math.max(M,(s.availTop||0)-sy+M):M;
        let right=hasWork?Math.min(innerWidth-M,(s.availLeft||0)+s.availWidth-sx-M):innerWidth-M,bottom=hasWork?Math.min(innerHeight-M,(s.availTop||0)+s.availHeight-sy-M):innerHeight-M;
        if(right<=left){left=M;right=Math.max(M+1,innerWidth-M);}if(bottom<=top){top=M;bottom=Math.max(M+1,innerHeight-M);}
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
        let anchor=null,raf=0,lastMove='';const watched=new Map();
        const capture=e=>{const el=e.target.closest?.('.lTKivHuJlDM- .S6nGVtyaaOo-,.lTKivHuJlDM- ._3pKfin8hHyw-,.lTKivHuJlDM- .VqBHOVNze5M-');if(el)anchor=el;};
        const set=(el,k,v)=>{if(el.style.getPropertyValue(k)!==v||el.style.getPropertyPriority(k)!=='important')el.style.setProperty(k,v,'important');};
        const fit=el=>{
            const r=el.getBoundingClientRect();if(!r.width||!r.height||getComputedStyle(el).visibility==='hidden')return;
            if(main){
                const v=viewport();if(!el.classList.contains('st-popup-fit')&&r.left>=v.left&&r.right<=v.right&&r.top>=v.top&&r.bottom<=v.bottom)return;
                const target=anchor?.isConnected?place(anchor,r.width,el.scrollHeight||r.height):{x:clamp(r.left,v.left,v.right-r.width),y:clamp(r.top,v.top,v.bottom-r.height),w:Math.min(r.width,v.width),h:Math.min(r.height,v.height)};
                el.classList.add('st-popup-fit');for(const [k,value] of Object.entries({position:'fixed',left:target.x+'px',top:target.y+'px',right:'auto',bottom:'auto','max-width':target.w+'px','max-height':target.h+'px','overflow-y':'auto'}))set(el,k,value);
            }else if(!document.documentElement.classList.contains('lm-morph-host')){
                const W=window.SteamClient?.Window,s=screen;if(!W?.MoveTo||!s.availWidth||!s.availHeight)return;
                const width=Math.min(outerWidth||innerWidth,s.availWidth-2*M),height=Math.min(outerHeight||innerHeight,s.availHeight-2*M);
                const x=clamp(screenX,(s.availLeft||0)+M,(s.availLeft||0)+s.availWidth-width-M),y=clamp(screenY,(s.availTop||0)+M,(s.availTop||0)+s.availHeight-height-M);
                const signature=[x,y,width,height].join('/');if(signature!==lastMove&&(x!==screenX||y!==screenY||width!==outerWidth||height!==outerHeight)){lastMove=signature;if(width<(outerWidth||innerWidth)||height<(outerHeight||innerHeight))W.ResizeTo?.(width,height,true);W.MoveTo(x,y,true);}
            }
        };
        function scan(){raf=0;for(const [el,o] of watched)if(!el.isConnected){o.disconnect();watched.delete(el);}for(const el of document.querySelectorAll('.JFSzUCtMXFw-.ready,.tWKaLgB0owM-.ready,.DialogMenuPosition.visible,.utQL2z8t8js-')){if(!watched.has(el)){const o=new MutationObserver(schedule);o.observe(el,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});watched.set(el,o);}fit(el);}}
        function schedule(){if(!raf)raf=requestAnimationFrame(scan);}
        const observer=new MutationObserver(schedule);observer.observe(document.body,{childList:true,subtree:true});
        for(const event of ['pointerdown','focusin'])window.addEventListener(event,capture,true);window.addEventListener('resize',schedule);document.addEventListener('visibilitychange',schedule);
        window.addEventListener('pagehide',()=>{observer.disconnect();for(const o of watched.values())o.disconnect();cancelAnimationFrame(raf);for(const event of ['pointerdown','focusin'])window.removeEventListener(event,capture,true);window.removeEventListener('resize',schedule);document.removeEventListener('visibilitychange',schedule);},{once:true});scan();
    };
    if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
