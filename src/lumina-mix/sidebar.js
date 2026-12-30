/* Stable edge drawer: keep Steam's React tree and promote it to the browser top layer. */
(() => {
    if (window.__spaceThemeDrawer) return;
    const start = () => {
        if (!document.documentElement.classList.contains('MillenniumWindow_MainSteamWindow')) return;
        window.__spaceThemeDrawer = true;
        const ROOT = '.HlxcAb-IEBU-';
        const FOOTER = '.lTKivHuJlDM-, .DzHIT5Uwdts-';
        const MENU = '.lm-morph.open, .JFSzUCtMXFw-.ready, .tWKaLgB0owM-.ready, .DialogMenuPosition.visible';
        let drawer = null, edge = null, frame = null, opened = false, closeTimer = 0, raf = 0, animation = null;
        let point = { x: -100, y: -100 }, bounds = null, suppressEdge = false;
        const elevated = new Map(), menuObservers = new Map(), rootObservers = new Map();
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const setVar = (element, key, value) => { if (element.style.getPropertyValue(key) !== value) element.style.setProperty(key, value); };
        const elevate = element => {
            if (elevated.has(element)) return;
            if (element.matches('.JFSzUCtMXFw-, .tWKaLgB0owM-, .DialogMenuPosition')) {
                const rect=element.getBoundingClientRect();
                setVar(element,'--st-elevated-x',rect.left+'px'); setVar(element,'--st-elevated-y',rect.top+'px'); setVar(element,'--st-elevated-width',rect.width+'px');
            }
            const previous = element.getAttribute('popover');
            const wasOpen = element.matches(':popover-open');
            elevated.set(element, { previous, wasOpen });
            element.classList.add('st-drawer-elevated');
            if (typeof element.showPopover === 'function' && !wasOpen) {
                try { element.setAttribute('popover', 'manual'); element.showPopover(); }
                catch { if (previous === null) element.removeAttribute('popover'); else element.setAttribute('popover', previous); }
            }
        };
        const lower = element => {
            const saved = elevated.get(element);
            if (!saved) return;
            elevated.delete(element);
            if (!saved.wasOpen && element.matches(':popover-open')) { try { element.hidePopover(); } catch {} }
            if (saved.previous === null) element.removeAttribute('popover'); else element.setAttribute('popover', saved.previous);
            element.classList.remove('st-drawer-elevated');
            for (const name of ['--st-elevated-x','--st-elevated-y','--st-elevated-width']) element.style.removeProperty(name);
        };
        const syncMenus = () => {
            if (!opened) return;
            const visible = new Set(document.querySelectorAll(MENU));
            for (const menu of visible) elevate(menu);
            for (const element of elevated.keys()) if (element.matches('.lm-morph, .JFSzUCtMXFw-, .tWKaLgB0owM-, .DialogMenuPosition') && !visible.has(element)) lower(element);
        };
        const inside = (rect, padding = 10) => rect && point.x >= rect.left-padding && point.x <= rect.right+padding && point.y >= rect.top-padding && point.y <= rect.bottom+padding;
        const pointerInside = () => inside(bounds) || (edge && inside(edge.getBoundingClientRect(), 3)) || [...elevated.keys()].some(el => el !== drawer && el.isConnected && inside(el.getBoundingClientRect()));
        const focusInside = () => [...elevated.keys()].some(el => el.contains(document.activeElement));
        const cancelClose = () => { clearTimeout(closeTimer); closeTimer = 0; };
        const close = () => {
            cancelClose(); animation?.cancel(); animation = null;
            if (!opened) return;
            opened = false;
            document.body.classList.remove('st-drawer-open');
            if (edge) { edge.setAttribute('aria-expanded', 'false'); }
            for (const element of [...elevated.keys()].reverse()) lower(element);
        };
        const planClose = () => {
            if (!opened || closeTimer) return;
            closeTimer = setTimeout(() => { closeTimer = 0; if (!pointerInside() && !focusInside()) close(); }, 240);
        };
        const layout = () => {
            if (!drawer || !frame || !edge) return;
            const rect = frame.getBoundingClientRect();
            const width = Math.min(innerWidth * .8, Math.max(220, parseFloat(drawer.style.getPropertyValue('--st-sidebar-width')) || 256));
            const right = getComputedStyle(document.documentElement).getPropertyValue('--st-option-sidebarOnRight').trim() === 'on';
            const left = right ? rect.right - width : rect.left;
            bounds = { left, right: left + width, top: rect.top, bottom: rect.bottom };
            for (const [key,value] of Object.entries({ '--st-drawer-left': left+'px', '--st-drawer-top': rect.top+'px', '--st-drawer-width': width+'px', '--st-drawer-height': rect.height+'px', '--st-drawer-bottom': Math.max(0,innerHeight-rect.bottom)+'px' })) setVar(document.documentElement,key,value);
            setVar(edge, '--st-edge-left', (right ? rect.right : Math.max(0,rect.left-16))+'px');
            const edgeLabel = right ? '‹' : '›';
            if (edge.textContent !== edgeLabel) edge.textContent = edgeLabel;
            const user = document.querySelector('.lTKivHuJlDM-');
            if (user) setVar(document.documentElement, '--st-drawer-user-height', user.getBoundingClientRect().height+'px');
        };
        const open = () => {
            if (suppressEdge || !drawer || !drawer.isConnected || drawer.style.display !== 'none' || document.querySelector('.MillenniumSettings')) return;
            cancelClose();
            if (opened) return;
            layout(); opened = true;
            document.body.classList.add('st-drawer-open');
            edge.setAttribute('aria-expanded', 'true');
            elevate(drawer);
            for (const footer of document.querySelectorAll(FOOTER)) {
                if (getComputedStyle(footer).display !== 'none' && footer.getBoundingClientRect().height > 0) { footer.classList.add('st-drawer-footer'); elevate(footer); }
            }
            syncMenus();
            if (!reduced.matches) {
                const right = getComputedStyle(document.documentElement).getPropertyValue('--st-option-sidebarOnRight').trim() === 'on';
                animation = drawer.animate([{opacity:.4, transform:'translateX('+(right ? 12 : -12)+'px)'},{opacity:1,transform:'none'}], {duration:200,easing:'cubic-bezier(.22,.8,.25,1)'});
            }
        };
        const resize = new ResizeObserver(() => { if (drawer) layout(); });
        const cleanup = () => {
            close(); resize.disconnect();
            if (drawer) drawer.classList.remove('st-drawer-root');
            for (const footer of document.querySelectorAll('.st-drawer-footer')) footer.classList.remove('st-drawer-footer');
            edge?.remove(); edge = null; drawer = null; frame = null; bounds = null;
            document.body.classList.remove('st-drawer-enabled');
        };
        function refresh() {
            raf = 0;
            for (const [root,watcher] of rootObservers) if (!root.isConnected) { watcher.disconnect(); rootObservers.delete(root); }
            for (const root of document.querySelectorAll(ROOT)) if (!rootObservers.has(root)) {
                const watcher = new MutationObserver(schedule);
                watcher.observe(root,{attributes:true,attributeFilter:['style']}); rootObservers.set(root,watcher);
            }
            const enabled = getComputedStyle(document.documentElement).getPropertyValue('--st-hover-sidebar').trim() === '1';
            const candidate = enabled && !document.querySelector('.MillenniumSettings') ? [...document.querySelectorAll(ROOT)].find(el => el.style.display === 'none') || null : null;
            if (candidate !== drawer) {
                cleanup();
                if (candidate) {
                    drawer = candidate; frame = drawer.closest('.XE0-5ReyAJc-');
                    if (!frame) { drawer = null; return; }
                    drawer.classList.add('st-drawer-root');
                    resize.observe(frame);
                    edge = document.createElement('button'); edge.type = 'button'; edge.className = 'st-sidebar-edge';
                    const chinese = /^(zh|schinese|tchinese)/i.test(document.documentElement.lang || '');
                    edge.setAttribute('aria-label',chinese ? '展开游戏侧边栏' : 'Open library sidebar');
                    edge.setAttribute('aria-expanded','false');
                    edge.addEventListener('pointerenter',open); edge.addEventListener('focus',open);
                    edge.addEventListener('pointerleave',() => { suppressEdge = false; });
                    edge.addEventListener('click',() => { suppressEdge = false; open(); });
                    document.body.append(edge); document.body.classList.add('st-drawer-enabled'); layout();
                }
            }
            for (const [menu,observer] of menuObservers) if (!menu.isConnected) { observer.disconnect(); menuObservers.delete(menu); lower(menu); }
            if (drawer) {
                layout();
                for (const menu of document.querySelectorAll('.lm-morph, .JFSzUCtMXFw-, .tWKaLgB0owM-, .DialogMenuPosition')) {
                    if (menuObservers.has(menu)) continue;
                    const observer = new MutationObserver(syncMenus); observer.observe(menu,{attributes:true,attributeFilter:['class']}); menuObservers.set(menu,observer);
                }
                syncMenus();
            }
        }
        function schedule() { if (!raf) raf = requestAnimationFrame(refresh); }
        const moved = event => {
            point = {x:event.clientX,y:event.clientY};
            if (edge && !inside(edge.getBoundingClientRect(),0)) suppressEdge = false;
            if (opened) { if (pointerInside()) cancelClose(); else planClose(); }
        };
        const exited = event => { if (!event.relatedTarget) { point={x:-100,y:-100}; planClose(); } };
        const focused = () => { if (opened && focusInside()) cancelClose(); else planClose(); };
        const key = event => { if (event.key === 'Escape' && opened) { event.preventDefault(); suppressEdge = true; close(); } };
        const observer = new MutationObserver(records => {
            if (records.some(record => !record.target.closest?.('.st-motion-indicator, .st-sidebar-edge'))) schedule();
        });
        observer.observe(document.body,{childList:true,subtree:true});
        const stylesObserver = new MutationObserver(schedule);
        stylesObserver.observe(document.head,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['href','media','disabled']});
        const optionsObserver = new MutationObserver(schedule);
        optionsObserver.observe(document.documentElement,{attributes:true,attributeFilter:['style','class','dir']});
        document.addEventListener('pointermove',moved,true);
        document.addEventListener('pointerover',moved,true);
        document.addEventListener('pointerout',exited,true);
        document.addEventListener('focusin',focused,true);
        document.addEventListener('focusout',focused,true);
        document.addEventListener('keydown',key,true);
        document.addEventListener('load',schedule,true);
        window.addEventListener('resize',layout);
        window.addEventListener('pagehide',() => {
            cleanup(); observer.disconnect(); stylesObserver.disconnect(); optionsObserver.disconnect(); for (const watcher of rootObservers.values()) watcher.disconnect(); for (const observer of menuObservers.values()) observer.disconnect();
            document.removeEventListener('pointermove',moved,true); document.removeEventListener('pointerover',moved,true); document.removeEventListener('pointerout',exited,true);
            document.removeEventListener('focusin',focused,true); document.removeEventListener('focusout',focused,true); document.removeEventListener('keydown',key,true); document.removeEventListener('load',schedule,true);
            window.removeEventListener('resize',layout); cancelAnimationFrame(raf);
        },{once:true});
        schedule();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
})();
