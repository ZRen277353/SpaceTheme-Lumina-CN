/* A native owned CEF window; React portals keep Steam's real list and handlers alive. */
(() => {
    if (window.__spaceThemeFloatingSidebar) return;
    const start = () => {
        if (!document.documentElement.classList.contains('MillenniumWindow_MainSteamWindow')) return;
        window.__spaceThemeFloatingSidebar = true;
        const React = window.opener?.SP_REACT, ReactDOM = window.opener?.SP_REACTDOM;
        if (!React || !ReactDOM) return;
        const ROOT = '.HlxcAb-IEBU-', MENU = '.lm-morph.open, .JFSzUCtMXFw-.ready, .tWKaLgB0owM-.ready, .DialogMenuPosition.visible, .utQL2z8t8js-';
        let popup, mount, bridge, edge, geometry, frame, enabled = false, opened = false, hovered = false;
        let raf = 0, motion = 0, closeTimer = 0, reveal = 0, requestedOpen = false, stopped = false, lastFooter = [], stylesDirty = true;
        let motionClock = window, parentDetails = null, detailsTicket = 0, boundsKey = '', measuredList = null, popupReady = false;
        const metricKey = 'SpaceTheme.FloatingSidebarMetrics.v1';
        let libraryMetrics = null;
        try { const saved = JSON.parse(localStorage.getItem(metricKey)); if (saved && ['left','right','top','bottom','gamesBottom','footerTop','basisGap','width'].every(k => Number.isFinite(saved[k]) && Math.abs(saved[k]) < 10000)) libraryMetrics = saved; } catch {}
        const cancelMotion = () => { motionClock.cancelAnimationFrame(motion); motion = 0; };
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const fiber = el => el && el[Object.keys(el).find(k => k.startsWith('__reactFiber'))];
        const cancelClose = () => { clearTimeout(closeTimer); closeTimer = 0; };
        const hostProps = selector => fiber(document.querySelector(selector))?.memoizedProps;
        const footerSelectors = ['.lTKivHuJlDM-', '.h6ztqgqtW-M-', '.alU3I0pZ40g-', '.DzHIT5Uwdts-'];
        const renderHost = (selector, key) => {
            const el = document.querySelector(selector), f = fiber(el);
            return f?.tag === 5 ? React.createElement(f.type, { ...f.memoizedProps, key }) : null;
        };
        class ListBoundary extends React.Component {
            constructor(props) { super(props); this.state = { failed: false }; }
            static getDerivedStateFromError() { return { failed: true }; }
            componentDidCatch(error) { console.error('[SpaceTheme] Floating sidebar render failed', error); if (edge) edge.title = '游戏列表暂时不可用，请打开库后重试'; }
            render() { return this.state.failed ? null : this.props.children; }
        }
        const renderPortal = () => {
            if (!popup || popup.closed || !mount) return null;
            const games = window.SpaceThemeLibrarySidebar?.render();
            if (!games) return null;
            let tree = React.createElement('div', { className: 'st-floating-surface' },
                React.createElement('div', { className: 'uht8-6ZJUF0- st-floating-games' }, games),
                React.createElement('div', { className: 'st-floating-footer' }, footerSelectors.map(renderHost)));
            // Steam contexts carrying an owner window must point at the portal's native window.
            for (let f = fiber(document.querySelector(ROOT) || frame); f; f = f.return) {
                if (f.tag !== 10 || !f.memoizedProps || !('value' in f.memoizedProps)) continue;
                const original = f.memoizedProps.value;
                const value = original?.ownerWindow?.document ? { ...original, ownerWindow: popup } : original;
                tree = React.createElement(f.type, { value }, tree);
            }
            return ReactDOM.createPortal(React.createElement(ListBoundary, null, tree), mount, 'st-floating-library');
        };
        const activeMenus = () => {
            try { return [...window.opener.g_PopupManager.GetPopups()].some(p => p.window !== popup && p.window?.document.hasFocus() && p.window.document.querySelector(MENU)); } catch { return false; }
        };
        const hold = () => hovered || activeMenus() || (popup?.document.hasFocus() && popup.document.activeElement?.matches('input:focus, textarea:focus, [contenteditable="true"]:focus'));
        const closeLater = () => { if (opened && !closeTimer) closeTimer = setTimeout(() => { closeTimer = 0; if (!hold()) setOpen(false); }, 380); };
        const refreshParentDetails = () => {
            const id = ++detailsTicket;
            Promise.resolve(window.SteamClient?.Window?.GetWindowRestoreDetails?.()).then(details => {
                if (!stopped && id === detailsTicket) { parentDetails = details; boundsKey = ''; if (geometry && popup && !popup.closed) applyReveal(reveal); }
            }).catch(() => {});
        };
        const applyReveal = value => {
            reveal = Math.max(0, Math.min(1, value));
            if (!popup || popup.closed || !geometry || !mount) return;
            const W = popup.SteamClient?.Window, surface = mount.querySelector('.st-floating-surface');
            if (!W || !surface) return;
            const width = Math.max(1, Math.round(geometry.width * reveal));
            const left = geometry.x + (geometry.right ? geometry.width - width : 0);
            const key = [left, geometry.y, width, geometry.height].join('/');
            // A real CEF window can paint black beneath transparent DOM. Never expose its unrevealed area.
            if (key !== boundsKey) {
                boundsKey = key;
                if (parentDetails != null && W.PositionWindowRelative) W.PositionWindowRelative(parentDetails, left - screenX, geometry.y - screenY, width, geometry.height);
                else { W.ResizeTo?.(width, geometry.height, true); W.MoveTo?.(left, geometry.y, true); }
            }
            const offset = geometry.right ? 0 : width - geometry.width;
            surface.style.transform = 'translate3d(' + offset + 'px,0,0)';
        };
        const animate = visible => {
            cancelMotion();
            if (!popup || popup.closed || !geometry) return;
            const W = popup.SteamClient?.Window;
            if (!W?.ShowWindow || !W?.HideWindow) return;
            motionClock = popup.requestAnimationFrame ? popup : window;
            const begin = reveal, end = visible ? 1 : 0, t0 = motionClock.performance.now();
            applyReveal(begin);
            if (visible) { W.SetResizeGrip?.(0, 0); W.ShowWindow(); W.BringToFront?.(2); }
            const tick = now => {
                const p = reduced.matches ? 1 : Math.max(0, Math.min(1, (now - t0) / 200));
                applyReveal(begin + (end - begin) * (1 - Math.pow(1 - p, 3)));
                if (p < 1) motion = motionClock.requestAnimationFrame(tick);
                else { motion = 0; if (!visible) W.HideWindow(); }
            };
            motion = motionClock.requestAnimationFrame(tick);
        };
        function setOpen(value) {
            requestedOpen = value;
            if (value && (!enabled || !ensurePopup() || !popupReady || !mount.querySelector('.jsz9DAW75D8-') || !popup.SteamClient?.Window)) return;
            if (opened === value) return;
            if (value) { syncStyles(); layout(); bridge?.update(); }
            opened = value; cancelClose();
            document.body.classList.toggle('st-floating-sidebar-open', value);
            edge?.setAttribute('aria-expanded', String(value));
            animate(value);
        }
        const syncStyles = () => {
            if (!popup || popup.closed || !stylesDirty) return;
            stylesDirty = false;
            const doc = popup.document, root = doc.documentElement;
            const computed = getComputedStyle(document.documentElement);
            for (const key of computed) if (key.startsWith('--st-') || key.startsWith('--lm-')) root.style.setProperty(key, computed.getPropertyValue(key));
            root.lang = document.documentElement.lang; root.dir = document.documentElement.dir;
            // Copy style nodes only, never scripts or extension DOM.
            const nodes = [...document.head.querySelectorAll('style, link[rel="stylesheet"]')];
            const signature = nodes.map(n => n.href || n.textContent).join('\n');
            if (doc.__stStyleSignature === signature) return;
            doc.__stStyleSignature = signature;
            for (const n of doc.querySelectorAll('[data-st-sidebar-style]')) n.remove();
            for (const n of nodes) { const copy = n.cloneNode(true); copy.setAttribute('data-st-sidebar-style', ''); doc.head.appendChild(copy); }
        };
        const rememberLibrary = () => {
            if (!frame) return;
            const list = document.querySelector('.uht8-6ZJUF0-');
            if (list !== measuredList) { if (measuredList) sizes.unobserve(measuredList); measuredList = list; if (list) sizes.observe(list); }
            const r = frame.getBoundingClientRect(), box = list?.getBoundingClientRect();
            if (!box?.width || !box.height || !r.width || !r.height || list.closest(ROOT)?.style.display === 'none') return;
            const footer = footerSelectors.slice(0,1).concat(footerSelectors.slice(3)).map(s => document.querySelector(s)?.getBoundingClientRect()).filter(b => b?.width && b.height);
            const bottom = Math.max(box.bottom, ...footer.map(b => b.bottom));
            const footerTop = footer.length ? Math.min(...footer.map(b => b.top)) : box.bottom;
            const next = { left:box.left-r.left, right:r.right-box.right, top:box.top-r.top, bottom:r.bottom-bottom,
                gamesBottom:r.bottom-box.bottom, footerTop:r.bottom-footerTop,
                basisGap:r.width-(list.parentElement?.getBoundingClientRect().width || r.width), width:box.width };
            if (JSON.stringify(next) !== JSON.stringify(libraryMetrics)) { libraryMetrics = next; try { localStorage.setItem(metricKey, JSON.stringify(next)); } catch {} }
        };
        const layout = () => {
            if (!frame || !edge) return;
            const r = frame.getBoundingClientRect(), css = getComputedStyle(document.documentElement);
            const right = css.getPropertyValue('--st-option-sidebarOnRight').trim() === 'on';
            const list = document.querySelector('.uht8-6ZJUF0-'), root = document.querySelector(ROOT), m = libraryMetrics;
            const fixed = css.getPropertyValue('--st-sidebar-fixed').trim() === '1';
            const stored = list?.style.width || root?.style.getPropertyValue('--st-sidebar-width') || '';
            const percent = stored.endsWith('%') ? parseFloat(stored) : window.SpaceThemeLibrarySidebar?.widthPercent?.();
            const basis = Math.max(1, r.width - (m?.basisGap || 0));
            const desired = fixed ? parseFloat(css.getPropertyValue('--st-fixed-sidebar-width')) || 256
                : Number.isFinite(percent) ? basis * percent / 100 : parseFloat(stored) || m?.width || 272;
            // Steam's native list uses a 256px minimum and min(50%, 100% - 400px) maximum.
            const width = Math.round(Math.max(Math.min(256, r.width), Math.min(desired, basis / 2, basis - 400)));
            const top = Math.max(0, Math.round(r.top + (m?.top || 0)));
            const bottom = Math.min(innerHeight, r.bottom - (m?.bottom || 0)), height = Math.max(1, Math.round(bottom - top));
            const inset = m ? Math.min(m.left, m.right) : 0;
            const x = Math.round(screenX + (right ? r.right - inset - width : r.left + inset)), y = Math.round(screenY + top);
            const gameHeight = m ? Math.max(1, Math.round(r.bottom - m.gamesBottom - top)) : null;
            const footerTop = m ? Math.max(0, Math.round(r.bottom - m.footerTop - top)) : null;
            const next = { x, y, width, height, right, gameHeight, footerTop };
            const changed = JSON.stringify(geometry) !== JSON.stringify(next); geometry = next;
            for (const [key, value] of Object.entries({ top:top+'px', height:height+'px', left:(right ? innerWidth-12 : 0)+'px' })) if (edge.style[key] !== value) edge.style[key] = value;
            if (popup && !popup.closed && changed) {
                const style = popup.document.documentElement.style;
                for (const [key, value] of Object.entries({'--st-drawer-width':width+'px','--st-drawer-height':height+'px','--st-drawer-games-height':gameHeight == null ? 'auto' : gameHeight+'px','--st-drawer-footer-top':footerTop == null ? 'auto' : footerTop+'px'})) if (style.getPropertyValue(key) !== value) style.setProperty(key,value);
                popup.document.documentElement.classList.toggle('st-drawer-measured', !!m);
                applyReveal(reveal);
            }
        };
        const buildFooter = () => {
            if (!popup || popup.closed) return;
            window.SpaceThemeBuildUserPanel?.(popup.document);
            if (mount.querySelector('.jsz9DAW75D8-')) window.SpaceThemeSetupGameHovers?.(popup.document);
            // interactions.js installs the downloads button inside this document too.
            if (requestedOpen && !opened) setOpen(true);
        };
        function ensurePopup() {
            if (popup && !popup.closed && bridge) return true;
            const api = window.SpaceThemeLibrarySidebar;
            let games;
            try { games = api?.render(); } catch (error) { console.error('[SpaceTheme] Floating game list unavailable', error); return false; }
            if (!games || !geometry) return false;
            const manager = window.opener?.g_PopupManager;
            if (typeof manager?.constructor?.CreatePopup !== 'function') return false;
            const { popup: win, element } = manager.constructor.CreatePopup('SpaceThemeFloatingSidebar', {
                title: 'SpaceTheme Library Drawer', owner_window: window.opener,
                window_opener_id: window.SteamClient?.Browser?.GetBrowserID?.(),
                parent_container_popup_id: window.SteamClient?.Browser?.GetBrowserID?.(),
                eCreationFlags: 2 | 8 | 16384 | 65536 | 524288 | 4194304 | 33554432,
                dimensions: { width: 1, height: geometry.height, left: geometry.x + (geometry.right ? geometry.width - 1 : 0), top: geometry.y },
                html_class: 'client_chat_frame fullheight st-sidebar-window', body_class: 'DesktopUI fullheight', popup_class: 'st-floating-root'
            });
            if (!win || !element) return false;
            popup = win; mount = element; popupReady = false; boundsKey = ''; stylesDirty = true; syncStyles();
            const style = win.document.documentElement.style;
            style.setProperty('--st-drawer-width', geometry.width + 'px'); style.setProperty('--st-drawer-height', geometry.height + 'px');
            style.setProperty('--st-drawer-games-height', geometry.gameHeight == null ? 'auto' : geometry.gameHeight + 'px'); style.setProperty('--st-drawer-footer-top', geometry.footerTop == null ? 'auto' : geometry.footerTop + 'px');
            win.document.documentElement.classList.toggle('st-drawer-measured', !!libraryMetrics);
            window.SpaceThemeInstallInteractions?.(win);
            try {
                const root = ReactDOM.createRoot(document.createElement('div'));
                root.render(renderPortal());
                bridge = { update: () => root.render(renderPortal()), dispose: () => root.unmount() };
            } catch (error) { console.error('[SpaceTheme] Could not mount floating list', error); }
            if (!bridge) { win.close(); popup = mount = null; return false; }
            win.addEventListener('message', e => { if (e.data === 'popup-created') { popupReady = true; win.SteamClient?.Window?.SetResizeGrip?.(0, 0); if (requestedOpen) setOpen(true); else win.SteamClient?.Window?.HideWindow(); } });
            const doc = win.document;
            doc.addEventListener('pointerover', () => { hovered = true; cancelClose(); }, true);
            doc.addEventListener('pointermove', () => { hovered = true; cancelClose(); }, true);
            doc.addEventListener('pointerout', e => { if (!e.relatedTarget) { hovered = false; closeLater(); } }, true);
            doc.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); hovered = false; setOpen(false); } }, true);
            doc.addEventListener('focusout', closeLater, true);
            const footerObserver = new MutationObserver(buildFooter); footerObserver.observe(mount, { childList: true, subtree: true });
            win.addEventListener('unload', () => { footerObserver.disconnect(); bridge?.dispose(); bridge = null; popup = mount = null; opened = false; }, { once: true });
            // A hidden native window never remains over Steam after the slide-out finishes.
            reveal = 0; win.SteamClient?.Window?.HideWindow();
            return true;
        }
        const destroy = () => {
            cancelClose(); cancelMotion(); reveal = 0; boundsKey = ''; requestedOpen = opened = hovered = popupReady = false;
            const win = popup; bridge?.dispose(); bridge = null; popup = mount = null; win?.close(); edge?.remove(); edge = null; geometry = null;
            document.body.classList.remove('st-floating-sidebar-open');
        };
        function refresh() {
            raf = 0; if (stopped) return;
            const hidden = [...document.querySelectorAll(ROOT)].some(el => el.style.display === 'none');
            const next = hidden && getComputedStyle(document.documentElement).getPropertyValue('--st-hover-sidebar').trim() === '1' && !document.querySelector('.MillenniumSettings');
            frame = document.querySelector('.XE0-5ReyAJc-'); rememberLibrary(); enabled = !!next && !!frame;
            if (!enabled) { if (edge || popup) destroy(); return; }
            if (!edge) {
                edge = document.createElement('button'); edge.type = 'button'; edge.className = 'st-sidebar-edge';
                edge.setAttribute('aria-label', '展开游戏侧边栏'); edge.setAttribute('aria-expanded', 'false');
                edge.addEventListener('pointerenter', () => setOpen(true)); edge.addEventListener('click', () => setOpen(true)); edge.addEventListener('focus', () => setOpen(true)); edge.addEventListener('pointerleave', closeLater);
                document.body.appendChild(edge);
            }
            layout();
            const props = footerSelectors.map(hostProps);
            if (bridge && props.some((v, i) => v !== lastFooter[i])) { lastFooter = props; bridge.update(); }
            if (popup) syncStyles();
            if (requestedOpen && !opened) setOpen(true);
        }
        const schedule = () => { if (!raf) raf = requestAnimationFrame(refresh); };
        const sizes = new ResizeObserver(schedule); sizes.observe(document.documentElement);
        const changedBounds = () => { refreshParentDetails(); schedule(); };
        const observer = new MutationObserver(records => {
            const changed = records.some(r => r.type === 'attributes'
                ? r.target.matches(ROOT + ', .uht8-6ZJUF0-, .XE0-5ReyAJc-')
                : !r.target.closest?.('.st-sidebar-edge, .st-motion-indicator, .lm-morph'));
            if (changed) schedule();
        });
        observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
        const styles = new MutationObserver(() => { stylesDirty = true; schedule(); }); styles.observe(document.head, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['href','media','disabled'] });
        const options = new MutationObserver(() => { stylesDirty = true; schedule(); }); options.observe(document.documentElement, { attributes: true, attributeFilter: ['style','class','dir'] });
        document.addEventListener('pointermove', e => { if (!opened || e.target === edge) return; hovered = false; closeLater(); }, true);
        window.addEventListener('resize', changedBounds);
        window.addEventListener('message', e => { if (e.data === 'window_moved' || e.data === 'window_resized') changedBounds(); });
        document.addEventListener('visibilitychange', () => { if (document.hidden) setOpen(false); });
        window.addEventListener('st-library-sidebar-ready', schedule);
        window.addEventListener('pagehide', () => { stopped = true; destroy(); observer.disconnect(); styles.disconnect(); options.disconnect(); sizes.disconnect(); ++detailsTicket; cancelAnimationFrame(raf); }, { once: true });
        refreshParentDetails(); schedule();
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
