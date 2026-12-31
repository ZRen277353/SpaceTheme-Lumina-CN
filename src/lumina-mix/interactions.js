/* SpaceTheme interaction accents. No text layers are scaled or reparented. */
((install) => { window.SpaceThemeInstallInteractions = install; install(window); })(function (window) {
    const document = window.document;
    if (window.__spaceThemeInteractions) return;
    const start = () => {
        if (!document.body?.classList.contains('DesktopUI')) return;
        window.__spaceThemeInteractions = true;
        const MENU = '.lm-morph, .JFSzUCtMXFw-, .tWKaLgB0owM-, .DialogMenuPosition.visible, [role="listbox"]';
        const ITEM = '.lm-morph-item, ._76JQCA2LSJ0-, .Ms21PK5mdjY-, .O19fZ13-A5w-, .S7ceo4XABGY-, [role="option"]';
        const GAME = '.jsz9DAW75D8- .-RwMs73Mz64-';
        const NAV = '.AvYYV-KXj-0-';
        const states = new Map();
        const removers = [];
        let pending = 0;
        const listen = (el, name, fn, options) => {
            el.addEventListener(name, fn, options);
            removers.push(() => el.removeEventListener(name, fn, options));
        };
        const schedule = () => {
            if (!pending) pending = requestAnimationFrame(flush);
        };
        const ensure = (root, kind) => {
            let state = states.get(root);
            if (state) {
                if (!root.classList.contains('st-motion-root')) {
                    root.classList.add('st-motion-root', 'st-motion-' + kind + '-host');
                    if (getComputedStyle(root).position === 'static') root.classList.add('st-motion-relative');
                }
                if (state.indicator.parentElement !== root) { root.append(state.indicator); state.visible = false; }
                return state;
            }
            const indicator = document.createElement('div');
            indicator.className = 'st-motion-indicator st-motion-' + kind;
            indicator.setAttribute('aria-hidden', 'true');
            state = { root, indicator, kind, target: null, visible: false, dirty: false };
            states.set(root, state);
            root.classList.add('st-motion-root', 'st-motion-' + kind + '-host');
            if (getComputedStyle(root).position === 'static') root.classList.add('st-motion-relative');
            root.append(indicator);
            resize.observe(root);
            return state;
        };
        window.SpaceThemePrepareMenu = root => ensure(root, 'menu');
        const hide = state => {
            state.target = null;
            state.visible = false;
            state.indicator.classList.remove('st-motion-visible');
            state.root.classList.remove('st-motion-active');
        };
        const textRect = element => {
            const range = document.createRange();
            range.selectNodeContents(element);
            const rect = range.getBoundingClientRect();
            return rect.width > 0 ? rect : element.getBoundingClientRect();
        };
        const position = state => {
            const { root, target, indicator, kind } = state;
            if (!root.isConnected || !target?.isConnected || !root.contains(target)) { hide(state); return; }
            const host = root.getBoundingClientRect();
            const item = target.getBoundingClientRect();
            if (!host.width || !host.height || !item.width || !item.height) { hide(state); return; }
            const scaleX = host.width / root.offsetWidth || 1;
            const scaleY = host.height / root.offsetHeight || 1;
            let left = item.left, top = item.top, width = item.width, height = item.height;
            if (kind === 'games') {
                const name = target.querySelector('[data-st-hover-text], ._6ro9yCwxPkY- span, ._6ro9yCwxPkY-');
                if (!name) { hide(state); return; }
                const text = textRect(name);
                left = Math.max(item.left + 2, text.left - 8);
                const right = Math.min(item.right - 3, name.getBoundingClientRect().right + 8, text.right + 8);
                width = Math.max(0, right - left);
                height = Math.min(30, item.height);
                top = item.top + (item.height - height) / 2;
                if (item.bottom <= host.top || item.top >= host.bottom || !width) { hide(state); return; }
            } else if (kind === 'menu' && document.title !== 'Steam Root Menu' && target.closest('.lm-morph-page')?.dataset.stMenu !== 'Steam Root Menu') {
                const text = textRect(target);
                left = Math.max(item.left + 2, text.left - 10);
                width = Math.min(item.right - 2, text.right + 10) - left;
                height = Math.min(item.height, text.height + 10);
                top = item.top + (item.height - height) / 2;
            } else if (kind === 'nav') {
                const text = textRect(target);
                left = text.left;
                width = text.width;
                top = item.bottom + 4;
                height = 3;
            }
            const x = (left - host.left) / scaleX + root.scrollLeft - root.clientLeft;
            const y = (top - host.top) / scaleY + root.scrollTop - root.clientTop;
            const snap = !state.visible;
            if (snap) indicator.classList.add('st-motion-snap');
            indicator.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
            indicator.style.width = (width / scaleX).toFixed(2) + 'px';
            indicator.style.height = (height / scaleY).toFixed(2) + 'px';
            indicator.classList.add('st-motion-visible');
            root.classList.add('st-motion-active');
            state.visible = true;
            if (snap) requestAnimationFrame(() => indicator.classList.remove('st-motion-snap'));
        };
        const activate = (root, target, kind) => {
            const state = ensure(root, kind);
            if (state.target === target && state.visible) return;
            state.target = target;
            state.dirty = true;
            schedule();
        };
        const onOver = event => {
            if (!(event.target instanceof window.Element)) return;
            const item = event.target.closest(ITEM);
            if (item && !item.matches('[disabled], [aria-disabled="true"], .disabled')) {
                const menu = item.closest('.lm-morph-page') || item.closest(MENU);
                if (menu) { activate(menu, item, 'menu'); return; }
            }
            const game = event.target.closest(GAME);
            if (game) activate(game.closest('.ReactVirtualized__Grid') || game.closest('.jsz9DAW75D8-'), game, 'games');
        };
        const resize = new ResizeObserver(entries => {
            for (const entry of entries) {
                const state = states.get(entry.target);
                if (state?.target) state.dirty = true;
            }
            schedule();
        });
        const syncNav = root => {
            const label = root.querySelector('._9i6wly5eFP8-._1CKlUMeUypQ-:not(.bCgE577BMXA-) ._7Ncqx72nJZs-');
            if (label) {
                const state = ensure(root, 'nav');
                if (state.target !== label || !state.visible) { state.target = label; state.dirty = true; }
            } else if (states.has(root)) hide(states.get(root));
        };
        const navs = new Map();
        const addDownload = () => {
            for (const container of document.querySelectorAll('.lTKivHuJlDM- .userpanel-buttoncontainer')) {
                if (container.querySelector('.st-downloads-button')) continue;
                const button = document.createElement('div');
                button.className = 'st-downloads-button tool-tip-source Focusable';
                const chinese = /^(zh|schinese|tchinese)/i.test(document.documentElement.lang || '') || /LANGUAGE=(s|t)?chinese/i.test(location.search);
                const label = chinese ? '下载' : 'Downloads';
                button.setAttribute('role', 'button');
                button.setAttribute('tabindex', '0');
                button.setAttribute('aria-label', label);
                button.title = label;
                const icon = document.createElement('div');
                icon.className = '_3pKfin8hHyw- st-downloads-icon';
                const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
                svg.setAttribute('viewBox', '0 0 24 24');
                svg.setAttribute('aria-hidden', 'true');
                const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
                line.setAttribute('d', 'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4');
                svg.append(line);
                icon.append(svg);
                button.append(icon);
                const open = event => {
                    event?.preventDefault(); event?.stopPropagation();
                    try {
                        const owner = window.opener || window;
                        const client = [window.SteamClient, owner.SteamClient, owner.opener?.SteamClient].find(c => typeof c?.URL?.ExecuteSteamURL === 'function');
                        if (typeof client?.URL?.ExecuteSteamURL === 'function') client.URL.ExecuteSteamURL('steam://open/downloads');
                        else owner.location.href = 'steam://open/downloads';
                    } catch { window.SteamClient?.URL?.ExecuteSteamURL('steam://open/downloads'); }
                };
                button.addEventListener('click', open);
                button.addEventListener('keydown', event => {
                    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); button.click(); }
                });
                container.insertBefore(button, container.querySelector('.st-steam-settings'));
            }
        };
        function flush() {
            pending = 0;
            for (const [root, observer] of navs) if (!root.isConnected) { observer.disconnect(); navs.delete(root); }
            for (const root of document.querySelectorAll(NAV)) {
                if (!navs.has(root)) {
                    const observer = new MutationObserver(records => {
                        if (records.some(record => record.target !== root && !record.target.closest?.('.st-motion-indicator'))) {
                            const state = states.get(root);
                            if (state) state.dirty = true;
                            schedule();
                        }
                    });
                    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'aria-selected'] });
                    navs.set(root, observer);
                }
                syncNav(root);
            }
            addDownload();
            for (const [root, state] of states) {
                if (!root.isConnected) { resize.unobserve(root); states.delete(root); continue; }
                if (state.target && !state.target.isConnected) hide(state);
                if (state.dirty) { state.dirty = false; position(state); }
            }
        }
        listen(document, 'click', event => {
            const area = event.target.closest?.('.DzHIT5Uwdts- .KzxmdBLQwa0-');
            if (!area) return;
            const control = event.target.closest('button, input, [role="button"], .DialogButton');
            if (control && control !== area) return;
            try {
                const client = [window.SteamClient, window.opener?.SteamClient, window.opener?.opener?.SteamClient].find(c => typeof c?.URL?.ExecuteSteamURL === 'function');
                if (typeof client?.URL?.ExecuteSteamURL !== 'function') return;
                event.preventDefault(); event.stopImmediatePropagation();
                client.URL.ExecuteSteamURL('steam://open/downloads');
            } catch {}
        }, true);
        // Moved native footer buttons can lose React's original delegation path.
        // Call Steam's existing host handler exactly once; do not invent a URL
        // or replace its popup/read-state/parental-control implementation.
        listen(document, 'click', event => {
            const icon=event.target.closest?.('.lTKivHuJlDM- .NrXJnE7n0oc-');
            const trigger=icon?.closest('.S6nGVtyaaOo-');
            if(!trigger)return;
            const key=Object.keys(trigger).find(k=>k.startsWith('__reactProps$'));
            const props=key&&trigger[key];
            if(typeof props?.onClick!=='function')return;
            event.preventDefault();event.stopImmediatePropagation();
            props.onClick({nativeEvent:event,target:event.target,currentTarget:trigger,
                button:event.button,preventDefault:()=>event.preventDefault(),
                stopPropagation:()=>event.stopPropagation(),isDefaultPrevented:()=>event.defaultPrevented});
        }, true);
        listen(document, 'pointerover', onOver, true);
        listen(document, 'focusin', onOver, true);
        listen(document, 'pointerout', event => {
            for (const state of states.values()) {
                if (state.kind === 'nav' || !state.target) continue;
                if (state.root.contains(event.target) && (!event.relatedTarget || !state.root.contains(event.relatedTarget))) hide(state);
            }
        }, true);
        listen(document, 'focusout', event => {
            for (const state of states.values()) if (state.kind !== 'nav' && state.root.contains(event.target) && !state.root.contains(event.relatedTarget)) hide(state);
        }, true);
        listen(document, 'scroll', event => {
            for (const state of states.values()) {
                if (state.kind !== 'nav' && (event.target === state.root || event.target.contains?.(state.target))) hide(state);
            }
        }, true);
        listen(window, 'resize', () => {
            for (const state of states.values()) if (state.target) state.dirty = true;
            schedule();
        });
        const observer = new MutationObserver(records => {
            const changes = records.filter(record => !record.target.closest?.('.st-motion-indicator'));
            if (!changes.length) return;
            for (const state of states.values()) {
                if (state.kind !== 'nav' && state.target && changes.some(record => record.target.contains?.(state.target) || state.target.contains(record.target))) state.dirty = true;
            }
            schedule();
        });
        observer.observe(document.body, { childList: true, subtree: true });
        document.fonts?.ready.then(() => {
            for (const state of states.values()) if (state.target) state.dirty = true;
            schedule();
        });
        listen(window, 'pagehide', () => {
            observer.disconnect(); resize.disconnect();
            for (const observer of navs.values()) observer.disconnect();
            for (const remove of removers) remove();
            cancelAnimationFrame(pending);
        }, { once: true });
        schedule();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
    else start();
});
