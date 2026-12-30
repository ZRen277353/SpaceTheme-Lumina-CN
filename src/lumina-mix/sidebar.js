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
        let raf = 0, motion = 0, closeTimer = 0, xNow = null, requestedOpen = false, stopped = false, lastFooter = [], stylesDirty = true;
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
        const nativeMove = x => {
            if (!popup || popup.closed || !geometry) return;
            popup.SteamClient?.Window?.MoveTo(Math.round(x), geometry.y, true);
        };
        const animate = visible => {
            cancelAnimationFrame(motion);
            if (!popup || popup.closed || !geometry) return;
            const W = popup.SteamClient?.Window, surface = mount.querySelector('.st-floating-surface');
            if (!surface || !W?.ShowWindow || !W?.HideWindow) return;
            // Keep native bounds inside Steam. Only its clipped content slides from the client edge.
            const hiddenOffset = (geometry.right ? 1 : -1) * geometry.width;
            const end = visible ? 0 : hiddenOffset, begin = xNow ?? hiddenOffset, t0 = performance.now();
            W.MoveTo?.(geometry.x, geometry.y, true);
            surface.style.transform = 'translate3d(' + begin + 'px,0,0)';
            if (visible) { W.SetResizeGrip?.(0, 0); W.ShowWindow(); W.BringToFront?.(2); }
            const tick = now => {
                const p = reduced.matches ? 1 : Math.min(1, (now - t0) / 220), k = 1 - Math.pow(1 - p, 3);
                xNow = begin + (end - begin) * k;
                surface.style.transform = 'translate3d(' + xNow + 'px,0,0)';
                if (p < 1) motion = requestAnimationFrame(tick);
                else { motion = 0; if (!visible) W.HideWindow(); }
            };
            motion = requestAnimationFrame(tick);
        };
        function setOpen(value) {
            requestedOpen = value;
            if (value && (!enabled || !ensurePopup() || !mount.querySelector('.jsz9DAW75D8-') || !popup.SteamClient?.Window)) return;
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
        const layout = () => {
            if (!frame || !edge) return;
            const r = frame.getBoundingClientRect(), css = getComputedStyle(document.documentElement);
            const right = css.getPropertyValue('--st-option-sidebarOnRight').trim() === 'on';
            const list = document.querySelector('.uht8-6ZJUF0-'), root = document.querySelector(ROOT);
            const fixed = parseFloat(css.getPropertyValue('--st-fixed-sidebar-width'));
            const stored = root?.style.getPropertyValue('--st-sidebar-width') || list?.style.width || '';
            const width = Math.round(Math.min(innerWidth * .8, Math.max(220, stored.endsWith('%') ? r.width * parseFloat(stored) / 100 : parseFloat(stored) || fixed || 256)));
            const top = Math.max(8, Math.round(r.top)), height = Math.max(120, Math.round(Math.min(r.bottom, innerHeight - 12) - top));
            const x = Math.round(screenX + (right ? r.right - width - 8 : r.left + 8)), y = Math.round(screenY + top);
            const next = { x, y, width, height, right };
            const changed = JSON.stringify(geometry) !== JSON.stringify(next); if (changed && !opened) xNow = null; geometry = next;
            for (const [key, value] of Object.entries({ top: top + 'px', height: height + 'px', left: (right ? innerWidth - 12 : 0) + 'px' })) {
                if (edge.style[key] !== value) edge.style[key] = value;
            }
            if (popup && !popup.closed && changed) {
                popup.SteamClient?.Window?.ResizeTo(width, height, true);
                if (opened) { cancelAnimationFrame(motion); motion = 0; nativeMove(x); xNow = 0; const surface = mount?.querySelector('.st-floating-surface'); if (surface) surface.style.transform = 'translate3d(0,0,0)'; }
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
                dimensions: { width: geometry.width, height: geometry.height, left: geometry.x, top: geometry.y },
                html_class: 'client_chat_frame fullheight st-sidebar-window', body_class: 'DesktopUI fullheight', popup_class: 'st-floating-root'
            });
            if (!win || !element) return false;
            popup = win; mount = element; stylesDirty = true; syncStyles(); window.SpaceThemeInstallInteractions?.(win);
            try {
                const root = ReactDOM.createRoot(document.createElement('div'));
                root.render(renderPortal());
                bridge = { update: () => root.render(renderPortal()), dispose: () => root.unmount() };
            } catch (error) { console.error('[SpaceTheme] Could not mount floating list', error); }
            if (!bridge) { win.close(); popup = mount = null; return false; }
            win.addEventListener('message', e => { if (e.data === 'popup-created') { win.SteamClient?.Window?.SetResizeGrip?.(0, 0); if (requestedOpen) { opened = false; setOpen(true); } else win.SteamClient?.Window?.HideWindow(); } });
            const doc = win.document;
            doc.addEventListener('pointerover', () => { hovered = true; cancelClose(); }, true);
            doc.addEventListener('pointermove', () => { hovered = true; cancelClose(); }, true);
            doc.addEventListener('pointerout', e => { if (!e.relatedTarget) { hovered = false; closeLater(); } }, true);
            doc.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); hovered = false; setOpen(false); } }, true);
            doc.addEventListener('focusout', closeLater, true);
            const footerObserver = new MutationObserver(buildFooter); footerObserver.observe(mount, { childList: true, subtree: true });
            win.addEventListener('unload', () => { footerObserver.disconnect(); bridge?.dispose(); bridge = null; popup = mount = null; opened = false; }, { once: true });
            // A hidden native window never remains over Steam after the slide-out finishes.
            xNow = null; win.SteamClient?.Window?.HideWindow();
            return true;
        }
        const destroy = () => {
            cancelClose(); cancelAnimationFrame(motion); requestedOpen = opened = hovered = false;
            const win = popup; bridge?.dispose(); bridge = null; popup = mount = null; win?.close(); edge?.remove(); edge = null; geometry = null;
            document.body.classList.remove('st-floating-sidebar-open');
        };
        function refresh() {
            raf = 0; if (stopped) return;
            const hidden = [...document.querySelectorAll(ROOT)].some(el => el.style.display === 'none');
            const next = hidden && getComputedStyle(document.documentElement).getPropertyValue('--st-hover-sidebar').trim() === '1' && !document.querySelector('.MillenniumSettings');
            frame = document.querySelector('.XE0-5ReyAJc-'); enabled = !!next && !!frame;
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
        window.addEventListener('resize', () => { if (opened) setOpen(false); schedule(); });
        window.addEventListener('message', e => { if (e.data === 'window_moved' || e.data === 'window_resized') { if (opened) setOpen(false); schedule(); } });
        document.addEventListener('visibilitychange', () => { if (document.hidden) setOpen(false); });
        window.addEventListener('st-library-sidebar-ready', schedule);
        window.addEventListener('pagehide', () => { stopped = true; destroy(); observer.disconnect(); styles.disconnect(); options.disconnect(); cancelAnimationFrame(raf); }, { once: true });
        schedule();
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
