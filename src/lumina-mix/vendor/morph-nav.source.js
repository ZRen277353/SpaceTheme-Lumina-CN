/* Adapted from Lumina 1.3.3 by Fina / Fisnetia. See THIRD-PARTY.md for source and rights. */
/*
 * Morphing nav menu: one glass panel shared by the supernav menus (Store,
 * Library, Community, profile). Moving between them resizes and slides the
 * panel; its pages cross-fade in the direction of travel.
 *
 * Two surfaces, chosen when the panel opens:
 * - in-page: the panel is an element in the main window with a real
 *   backdrop-filter, used over Steam-rendered pages (library, settings).
 * - host: over embedded web views (Store, Community), which cover anything in
 *   the main window, the panel is drawn in Steam's Store supernav popup, moved
 *   below the nav bar. A separate window can't blur, so it gets a frosted fill.
 *
 * Hover on nav items is kept from React (window capture), so Steam's own
 * popups never open. Items are read from the hidden popups on every open and
 * clicks are forwarded to them, so Steam still does the navigation. If a menu
 * can't be read, the native popups are left alone.
 *
 * The same panel also replaces the title bar menus (Steam, View, ...) and the
 * account menu, which open on click instead of hover.
 */
(() => {
    if (window.__lmMorphNav) return;
    window.__lmMorphNav = true;

    const html = document.documentElement;
    if (!html.classList.contains("MillenniumWindow_MainSteamWindow")) return;

    const HOST_TITLE = "Store Supernav";
    const CLOSE_DELAY = 160, FADE = 100, SHIFT = 150, GAP = 6, MARGIN = 28;
    // nav-morph.css sets 1, nav-native.css 0; empty while the theme's
    // stylesheets reload, then the last value holds. Read on stylesheet loads
    // and once a second, not in the pointer handlers: reading a style there
    // forces a style pass whenever Steam is re-rendering.
    let morphOn = true, morphKnown = true, disposed = false;
    const readEnabled = () => {
        const v = getComputedStyle(html).getPropertyValue("--lm-morph-nav").trim();
        if (v) { morphOn = v === "1"; morphKnown = true; }
    };
    const enabled = () => {
        if (disposed) return false;
        if (!morphKnown) readEnabled();
        return morphOn;
    };
    readEnabled();
    const enabledTimer = setInterval(() => { if (!document.hidden) readEnabled(); }, 1000);
    document.addEventListener("load", (e) => { if (e.target.tagName === "LINK") readEnabled(); }, true);
    // stylesheets added to head: read in the next frame, when the new style
    // is computed for paint anyway
    let readRaf = 0;
    const headObserver = new MutationObserver(() => {
        if (!readRaf) readRaf = requestAnimationFrame(() => { readRaf = 0; readEnabled(); });
    });
    headObserver.observe(document.head, { childList: true });

    // Built from menu-surface.css, not fetched: native popup styles can arrive
    // after its first hover. Never measure/show an unstyled managed surface.
    const SURFACE_CSS = "__SPACETHEME_MENU_SURFACE_CSS__";
    const surfaceStyles = new Map();
    const ensureSurfaceStyle = doc => {
        let style = surfaceStyles.get(doc);
        if (!style) {
            style = doc.createElement('style');
            style.dataset.stMorphSurface = '1';
            style.textContent = SURFACE_CSS;
            surfaceStyles.set(doc, style);
        }
        if (!style.isConnected) doc.head.appendChild(style);
    };

    /* ---- Steam's menus ---- */

    const popups = () => { try { return [...window.opener.g_PopupManager.GetPopups()]; } catch { return []; } };
    const popupWindow = (title) => { const p = popups().find(p => p.m_strTitle === title); return p && p.window; };

    /* Menus taken over, by their popup's title:
     * - nav: "Store Supernav" etc., open on hover
     * - bar: "Steam Root Menu" etc. (title bar), open on click; while one is
     *   open, hovering another switches to it
     * - click: "Account Menu", open on click */
    const SUPERNAV = "._9i6wly5eFP8-";
    const WRAPPERS = `${SUPERNAV}, .ytSNyYnMij4-, .S6nGVtyaaOo-`;
    const MENU_ITEM = ":is(._76JQCA2LSJ0-,.O19fZ13-A5w-)";
    const SEPARATOR = "hr, .W3k-lO8dAVk-, :is(._1PjdoSdI-Ds-,.kn3J3BWkqGc-), .TeCmREWVgIQ-";
    const kindOf = (title) => /Supernav$/.test(title) ? "nav" : /Root Menu$/.test(title) ? "bar" : "click";

    // The popup's title and menuItems from the wrapper's React props; null if not one of ours.
    const popupProps = (wrapper) => {
        const key = wrapper && Object.keys(wrapper).find(k => k.startsWith("__reactFiber"));
        for (let f = key && wrapper[key], i = 0; f && i < 6; f = f.return, i++) {
            const p = f.memoizedProps;
            if (!p || typeof p.title !== "string") continue;
            if (/Supernav$/.test(p.title)) return p.menuItems ? p : null;   // nav items without a menu
            if (/Root Menu$|^Account Menu$/.test(p.title)) return p;
        }
        return null;
    };
    const popupTitle = (wrapper) => {
        const p = popupProps(wrapper);
        return p ? p.title : null;
    };

    /* Millennium adds its two Steam menu items when the menu renders after its
     * patch is in place. Steam may render the menu before that, and the
     * native menu, which would render it again, never opens here; the items
     * are then added the same way, before Exit. A detached element stands in
     * for each, so a click reaches it like a real item. */
    const opener = () => { try { return window.opener; } catch { return null; } };
    const millenniumItems = () => {
        const o = opener();
        if (!o || !o.Millennium || !o.SteamUIStore || !o.SteamClient) return [];
        const make = (text, run) => {
            const el = document.createElement("div");
            el.textContent = text;
            el.addEventListener("click", run);
            return { item: el };
        };
        return [
            make("Millennium", () => o.SteamUIStore.Navigate("/millennium/settings")),
            make("Millennium Library Manager", () => o.SteamClient.URL.ExecuteSteamURL("steam://millennium/sidebar")),
            { separator: true },
        ];
    };

    /* "View Friends List (N Online)": Steam fills in N when the menu renders,
     * before friends have loaded, and the native menu never renders again
     * here. A stand-in shows the live count; a click goes to the real item. */
    const onlineCount = () => {
        try { return opener().g_FriendsUIApp.m_FriendStore.GetOnlineFriendCount(); } catch { return null; }
    };
    const withOnlineCount = (entry) => {
        const real = entry.item, n = onlineCount();
        if (typeof n !== "number" || !/\d/.test(real.textContent)) return entry;
        const el = document.createElement("div");
        el.textContent = real.textContent.replace(/\d+/, String(n));
        el.addEventListener("click", () => real.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true })));
        return { item: el };
    };

    // Shortly after startup the nav popups don't exist yet; their items are
    // then read from the wrapper's React menuItems.
    const entriesFromProps = (wrapper) => {
        const p = popupProps(wrapper);
        if (!p || !Array.isArray(p.menuItems)) return [];
        const o = opener();
        const lm = o && o.LocalizationManager;
        const out = [];
        for (const it of p.menuItems) {
            if (!it || it.visible === false) continue;
            const actionable = it.route || it.steamURL || it.dialog || typeof it.onClick === "function";
            if (!actionable && !it.disabled) {
                out.push({ separator: true });
                continue;
            }
            let text = "";
            if (typeof it.children === "string") text = it.children;
            else if (typeof it.name === "string") {
                text = it.name[0] === "#" && lm && typeof lm.LocalizeString === "function"
                    ? lm.LocalizeString(it.name) : it.name;
            }
            if (!text || text[0] === "#") continue;
            const el = document.createElement("div");
            el.textContent = text;
            el.addEventListener("click", () => {
                try {
                    if (it.route && o && o.SteamUIStore) o.SteamUIStore.Navigate(it.route);
                    else if (it.steamURL && o) {
                        if (/^steam:\/\//i.test(it.steamURL)) o.SteamClient.URL.ExecuteSteamURL(it.steamURL);
                        else o.SteamUIStore.WindowStore.MainWindowInstance.m_Navigator.SteamWeb(it.steamURL);
                    } else if (typeof it.onClick === "function") {
                        it.onClick();
                    }
                } catch {}
            });
            out.push({ item: el });
        }
        return out;
    };

    // [{ item: Element } | { separator: true }] in menu order
    const entries = (title, wrapper) => {
        const w = popupWindow(title), box = w && w.document.querySelector(":is(.n2n5yuvfD-s-,.OFr-eEHnljA-)");
        if (!box) return wrapper && kindOf(title) === "nav" ? entriesFromProps(wrapper) : [];
        const list = [...box.querySelectorAll(`${MENU_ITEM}, ${SEPARATOR}`)]
            .filter(el => el.matches(MENU_ITEM) || !el.closest(MENU_ITEM))
            .map(el => el.matches(MENU_ITEM) ? { item: el } : { separator: true });
        const items = list.filter(e => e.item);
        if (title === "Friends Root Menu" && items.length) list[list.indexOf(items[0])] = withOnlineCount(items[0]);
        if (title === "Steam Root Menu" && items.length &&
            !items.some(e => e.item.textContent.includes("Millennium"))) {
            list.splice(list.lastIndexOf(items[items.length - 1]), 0, ...millenniumItems());
        }
        return list;
    };

    // the menus of one kind, which share a panel area
    const menus = (kind) => [...document.querySelectorAll(WRAPPERS)]
        .map(wrapper => ({ wrapper, title: popupTitle(wrapper) }))
        .filter(n => n.title && kindOf(n.title) === kind);

    // nav menus hang centered under their item, the title bar's from its left
    // edge, the account menu (far right) from its right edge
    const panelX = (kind, r, w) => {
        const x = kind === "nav" ? r.left + r.width / 2 - w / 2 : kind === "bar" ? r.left : r.right - w;
        return Math.min(Math.max(8, x), innerWidth - w - 8);
    };

    /* ---- surfaces ---- */

    const makePanel = (doc) => {
        const panel = doc.createElement("div");
        ensureSurfaceStyle(doc);
        panel.className = "lm-morph";
        panel.setAttribute("role", "menu");
        return panel;
    };

    const inPage = { doc: document, panel: makePanel(document), origin: { left: 0, top: 0 } };
    inPage.panel.classList.add("lm-morph-inpage");

    let host = null;   // { doc, win, panel, origin, rect }

    const getHost = () => {
        const win = popupWindow(HOST_TITLE);
        if (!win || !win.SteamClient || !win.SteamClient.Window) return null;
        if (!host || host.win !== win) {
            const doc = win.document;
            host = { win, doc, panel: makePanel(doc), origin: { left: 0, top: 0 }, rect: null };
            watchSurfaceStyles(doc);
            const panel = host.panel;
            doc.addEventListener("mouseover", (e) => {
                if (panel.contains(e.target)) { host.hovered = true; clearTimeout(closeTimer); cancelSwitch(); }
                else if (current) { host.hovered = false; close(false); }
            }, true);
            // keep cancelling while over the panel: the main window's events may arrive later
            doc.addEventListener("mousemove", (e) => { if (panel.contains(e.target)) { host.hovered = true; clearTimeout(closeTimer); } }, true);
            doc.addEventListener("mouseout", (e) => { if (!e.relatedTarget && current) { host.hovered = false; close(false); } }, true);
            doc.addEventListener("mousedown", (e) => { if (!panel.contains(e.target)) close(true); }, true);
            doc.addEventListener("keydown", (e) => { if (e.key === "Escape") close(true); }, true);
            win.addEventListener("blur", () => { host.hovered = false; if (current && surface === host) close(true); });
            win.addEventListener("pagehide", () => { if (current && surface === host) close(true); }, {once:true});
            // the open animation may have run while the window was still hidden
            doc.addEventListener("visibilitychange", () => {
                if (doc.visibilityState === "visible" && current && surface === host) replayOpen(panel);
            });
        }
        return host;
    };

    const replayOpen = (panel) => {
        const els = [panel, ...panel.querySelectorAll(".lm-first .lm-morph-item")];
        els.forEach(e => { e.style.animationName = "none"; });
        void panel.offsetWidth;   // apply "none" before restoring
        els.forEach(e => { e.style.animationName = ""; });
    };

    // Embedded web view (Store, Community) under the panel area? Only the view
    // itself counts: its wrapper also holds the URL bar, which stays shown
    // over library pages with the Always URL bar setting.
    const visibleWebViews = () => [...document.querySelectorAll(".oQXl-179fS8-")]
        .map(el => el.getBoundingClientRect())
        .filter(r => r.width > 0 && r.height > 0);
    const overWebView = (views, rect) => views.some(r =>
        r.top < rect.top + rect.height && r.bottom > rect.top
        && r.left < rect.left + rect.width && r.right > rect.left);

    // Union of every menu's panel position, in main-window px.
    const panelArea = sizes => window.SpaceThemePopupLayout.area(sizes);

    const clearHostHide = (h) => {
        if (!h) return;
        clearTimeout(h.unhost);
        h.unhost = 0;
        if (h.onHide) {
            h.doc.removeEventListener("visibilitychange", h.onHide);
            h.onHide = null;
        }
    };

    const showHost = (area) => {
        // Preserve the user's surface settings even before Millennium injects
        // the native popup's own theme styles.
        const appearance = getComputedStyle(html);
        for (const key of ['--st-dropdown-opacity','--lm-radius']) {
            const value = appearance.getPropertyValue(key).trim();
            if (value) host.panel.style.setProperty(key,value); else host.panel.style.removeProperty(key);
        }
        const W = host.win.SteamClient.Window; W.SetResizeGrip?.(0, 0);
        const same = host.rect && ["left", "top", "width", "height"].every(k => host.rect[k] === area[k]);
        if (!same) {
            W.MoveTo(window.screenX + area.left, window.screenY + area.top, true);
            W.ResizeTo(area.width, area.height, true);
            host.rect = area;
        }
        host.origin = { left: area.left, top: area.top };
        clearHostHide(host);
        host.doc.documentElement.classList.add("lm-morph-host");
        if (!host.panel.isConnected) host.doc.body.appendChild(host.panel);
        const wasShown = host.shown;
        host.shown = true;
        if (!wasShown) host.hovered = false;
        if (!wasShown) W.ShowWindow();
    };

    // Steam's own menu stays hidden until the window really is (the hide can be delayed).
    const hideHost = () => {
        const h = host;
        if (!h || h.win.closed) return;
        h.hovered = false;
        clearHostHide(h);
        const unhost = () => {
            clearHostHide(h);
            if (current && surface === h) return;
            // Keep the native original hidden until the next genuine Steam open.
            // Removing host mode while a delayed hide is pending flashes its old menu.
            if (h.doc.visibilityState === "hidden") h.doc.documentElement.classList.remove("lm-morph-host");
            h.panel.replaceChildren();
            h.rect = null;
        };
        h.onHide = () => { if (h.doc.visibilityState === "hidden") unhost(); };
        h.doc.addEventListener("visibilitychange", h.onHide);
        h.unhost = setTimeout(unhost, 600);
        h.shown = false;
        h.win.SteamClient.Window.HideWindow();
    };

    /* ---- geometry (one clock for position and size) ---- */

    // CSS cubic-bezier(0.3, 0.7, 0.2, 1) as a function of time 0..1
    const ease = (() => {
        const bez = (t, a, b) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
        return (x) => {
            let lo = 0, hi = 1, t = x;
            for (let i = 0; i < 20; i++) { t = (lo + hi) / 2; if (bez(t, 0.3, 0.2) < x) lo = t; else hi = t; }
            return bez(t, 0.7, 1);
        };
    })();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");

    let surface = null;   // inPage or host while open
    let geom = null, tween = 0;
    let tweenFrom = null, tweenTo = null, tweenT0 = 0;

    const applyGeom = (g) => {
        const p = surface.panel.style, o = surface.origin;
        p.setProperty("--lm-mx", g.x - o.left + "px");
        p.setProperty("--lm-my", g.y - o.top + "px");
        p.setProperty("--lm-mw", g.w + "px");
        p.setProperty("--lm-mh", g.h + "px");
    };

    const advanceGeom = (now) => {
        if (!tweenFrom || !tweenTo) return 1;
        const p = Math.max(0, Math.min(1, (now - tweenT0) / SHIFT));
        const k = ease(p);
        geom = {
            x: tweenFrom.x + (tweenTo.x - tweenFrom.x) * k,
            y: tweenFrom.y + (tweenTo.y - tweenFrom.y) * k,
            w: tweenFrom.w + (tweenTo.w - tweenFrom.w) * k,
            h: tweenFrom.h + (tweenTo.h - tweenFrom.h) * k,
        };
        applyGeom(geom);
        return p;
    };

    const tickTween = () => {
        tween = 0;
        if (!surface || !tweenFrom || !tweenTo) return;
        if (advanceGeom(performance.now()) < 1) tween = requestAnimationFrame(tickTween);
        else { tweenFrom = null; tweenTo = null; }
    };

    const stopTween = () => {
        cancelAnimationFrame(tween);
        tween = 0; tweenFrom = null; tweenTo = null;
    };

    // Retargets from wherever the panel is now without cancelling an active rAF.
    const moveTo = (to, instant) => {
        if (instant || !geom || reduced.matches) {
            stopTween();
            geom = to;
            applyGeom(to);
            return;
        }
        const now = performance.now();
        if (tweenFrom && tweenTo) advanceGeom(now);
        tweenFrom = { ...geom };
        tweenTo = to;
        tweenT0 = now;
        if (!tween) tween = requestAnimationFrame(tickTween);
    };

    const placePanel = (wrapper, title, w, h, instant) => {
        const r = wrapper.getBoundingClientRect();
        const placed = window.SpaceThemePopupLayout.place(wrapper, w, h, title === "Steam Root Menu" ? "steam" : kindOf(title)); surface.panel.classList.toggle("st-menu-scroll", h > placed.h + 1); surface.panel.style.setProperty("--st-menu-limit", placed.h + "px"); moveTo(placed, instant);
    };

    /* ---- panel ---- */

    let current = null;   // { wrapper, title, kind, page }

    const setCurrent = (next) => {
        if (current && current.wrapper !== (next && next.wrapper)) current.wrapper.classList.remove("lm-menu-active");
        current = next;
        if (current && current.kind !== "nav") current.wrapper.classList.add("lm-menu-active");
        // A press on a window drag area never reaches the page, so drag areas
        // are lifted while a click menu is open (css/base.css).
        html.classList.toggle("lm-click-menu", !!current && current.kind !== "nav");
    };
    let closeTimer = 0, hideTimer = 0, switchRaf = 0, switchTarget = null;
    const cancelSwitch = () => { cancelAnimationFrame(switchRaf); switchRaf = 0; switchTarget = null; };

    // Items are numbered for the open cascade (--lm-i, --lm-n), as in js/menu-anim.js.
    const buildPage = (doc, title, list) => {
        const page = doc.createElement("div");
        page.className = "lm-morph-page"; page.dataset.stMenu = title; window.SpaceThemeInstallInteractions?.(doc.defaultView); doc.defaultView.SpaceThemePrepareMenu?.(page);
        const count = list.filter(e => e.item).length;
        let k = 0;
        list.forEach((e, i) => {
            if (e.separator) {
                page.appendChild(doc.createElement("div")).className = "lm-morph-sep";
                return;
            }
            const b = doc.createElement("button");
            b.type = "button";
            b.className = "lm-morph-item";
            b.setAttribute("role", "menuitem");
            b.style.setProperty("--lm-i", String(k++));
            b.style.setProperty("--lm-n", String(count));
            b.textContent = e.item.textContent.trim();
            if (e.item.querySelector("svg")) b.classList.add("lm-checked");   // e.g. the current friends status
            b.addEventListener("click", () => {
                const n = list.slice(0, i).filter(x => x.item).length;
                const live = entries(title).filter(x => x.item)[n];   // prefer Steam's live popup item once mounted
                const target = (live && live.item) || e.item;
                close(true);
                if (target) target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
            });
            page.appendChild(b);
        });
        return page;
    };

    // Sizes of every menu's page, measured on a surface.
    // Cache dimensions only; entries and click handlers are always read fresh from Steam.
    const menuSizes = new WeakMap(), styleCleanups = [];
    let layoutRaf = 0;
    const measuredPage = (page, title, list) => {
        const doc = page.ownerDocument;
        ensureSurfaceStyle(doc);
        let cache = menuSizes.get(doc);
        if (!cache) menuSizes.set(doc, cache = new Map());
        const key = title + '\n' + list.map(e => e.item ? e.item.textContent : '|').join('\n');
        let dims = cache.get(key);
        if (!dims) {
            dims = window.SpaceThemePopupLayout.measure(page);
            if (dims.w > 0 && dims.h > 0) cache.set(key, dims);
        }
        return dims;
    };
    const refreshMeasurements = doc => {
        menuSizes.delete(doc);
        if (!current || surface.doc !== doc || layoutRaf || disposed) return;
        layoutRaf = requestAnimationFrame(() => {
            layoutRaf = 0;
            if (!current || disposed) return;
            const {wrapper,title,kind,page} = current;
            const dims = measuredPage(page, title, entries(title, wrapper));
            // Keep the native host's union bounds and the panel's local origin
            // in step when a font/stylesheet changes while the menu is open.
            if (surface === host) showHost(panelArea(measure(host, menus(kind))));
            placePanel(wrapper, title, dims.w, dims.h, true);
        });
    };
    const watchSurfaceStyles = doc => {
        const changed = () => { ensureSurfaceStyle(doc); refreshMeasurements(doc); };
        const loaded = e => { if (e.target.tagName === 'LINK') changed(); };
        const observer = new MutationObserver(changed);
        observer.observe(doc.head, {childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['href','media','disabled','rel']});
        doc.addEventListener('load', loaded, true);
        doc.fonts?.addEventListener('loadingdone', changed);
        doc.fonts?.ready.then(() => { if (!disposed) changed(); });
        styleCleanups.push(() => { observer.disconnect(); doc.removeEventListener('load',loaded,true); doc.fonts?.removeEventListener('loadingdone',changed); });
    };
    window.addEventListener('resize', () => { menuSizes.delete(document); if (host) menuSizes.delete(host.doc); });
    watchSurfaceStyles(document);
    const measure = (s, navs) => navs.map(n => {
        const list = entries(n.title, n.wrapper);
        const page = buildPage(s.doc, n.title, list);
        page.style.visibility = "hidden";
        if (!s.panel.isConnected) s.doc.body.appendChild(s.panel);
        s.panel.appendChild(page);
        const size = { ...n, list, ...measuredPage(page, n.title, list) };
        page.remove();
        return size;
    }).filter(s => s.list.some(e => e.item));

    // The first page of an opening panel; size is measured here if not given.
    const showFirst = (s, wrapper, title, kind, list, size) => {
        surface = s;
        if (!s.panel.isConnected) s.doc.body.appendChild(s.panel);
        const page = buildPage(s.doc, title, list);
        page.classList.add("lm-first");   // only the first page cascades in
        s.panel.replaceChildren(page);
        const dims = size || measuredPage(page, title, list); placePanel(wrapper, title, dims.w, dims.h, true);
        s.panel.classList.add("open");
        setCurrent({ wrapper, title, kind, page });
        return true;
    };

    const open = (wrapper, title) => {
        if (disposed) return false;
        clearTimeout(closeTimer);
        cancelSwitch();
        if (current && current.wrapper === wrapper) return true;
        const kind = kindOf(title);
        if (current && current.kind !== kind) close(true);   // morph only within one group

        if (!current) {
            clearTimeout(hideTimer);   // the last close's fade-out, if still pending
            const views = visibleWebViews();
            if (!views.length) {
                // no web view (library, downloads, settings): the panel is in
                // page, so only this menu needs measuring
                const list = entries(title, wrapper);
                if (host && host.shown) hideHost();
                return list.some(e => e.item) && showFirst(inPage, wrapper, title, kind, list);
            }
            const group = menus(kind);
            let next = inPage;
            let sizes = measure(inPage, group);
            if (window.SpaceThemePopupLayout.overlapsViews(views, sizes)) {
                if (!getHost()) return false;
                sizes = measure(host, group);
                next = host;
            }
            const mine = sizes.find(s => s.wrapper === wrapper);
            // The host is a real window: left shown, it takes the mouse even
            // when empty, so hide it unless this open reuses it.
            if (host && host.shown && (!mine || next !== host)) hideHost();
            if (!mine) return false;
            if (next === host) showHost(panelArea(sizes));
            return showFirst(next, wrapper, title, kind, mine.list, mine);
        }

        const items = entries(title, wrapper);
        if (!items.some(e => e.item)) return false;
        const dir = wrapper.getBoundingClientRect().left > current.wrapper.getBoundingClientRect().left ? 1 : -1;
        const page = buildPage(surface.doc, title, items);
        page.style.setProperty("--lm-dir", dir);
        page.classList.add("lm-enter");
        surface.panel.appendChild(page);
        const { w, h } = measuredPage(page, title, items);
        surface.panel.querySelectorAll(".lm-morph-page.lm-leave").forEach(p => p.remove());   // one leaving at most
        const old = current.page;
        old.classList.remove("lm-first");
        old.style.setProperty("--lm-dir", dir);
        old.classList.add("lm-leave");
        setTimeout(() => old.remove(), SHIFT);
        void page.offsetWidth;
        page.classList.remove("lm-enter");
        placePanel(wrapper, title, w, h);
        setCurrent({ wrapper, title, kind, page });
        return true;
    };

    function close(now) {
        clearTimeout(closeTimer);
        cancelSwitch();
        const done = () => {
            if (!current || (!now && surface === host && host?.hovered)) return;
            const s = surface;
            s.panel.classList.remove("open");
            stopTween();
            geom = null;
            setCurrent(null);
            hideTimer = setTimeout(() => {
                if (current && surface === s) return;
                if (s === host) hideHost(); else s.panel.replaceChildren();
            }, FADE);
        };
        if (now) done(); else closeTimer = setTimeout(done, CLOSE_DELAY);
    }

    /* ---- main window events ---- */

    const managed = (el) => {
        const wrapper = el && el.closest && el.closest(WRAPPERS);
        if (!wrapper) return null;
        const title = popupTitle(wrapper);
        return title ? { wrapper, title, kind: kindOf(title) } : null;
    };
    const readable = (m) => m && entries(m.title, m.wrapper).some(x => x.item);

    // A native nav popup that opened anyway (a hover that reached React) never
    // gets its leave, since the handlers below hold back mouseout; send one.
    let synthetic = false, nativeDirty = false;
    const closeNative = (except) => {
        const openMenus = document.querySelectorAll(`${SUPERNAV}._--XFGHAJq5c-`);
        nativeDirty = openMenus.length > 0;
        openMenus.forEach(w => {
            if (w === except) return;   // still hovered: a deliberate fallback
            synthetic = true;
            try { w.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, cancelable: true, relatedTarget: null })); }
            finally { synthetic = false; }
        });
    };

    // window capture runs before React's own document listeners
    const hovering = () => current && current.kind === "nav";

    // hover crossings within one frame become one switch, made in that frame
    const hoverOpen = (m) => {
        if (m.kind === "nav") return open(m.wrapper, m.title);
        clearTimeout(closeTimer);
        if (!current || current.kind !== m.kind) return open(m.wrapper, m.title);
        if (current.wrapper === m.wrapper) { cancelSwitch(); return true; }
        if (!readable(m)) return false;
        switchTarget = m;
        if (!switchRaf) {
            switchRaf = requestAnimationFrame(() => {
                const next = switchTarget;
                switchRaf = 0; switchTarget = null;
                if (next && current && current.kind === next.kind && next.wrapper.isConnected) open(next.wrapper, next.title);
            });
        }
        return true;
    };

    // The Store supernav window is sometimes registered one paint after React's
    // hover. Allow its native fallback, then take it over once, without requiring
    // another mouse movement or permanently showing the raw left-aligned menu.
    let retryNav = null, retryNavRaf = 0;
    const cancelNavRetry = () => { cancelAnimationFrame(retryNavRaf); retryNavRaf = 0; retryNav = null; };
    const retryNativeNav = (wrapper, event) => {
        if (retryNav?.wrapper === wrapper) return;
        cancelNavRetry();
        retryNav = {wrapper,x:event.clientX,y:event.clientY,until:performance.now()+240};
        const tick = () => {
            retryNavRaf = 0;
            const pending = retryNav;
            if (!pending || disposed || !enabled() || !pending.wrapper.isConnected || !pending.wrapper.contains(document.elementFromPoint(pending.x,pending.y))) { cancelNavRetry(); return; }
            const m = managed(pending.wrapper);
            if (m?.kind === 'nav' && open(m.wrapper,m.title)) { cancelNavRetry(); return; }
            if (performance.now()>pending.until) { cancelNavRetry(); return; }
            retryNavRaf = requestAnimationFrame(tick);
        };
        retryNavRaf = requestAnimationFrame(tick);
    };
    const onManagedOver = (e) => {
        if (!enabled()) return;
        const nav = e.target.closest && e.target.closest(SUPERNAV);
        if (nav || nativeDirty) closeNative(nav);
        const m = managed(e.target);
        if (m && m.kind === "nav") {
            if (hoverOpen(m)) { cancelNavRetry(); e.stopImmediatePropagation(); }
            else retryNativeNav(m.wrapper,e);
        } else if (nav && !m) {
            retryNativeNav(nav,e);
        } else if (m && m.kind === "bar" && current && current.kind === "bar") {
            if (hoverOpen(m)) e.stopImmediatePropagation();   // switch along the title bar
        } else if (inPage.panel.contains(e.target)) {
            clearTimeout(closeTimer);
            cancelSwitch();
        } else if (current && !current.wrapper.contains(e.target)) {
            if (host) host.hovered = false;
            close(false);   // all managed menus dismiss after leaving their trigger/panel
        }
    };
    window.addEventListener("mouseover", onManagedOver, true);
    window.addEventListener("pointerover", onManagedOver, true);
    // React also derives "enter" from the mouseout of the element being left.
    // Leaving the window schedules a close; the host cancels it over its panel.
    const onManagedOut = (e) => {
        if (synthetic) return;
        if (!e.relatedTarget) { cancelNavRetry(); if (current) close(false); }
        const m = enabled() && (managed(e.target) || managed(e.relatedTarget));
        if (m && m.kind === "nav" && readable(m)) e.stopImmediatePropagation();
    };
    window.addEventListener("mouseout", onManagedOut, true);
    window.addEventListener("pointerout", onManagedOut, true);
    window.addEventListener("pointermove", e => { if (retryNav) { retryNav.x=e.clientX; retryNav.y=e.clientY; } }, {capture:true,passive:true});

    // Prepare nav dimensions away from pointer input; native windows remain hidden.
    // Do not force a batch of menu layouts into Steam's startup/first-input work.
    let warmQueued = false, warmList = null;
    const warmMenus = deadline => {
        if (document.hidden || !enabled()) { warmQueued = false; warmList = null; return; }
        warmList ||= menus('nav');
        if (warmList.length) measure(inPage, [warmList.shift()]);
        if (warmList.length) window.requestIdleCallback ? requestIdleCallback(warmMenus) : setTimeout(warmMenus,100);
    };
    const queueWarm = () => {
        if (warmQueued) return;
        warmQueued = true;
        if (window.requestIdleCallback) requestIdleCallback(warmMenus);
        else setTimeout(warmMenus,500);
    };
    document.fonts?.ready.then(queueWarm); window.addEventListener('load', queueWarm, {once:true});
    // Click menus: open, or close if already open, before React sees the click.
    window.addEventListener("click", (e) => {
        const m = managed(e.target);
        if (m && m.kind === "nav") { if (current) close(true); return; }   // Steam navigates
        if (!m || !enabled() || !readable(m)) return;
        e.stopImmediatePropagation();
        e.preventDefault();
        if (current && current.wrapper === m.wrapper) close(true); else open(m.wrapper, m.title);
    }, true);
    // a press anywhere else closes a click menu (the host window has its own handler)
    const dismissOutside = (e) => {
        if (!current) return;
        if (surface === inPage && inPage.panel.contains(e.target)) return;
        const m = managed(e.target);
        if (m && m.kind === current.kind) return;   // the click handler toggles or switches
        if (host) host.hovered = false;
        close(true);
    };
    window.addEventListener("pointerdown", dismissOutside, true);
    window.addEventListener("mousedown", dismissOutside, true);
    window.addEventListener("blur", () => { if (current && !hovering() && surface === inPage) close(true); });
    document.addEventListener("keydown", (e) => { if (current && e.key === "Escape") close(true); }, true);
    const dispose = () => {
        if (disposed) return;
        disposed = true;
        clearInterval(enabledTimer); headObserver.disconnect(); cancelAnimationFrame(readRaf);
        clearTimeout(closeTimer); clearTimeout(hideTimer); cancelSwitch(); stopTween();
        cancelNavRetry(); cancelAnimationFrame(layoutRaf); styleCleanups.splice(0).forEach(cleanup => cleanup());
        setCurrent(null); inPage.panel.remove();
        for (const style of surfaceStyles.values()) style.remove(); surfaceStyles.clear();
        if (host) {
            clearHostHide(host); host.hovered = false; host.panel.remove();
            // Hide once, synchronously, before the old main window goes away.
            if (host.shown && !host.win.closed) host.win.SteamClient.Window.HideWindow();
            host.shown = false;
        }
    };
    window.addEventListener("pagehide", dispose, {once:true});
    window.addEventListener("beforeunload", dispose, {once:true});
    document.addEventListener("visibilitychange", () => { if (document.hidden && current) { if (host) host.hovered = false; close(true); } });

})();
