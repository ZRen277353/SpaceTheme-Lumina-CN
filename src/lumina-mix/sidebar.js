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
        let raf = 0, motion = 0, hideTimer = 0, closeTimer = 0, requestedOpen = false, stopped = false, lastFooter = [], stylesDirty = true;
        let parentDetails = null, detailsTicket = 0, boundsKey = '', measuredList = null, measuredFooter = [], popupReady = false;
        let stylesReady = false, styleTicket = 0, footerSizes = null;
        const metricKey = 'SpaceTheme.FloatingSidebarMetrics.v3';
        let libraryMetrics = null;
        try { const saved = JSON.parse(localStorage.getItem(metricKey)); if (saved && ['left','right','top','bottom','gamesBottom','basisGap','width','userTop','userHeight','listFooterGap'].every(k => Number.isFinite(saved[k]) && Math.abs(saved[k]) < 10000)) libraryMetrics = saved; } catch {}
        const cancelMotion = () => { if (popup && !popup.closed) popup.cancelAnimationFrame(motion); motion = 0; clearTimeout(hideTimer); hideTimer = 0; };
        const reduced = matchMedia('(prefers-reduced-motion: reduce)');
        const fiber = el => el && el[Object.keys(el).find(k => k.startsWith('__reactFiber'))];
        const cancelClose = () => { clearTimeout(closeTimer); closeTimer = 0; };
        // Read the committed branch; DOM fiber/props expandos can retain an older alternate.
        const currentFiber = el => {
            const original = fiber(el), alternate = original?.alternate;
            if (!alternate) return original;
            let a = original, b = alternate;
            for (let depth = 0; a.return && depth < 128; depth++) {
                const parent = a.return, other = parent.alternate;
                if (!other) { if (parent.return) { a = b = parent.return; continue; } break; }
                if (parent.child === other.child) {
                    for (let child = parent.child; child; child = child.sibling) {
                        if (child === a) return original;
                        if (child === b) return alternate;
                    }
                    return original;
                }
                if (a.return !== b.return) { a = parent; b = other; continue; }
                let found = false;
                for (const branch of [parent, other]) {
                    for (let child = branch.child; child; child = child.sibling) {
                        if (child === a) { a = branch; b = branch.alternate; found = true; break; }
                        if (child === b) { b = branch; a = branch.alternate; found = true; break; }
                    }
                    if (found) break;
                }
                if (!found) return original;
            }
            return a.stateNode?.current === a ? original : alternate;
        };
        const currentProps = el => currentFiber(el)?.memoizedProps;
        const hostProps = selector => currentProps(document.querySelector(selector));
        const footerSelectors = ['.lTKivHuJlDM-', '.h6ztqgqtW-M-', '.alU3I0pZ40g-', '.DzHIT5Uwdts-'];
        const renderHost = (selector, key) => {
            const el = document.querySelector(selector), f = fiber(el);
            return f?.tag === 5 ? React.createElement(f.type, { ...currentProps(el), key }) : null;
        };
        class ListBoundary extends React.Component {
            constructor(props) { super(props); this.state = { failed: false }; }
            static getDerivedStateFromError() { return { failed: true }; }
            componentDidCatch(error) { console.error('[SpaceTheme] Floating sidebar render failed', error); if (edge) edge.title = '游戏列表暂时不可用，请打开库后重试'; }
            render() { return this.state.failed ? null : this.props.children; }
        }
        // The live footer owns its height. A cached Library download state can be stale
        // when a download starts, completes or is paused from another page.
        const syncFooter = () => {
            if (!popup || popup.closed || !mount) return;
            const footer = mount.querySelector('.st-floating-footer');
            if (!footer) return;
            const height = footer.querySelector('.DzHIT5Uwdts-')?.getBoundingClientRect().height || 0;
            const gap = height > 0 ? '6px' : '0px';
            if (footer.style.getPropertyValue('--st-drawer-footer-gap') !== gap) footer.style.setProperty('--st-drawer-footer-gap', gap);
        };
        const bindFooter = footer => {
            footerSizes?.disconnect(); footerSizes = null;
            if (!footer || !popup || popup.closed) return;
            footerSizes = new popup.ResizeObserver(syncFooter);
            footerSizes.observe(footer);
            const downloads = footer.querySelector('.DzHIT5Uwdts-');
            if (downloads) footerSizes.observe(downloads);
            syncFooter();
        };
        const renderPortal = () => {
            if (!popup || popup.closed || !mount) return null;
            const games = window.SpaceThemeLibrarySidebar?.render();
            if (!games) return null;
            let tree = React.createElement('div', { className: 'st-floating-surface' },
                React.createElement('div', { className: 'uht8-6ZJUF0- st-floating-games' }, games),
                React.createElement('div', { className: 'st-floating-footer', ref: bindFooter }, footerSelectors.map(renderHost)));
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
                if (!stopped && id === detailsTicket) { parentDetails = details; boundsKey = ''; if (geometry && popup && !popup.closed) applyBounds(); }
            }).catch(() => {});
        };
        // Native bounds change only with Library/client geometry, never on animation frames.
        const applyBounds = () => {
            if (!popup || popup.closed || !popupReady || !geometry) return;
            const W = popup.SteamClient?.Window;
            if (!W) return;
            const {x,y,width,height} = geometry, key = [x,y,width,height].join('/');
            // CEF screenX/screenY can lag PositionWindowRelative during startup or
            // restore. Menus use the requested drawer origin, bounded by this client.
            popup.SpaceThemePopupLayout?.setNativeBounds({x,y,width,height}, window);
            if (key === boundsKey) return;
            boundsKey = key;
            if (parentDetails != null && W.PositionWindowRelative) W.PositionWindowRelative(parentDetails, x-screenX, y-screenY, width, height);
            else { W.ResizeTo?.(width,height,true); W.MoveTo?.(x,y,true); }
        };
        const animate = visible => {
            cancelMotion();
            if (!popup || popup.closed || !geometry) return;
            const win = popup, root = win.document.documentElement, W = win.SteamClient?.Window;
            if (!W?.ShowWindow || !W?.HideWindow) return;
            applyBounds();
            if (visible) {
                W.SetResizeGrip?.(0,0);
                W.ShowWindow(); W.BringToFront?.(2);
                if (reduced.matches) root.classList.add('st-drawer-visible');
                else motion = win.requestAnimationFrame(() => {
                    // Let the newly shown composited browser paint its closed state first.
                    motion = win.requestAnimationFrame(() => { motion = 0; if (opened && popup === win) root.classList.add('st-drawer-visible'); });
                });
            } else {
                root.classList.remove('st-drawer-visible');
                if (reduced.matches) W.HideWindow();
                else hideTimer = setTimeout(() => { hideTimer = 0; if (!opened && popup === win) W.HideWindow(); },210);
            }
        };
        function setOpen(value) {
            requestedOpen = value;
            if (value && (!enabled || !ensurePopup() || !popupReady || !stylesReady || !mount.querySelector('.jsz9DAW75D8-') || !popup.SteamClient?.Window)) return;
            if (opened === value) return;
            if (value) { syncStyles(); layout(); syncFooter(); }
            opened = value; cancelClose();
            document.body.classList.toggle('st-floating-sidebar-open', value);
            edge?.setAttribute('aria-expanded', String(value));
            animate(value);
        }
        const snapshotSheet = (sheet, base, seen = new Set()) => {
            if (!sheet || seen.has(sheet)) return '';
            seen.add(sheet);
            const absoluteURLs = text => text.replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^\s)]+))\s*\)/gi, (token, a, b, c) => {
                const url = a ?? b ?? c;
                if (!url || /^(?:data:|blob:|#)/i.test(url)) return token;
                try { return 'url(' + JSON.stringify(new URL(url, base).href) + ')'; } catch { return token; }
            });
            return [...sheet.cssRules].map(rule => {
                if (rule.type !== 3) return absoluteURLs(rule.cssText);
                if (!rule.styleSheet) throw new Error('Stylesheet import is still loading');
                let css = snapshotSheet(rule.styleSheet, rule.href || base, seen);
                if (rule.media?.mediaText && rule.media.mediaText !== 'all') css = '@media ' + rule.media.mediaText + '{' + css + '}';
                if (rule.supportsText) css = '@supports (' + rule.supportsText + '){' + css + '}';
                if (rule.layerName != null) css = '@layer ' + rule.layerName + '{' + css + '}';
                return css;
            }).join('\n');
        };
        const syncStyles = () => {
            if (!popup || popup.closed || !stylesDirty) return;
            stylesDirty = false;
            const win = popup, doc = win.document, root = doc.documentElement;
            const computed = getComputedStyle(document.documentElement);
            for (const key of computed) if (key.startsWith('--st-') || key.startsWith('--lm-')) root.style.setProperty(key, computed.getPropertyValue(key));
            root.lang = document.documentElement.lang; root.dir = document.documentElement.dir;
            const nodes = [...document.head.querySelectorAll('style, link[rel="stylesheet"]')];
            const signature = nodes.map(n => [n.href || n.textContent, n.media || '', !!n.disabled].join('|')).join('\n');
            if (doc.__stStyleSignature === signature) return;
            const ticket = ++styleTicket; stylesReady = false;
            const waitForLink = link => new Promise(resolve => {
                link.addEventListener('load', resolve, { once:true });
                link.addEventListener('error', resolve, { once:true });
            });
            const pending = nodes.filter(n => n.tagName === 'LINK' && !n.sheet && !n.disabled);
            if (pending.length) {
                Promise.all(pending.map(waitForLink)).then(() => {
                    if (stopped || popup !== win || win.closed || ticket !== styleTicket) return;
                    stylesDirty = true; syncStyles();
                });
                return;
            }
            doc.__stStyleSignature = signature;
            const previous = [...doc.querySelectorAll('[data-st-sidebar-style]')], copies = [], waiting = [];
            for (const n of nodes) {
                if (n.disabled) continue;
                let css;
                try { css = snapshotSheet(n.sheet, n.sheet?.href || document.baseURI); } catch {}
                const copy = doc.createElement(css != null ? 'style' : n.tagName);
                if (css != null) { copy.textContent = css; if (n.media) copy.media = n.media; }
                else {
                    for (const attr of n.attributes) copy.setAttribute(attr.name, attr.value);
                    if (n.tagName === 'STYLE') copy.textContent = n.textContent;
                    else { copy.href = n.href; waiting.push(waitForLink(copy)); }
                }
                copy.setAttribute('data-st-sidebar-style', ''); copies.push(copy); doc.head.appendChild(copy);
            }
            const ready = () => {
                if (stopped || popup !== win || win.closed || ticket !== styleTicket) { copies.forEach(n => n.remove()); return; }
                previous.forEach(n => n.remove()); stylesReady = true; buildFooter();
            };
            if (waiting.length) Promise.all(waiting).then(ready); else queueMicrotask(ready);
        };
        const rememberLibrary = () => {
            if (!frame) return;
            const list = document.querySelector('.uht8-6ZJUF0-');
            if (list !== measuredList) { if (measuredList) sizes.unobserve(measuredList); measuredList = list; if (list) sizes.observe(list); }
            const r = frame.getBoundingClientRect(), box = list?.getBoundingClientRect();
            if (!box?.width || !box.height || !r.width || !r.height || list.closest(ROOT)?.style.display === 'none') return;
            const footerEls = [footerSelectors[0], footerSelectors[3]].map(s => document.querySelector(s)).filter(Boolean);
            for (const el of measuredFooter) if (!footerEls.includes(el)) sizes.unobserve(el);
            for (const el of footerEls) if (!measuredFooter.includes(el)) sizes.observe(el);
            measuredFooter = footerEls;
            const user = document.querySelector(footerSelectors[0])?.getBoundingClientRect();
            const downloads = document.querySelector(footerSelectors[3])?.getBoundingClientRect();
            const footer = [user, downloads].filter(b => b?.width && b.height);
            const bottom = Math.max(box.bottom, ...footer.map(b => b.bottom));
            const footerTop = footer.length ? Math.min(...footer.map(b => b.top)) : box.bottom;
            const scroll = list.querySelector('.jsz9DAW75D8- .lg6-cwV02aQ-')?.getBoundingClientRect();
            const listFooterGap = scroll?.height && footer.length ? Math.max(0, footerTop - scroll.bottom) : 0;
            const next = { left:box.left-r.left, right:r.right-box.right, top:box.top-r.top, bottom:r.bottom-bottom,
                gamesBottom:r.bottom-box.bottom,
                userTop:user?.height ? r.bottom-user.top : 0, userHeight:user?.height || 0,
                basisGap:r.width-(list.parentElement?.getBoundingClientRect().width || r.width), width:box.width, listFooterGap };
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
            const footerBottom = m?.userHeight ? Math.max(0, Math.round(height - (r.bottom - m.userTop - top + m.userHeight))) : 0;
            const next = { x, y, width, height, right, gameHeight, footerBottom,
                listFooterGap:m?.listFooterGap || 0,
                userHeight:m?.userHeight ?? null };
            const changed = JSON.stringify(geometry) !== JSON.stringify(next); geometry = next;
            for (const [key, value] of Object.entries({ top:top+'px', height:height+'px', left:(right ? innerWidth-12 : 0)+'px' })) if (edge.style[key] !== value) edge.style[key] = value;
            if (popup && !popup.closed && changed) {
                const style = popup.document.documentElement.style;
                for (const [key, value] of Object.entries({'--st-drawer-width':width+'px','--st-drawer-height':height+'px','--st-drawer-games-height':gameHeight == null ? 'auto' : gameHeight+'px','--st-drawer-user-height':m?.userHeight ? m.userHeight+'px' : 'auto','--st-drawer-footer-bottom':footerBottom+'px','--st-drawer-list-footer-gap':(m?.listFooterGap || 0)+'px'})) if (style.getPropertyValue(key) !== value) style.setProperty(key,value);
                popup.document.documentElement.classList.toggle('st-drawer-measured', !!m);
                popup.document.documentElement.classList.toggle('st-drawer-right', right);
                applyBounds();
            }
        };
        const buildFooter = () => {
            if (!popup || popup.closed) return;
            window.SpaceThemeBuildUserPanel?.(popup.document); syncFooter();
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
                eCreationFlags: 2 | 8 | 256 | 16384 | 65536 | 262144 | 4194304 | 33554432,
                dimensions: { width: geometry.width, height: geometry.height, left: geometry.x, top: geometry.y },
                html_class: 'client_chat_frame fullheight st-sidebar-window', body_class: 'DesktopUI fullheight', popup_class: 'st-floating-root'
            });
            if (!win || !element) return false;
            popup = win; mount = element; popupReady = false; boundsKey = ''; stylesDirty = true; syncStyles();
            const style = win.document.documentElement.style;
            style.setProperty('--st-drawer-width', geometry.width + 'px'); style.setProperty('--st-drawer-height', geometry.height + 'px');
            style.setProperty('--st-drawer-games-height', geometry.gameHeight == null ? 'auto' : geometry.gameHeight + 'px');
            style.setProperty('--st-drawer-user-height', geometry.userHeight ? geometry.userHeight + 'px' : 'auto');
            style.setProperty('--st-drawer-footer-bottom', geometry.footerBottom + 'px');
            style.setProperty('--st-drawer-list-footer-gap', geometry.listFooterGap + 'px');
            win.document.documentElement.classList.toggle('st-drawer-measured', !!libraryMetrics);
            win.document.documentElement.classList.toggle('st-drawer-right', geometry.right);
            window.SpaceThemeInstallInteractions?.(win);
            window.SpaceThemeInstallPopupLayout?.(win, window.opener || window);
            try {
                const root = ReactDOM.createRoot(document.createElement('div'));
                root.render(renderPortal());
                bridge = { update: () => root.render(renderPortal()), dispose: () => root.unmount() };
            } catch (error) { console.error('[SpaceTheme] Could not mount floating list', error); }
            if (!bridge) { win.close(); popup = mount = null; return false; }
            win.addEventListener('message', e => { if (e.data === 'popup-created') { popupReady = true; boundsKey = ''; applyBounds(); win.SteamClient?.Window?.SetResizeGrip?.(0, 0); if (requestedOpen) setOpen(true); else win.SteamClient?.Window?.HideWindow(); } });
            const doc = win.document;
            doc.addEventListener('pointerover', () => { hovered = true; cancelClose(); }, true);
            doc.addEventListener('pointermove', () => { hovered = true; cancelClose(); }, true);
            doc.addEventListener('pointerout', e => { if (!e.relatedTarget) { hovered = false; closeLater(); } }, true);
            doc.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); hovered = false; setOpen(false); } }, true);
            doc.addEventListener('focusout', closeLater, true);
            const footerObserver = new MutationObserver(buildFooter); footerObserver.observe(mount, { childList: true, subtree: true });
            win.addEventListener('unload', () => { footerObserver.disconnect(); footerSizes?.disconnect(); footerSizes = null; bridge?.dispose(); bridge = null; popup = mount = null; opened = false; }, { once: true });
            // A hidden native window never remains over Steam after the slide-out finishes.
            win.SteamClient?.Window?.HideWindow();
            return true;
        }
        const destroy = () => {
            cancelClose(); cancelMotion(); boundsKey = ''; requestedOpen = opened = hovered = popupReady = stylesReady = false; ++styleTicket;
            footerSizes?.disconnect(); footerSizes = null;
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
