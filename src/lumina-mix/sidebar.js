/* Keep the real React panels in place. Reserve native webview space once per opening. */
(() => {
    if (window.__spaceThemeDrawer) return;
    const start = () => {
        if (!document.documentElement.classList.contains('MillenniumWindow_MainSteamWindow')) return;
        window.__spaceThemeDrawer = true;
        const ROOT = '.HlxcAb-IEBU-', FOOTER = '.lTKivHuJlDM-, .DzHIT5Uwdts-';
        const MENU = '.lm-morph.open, .JFSzUCtMXFw-.ready, .tWKaLgB0owM-.ready, .DialogMenuPosition.visible, .utQL2z8t8js-';
        let drawer, frame, edge, bounds, opened = false, suppress = false, inDocument = true;
        let point = {x:-100,y:-100}, raf = 0, closeTimer = 0, enterTimer = 0;
        const roots = new Map(), menus = new Map(), parts = new Set(), views = new Set();
        const setVar = (el,key,value) => { if(el.style.getPropertyValue(key)!==value) el.style.setProperty(key,value); };
        const inside = (rect,pad=10) => rect && point.x>=rect.left-pad && point.x<=rect.right+pad && point.y>=rect.top-pad && point.y<=rect.bottom+pad;
        const hovered = el => el?.isConnected && el.matches(':hover');
        const activeMenus = () => [...document.querySelectorAll(MENU)].filter(el=>el.getBoundingClientRect().width && getComputedStyle(el).visibility!=='hidden');
        const pointerInside = () => hovered(drawer) || [...parts].some(hovered) || hovered(edge) || (inDocument && inside(bounds)) || activeMenus().some(el=>hovered(el)||(inDocument&&inside(el.getBoundingClientRect())));
        const focusInside = () => [drawer,...parts,...activeMenus()].some(el=>el?.contains(document.activeElement));
        const cancelClose = () => {clearTimeout(closeTimer);closeTimer=0;};
        const clearEnter = () => {clearTimeout(enterTimer);for(const el of [drawer,...parts]) el?.removeAttribute('data-st-drawer-enter');};
        const close = () => {
            cancelClose(); clearEnter(); opened=false;
            document.body.classList.remove('st-drawer-open'); edge?.setAttribute('aria-expanded','false');
            for(const view of views) view.classList.remove('st-drawer-webview');views.clear();
        };
        const planClose = () => {if(opened&&!closeTimer) closeTimer=setTimeout(()=>{closeTimer=0;if(!pointerInside()&&!focusInside())close();},320);};
        const layout = () => {
            if(!drawer||!frame||!edge) return;
            const r=frame.getBoundingClientRect(), right=getComputedStyle(document.documentElement).getPropertyValue('--st-option-sidebarOnRight').trim()==='on';
            const fixed=parseFloat(getComputedStyle(drawer.querySelector('.uht8-6ZJUF0-')||drawer).getPropertyValue('--st-fixed-sidebar-width'));
            const width=Math.min(innerWidth*.8,Math.max(220,(drawer.style.getPropertyValue('--st-sidebar-width').trim().endsWith('%')?r.width*parseFloat(drawer.style.getPropertyValue('--st-sidebar-width'))/100:parseFloat(drawer.style.getPropertyValue('--st-sidebar-width')))||fixed||256));
            const left=right?r.right-width:r.left;
            bounds={left,right:left+width,top:r.top,bottom:r.bottom};
            document.body.classList.toggle('st-drawer-right',right);
            for(const [k,v] of Object.entries({'--st-drawer-left':left+'px','--st-drawer-top':r.top+'px','--st-drawer-width':width+'px','--st-drawer-height':r.height+'px','--st-drawer-bottom':Math.max(0,innerHeight-r.bottom)+'px'}))setVar(document.documentElement,k,v);
            setVar(edge,'--st-edge-left',(right?r.right:Math.max(0,r.left-16))+'px');
            const label=right?'‹':'›';if(edge.textContent!==label)edge.textContent=label;
            const user=document.querySelector('.lTKivHuJlDM-');if(user)setVar(document.documentElement,'--st-drawer-user-height',user.getBoundingClientRect().height+'px');
        };
        const syncParts = () => {
            const next=new Set(document.querySelectorAll(FOOTER));
            for(const el of parts)if(!next.has(el)){el.classList.remove('st-drawer-part');parts.delete(el);}
            for(const el of next)if(!parts.has(el)){parts.add(el);el.classList.add('st-drawer-part');}
        };
        const reserveWebviews = () => {
            if(!opened||!frame)return;
            // Steam embeds the Store as a native child window. A CSS z-index cannot cover it.
            // Change its bounds once, then animate only the sidebar and its bottom controls.
            for(const view of frame.querySelectorAll('.AG1LMhd36Ls-:has(.oQXl-179fS8-)')) {
                if(getComputedStyle(view).display!=='none'){views.add(view);view.classList.add('st-drawer-webview');}
            }
        };
        const open = () => {
            if(suppress||!drawer||!drawer.isConnected||document.querySelector('.MillenniumSettings'))return;
            cancelClose();if(opened)return;
            syncParts();layout();opened=true;document.body.classList.add('st-drawer-open');edge.setAttribute('aria-expanded','true');
            reserveWebviews();
            for(const el of [drawer,...parts])el.setAttribute('data-st-drawer-enter','');
            enterTimer=setTimeout(clearEnter,220);
        };
        const resize=new ResizeObserver(layout);
        const cleanup = () => {
            close();resize.disconnect();drawer?.classList.remove('st-drawer-root');frame?.classList.remove('st-drawer-frame');
            for(const el of parts)el.classList.remove('st-drawer-part');parts.clear();edge?.remove();drawer=frame=edge=bounds=null;
            document.body.classList.remove('st-drawer-enabled','st-drawer-right');
        };
        function refresh(){
            raf=0;
            for(const [root,watch] of roots)if(!root.isConnected){watch.disconnect();roots.delete(root);}
            for(const root of document.querySelectorAll(ROOT))if(!roots.has(root)){const watch=new MutationObserver(schedule);watch.observe(root,{attributes:true,attributeFilter:['style']});roots.set(root,watch);}
            const enabled=getComputedStyle(document.documentElement).getPropertyValue('--st-hover-sidebar').trim()==='1';
            const candidate=enabled&&!document.querySelector('.MillenniumSettings')?[...document.querySelectorAll(ROOT)].find(el=>el.style.display==='none'):null;
            if(candidate!==drawer){
                const keepOpen=opened&&(pointerInside()||hovered(candidate));cleanup();
                if(candidate){
                    drawer=candidate;frame=drawer.closest('.XE0-5ReyAJc-');if(!frame){drawer=null;return;}
                    drawer.classList.add('st-drawer-root');frame.classList.add('st-drawer-frame');resize.observe(frame);
                    edge=document.createElement('button');edge.type='button';edge.className='st-sidebar-edge';
                    edge.setAttribute('aria-label',/^(zh|schinese|tchinese)/i.test(document.documentElement.lang||'')?'展开游戏侧边栏':'Open library sidebar');edge.setAttribute('aria-expanded','false');
                    edge.addEventListener('pointerenter',e=>{moved(e);open();});edge.addEventListener('focus',open);
                    edge.addEventListener('pointerleave',()=>{suppress=false;});edge.addEventListener('click',()=>{suppress=false;open();});
                    document.body.append(edge);document.body.classList.add('st-drawer-enabled');syncParts();layout();if(keepOpen)open();
                }
            }
            if(drawer){syncParts();layout();reserveWebviews();}
            for(const [menu,watch] of menus)if(!menu.isConnected){watch.disconnect();menus.delete(menu);}
            for(const menu of document.querySelectorAll('.lm-morph, .JFSzUCtMXFw-, .tWKaLgB0owM-, .DialogMenuPosition, .utQL2z8t8js-'))if(!menus.has(menu)){const watch=new MutationObserver(()=>{if(opened&&pointerInside())cancelClose();});watch.observe(menu,{attributes:true,attributeFilter:['class']});menus.set(menu,watch);}
        }
        function schedule(){if(!raf)raf=requestAnimationFrame(refresh);}
        function moved(e){inDocument=true;point={x:e.clientX,y:e.clientY};if(edge&&!inside(edge.getBoundingClientRect(),0))suppress=false;if(opened){if(pointerInside())cancelClose();else planClose();}}
        const exited=e=>{if(!e.relatedTarget){point={x:e.clientX,y:e.clientY};inDocument=point.x>0&&point.x<innerWidth&&point.y>0&&point.y<innerHeight&&(inside(bounds,0)||(edge&&inside(edge.getBoundingClientRect(),0)));planClose();}};
        const focus=()=>{if(opened&&focusInside())cancelClose();else planClose();};
        const key=e=>{if(opened&&e.key==='Escape'&&!activeMenus().length){e.preventDefault();suppress=true;close();}};
        const content=new MutationObserver(records=>{if(records.some(r=>!r.target.closest?.('.st-motion-indicator,.st-sidebar-edge')))schedule();});content.observe(document.body,{subtree:true,childList:true});
        const styles=new MutationObserver(schedule);styles.observe(document.head,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['href','media','disabled']});
        const options=new MutationObserver(schedule);options.observe(document.documentElement,{attributes:true,attributeFilter:['style','class','dir']});
        for(const event of ['pointermove','pointerover'])document.addEventListener(event,moved,true);
        document.addEventListener('pointerout',exited,true);document.addEventListener('focusin',focus,true);document.addEventListener('focusout',focus,true);document.addEventListener('keydown',key,true);document.addEventListener('load',schedule,true);window.addEventListener('resize',layout);
        window.addEventListener('pagehide',()=>{cleanup();content.disconnect();styles.disconnect();options.disconnect();for(const watch of [...roots.values(),...menus.values()])watch.disconnect();cancelAnimationFrame(raf);for(const event of ['pointermove','pointerover'])document.removeEventListener(event,moved,true);document.removeEventListener('pointerout',exited,true);document.removeEventListener('focusin',focus,true);document.removeEventListener('focusout',focus,true);document.removeEventListener('keydown',key,true);document.removeEventListener('load',schedule,true);window.removeEventListener('resize',layout);},{once:true});
        schedule();
    };
    if(document.body)start();else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
