/* Reapply bounded native resize hit testing after maximize/restore and DPI/layout changes. */
(() => {
    if (window.__spaceThemeWindowInput) return;
    const start = () => {
        if (!document.documentElement.classList.contains('MillenniumWindow_MainSteamWindow')) return;
        const W = window.SteamClient?.Window;
        if (!W?.SetResizeGrip) return;
        window.__spaceThemeWindowInput = true;
        let raf = 0, ticket = 0, stopped = false;
        const apply = async () => {
            raf = 0; const id = ++ticket;
            let maximized = document.body.classList.contains('Maximized');
            try { if (W.IsWindowMaximized) maximized = await W.IsWindowMaximized(); } catch {}
            if (stopped || id !== ticket) return;
            const size = maximized || document.hidden ? 0 : 16;
            W.SetResizeGrip(size, size);
        };
        const schedule = () => {
            ++ticket; W.SetResizeGrip(0, 0);
            cancelAnimationFrame(raf);
            raf = requestAnimationFrame(() => { raf = requestAnimationFrame(apply); });
        };
        const sizes = new ResizeObserver(schedule); sizes.observe(document.documentElement);
        const state = new MutationObserver(schedule); state.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        window.addEventListener('resize', schedule);
        const message = e => { if (e.data === 'window_resized' || e.data === 'window_moved') schedule(); };
        window.addEventListener('message', message); document.addEventListener('visibilitychange', schedule);
        window.addEventListener('pagehide', () => { stopped = true; ++ticket; cancelAnimationFrame(raf); sizes.disconnect(); state.disconnect(); window.removeEventListener('resize',schedule);window.removeEventListener('message',message);document.removeEventListener('visibilitychange',schedule);W.SetResizeGrip(0,0); }, { once:true });
        schedule();
    };
    if (document.body) start(); else document.addEventListener('DOMContentLoaded',start,{once:true});
})();
