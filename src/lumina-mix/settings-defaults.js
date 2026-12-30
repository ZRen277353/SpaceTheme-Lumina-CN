/* Align new theme sliders with the saved CSS value before the user drags them. */
(() => {
    if (window.__spaceThemeSliderDefaults) return;
    window.__spaceThemeSliderDefaults = true;
    const specs = {
        'Dropdown opacity': { variable: '--st-dropdown-opacity', value: 76 },
        'Sidebar opacity': { variable: '--st-sidebar-opacity', value: 86 },
        'Library sidebar opacity': { variable: '--st-library-sidebar-opacity', value: 86 },
        'Notification opacity': { variable: '--st-notification-opacity', value: 94 }
    };
    const initialized = new WeakMap();
    let pending = 0;
    const fiberOf = element => {
        const key = Object.keys(element).find(key => key.startsWith('__reactFiber$') || key.startsWith('__reactInternalInstance$'));
        return key && element[key];
    };
    const sliderIn = fiber => {
        const stack = fiber ? [fiber] : [], seen = new Set();
        while (stack.length && seen.size < 240) {
            const current = stack.pop();
            if (!current || seen.has(current)) continue;
            seen.add(current);
            const p = current.memoizedProps;
            if (p && typeof p.onChange === 'function' && typeof p.onChangeComplete === 'function' && typeof p.value === 'number' && typeof p.min === 'number' && typeof p.max === 'number') return p;
            if (current.child) stack.push(current.child);
            if (current !== fiber && current.sibling) stack.push(current.sibling);
        }
        return null;
    };
    const sync = () => {
        pending = 0;
        for (const [key,spec] of Object.entries(specs)) {
            for (const row of document.querySelectorAll('[data-condition="'+key+'"]')) {
                const props = sliderIn(fiberOf(row));
                if (!props) continue;
                const raw = getComputedStyle(document.documentElement).getPropertyValue(spec.variable).trim();
                const inherited = key === 'Library sidebar opacity' ? getComputedStyle(document.documentElement).getPropertyValue('--st-sidebar-opacity').trim() : '';
                const value = raw === '' ? (parseFloat(inherited) || (inherited === '0%' ? 0 : spec.value)) : parseFloat(raw);
                if (!Number.isFinite(value) || value < props.min || value > props.max || props.value === value) continue;
                if (initialized.get(row) === value) continue;
                initialized.set(row,value);
                // Use Millennium's own handlers to update the thumb, label, CSS, and stored setting together.
                try { props.onChange(value); props.onChangeComplete(value); }
                catch { initialized.delete(row); }
            }
        }
    };
    const schedule = () => { if (!pending) pending=requestAnimationFrame(sync); };
    const start = () => {
        if (!document.body?.classList.contains('DesktopUI')) return;
        const observer = new MutationObserver(schedule);
        observer.observe(document.body,{childList:true,subtree:true});
        schedule();
        window.addEventListener('pagehide',()=>{observer.disconnect();cancelAnimationFrame(pending);},{once:true});
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true}); else start();
})();
