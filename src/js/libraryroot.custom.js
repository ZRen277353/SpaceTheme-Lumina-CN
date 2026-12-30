import { waitForElement, createContainerTracker, getFiber, CssClassNames } from './utils.js';

// Use Steam's real loading state; avoid a fixed extra 2.5-second cover.

// Store Sidebar Width fix
async function syncWidthIfTargetHidden() {
    const sourceClass = CssClassNames.Library.Body;
    const targetClass = CssClassNames.MainBody;

    let sourceEl = null;
    let targetEl = null;
    let sourceObserver = null;
    let targetObserver = null;

    const setWidth = () => {
        const width = sourceEl.style.width;
        const scrollbarWidth = '16px';
        if (width) {
            const flex = `0 0 calc(${width} + ${scrollbarWidth})`;
            if (targetEl.style.flex !== flex) targetEl.style.flex = flex;
            // Used by the "Sidebar only on hover" option for the expanded width.
            // Only set on changes, every style change triggers the observer below again.
            if (targetEl.style.getPropertyValue('--st-sidebar-width') !== width) {
                targetEl.style.setProperty('--st-sidebar-width', width);
            }
        }
    };

    const removeWidth = () => {
        targetEl.style.removeProperty('flex');
        if (targetEl.style.getPropertyValue('--st-sidebar-width')) {
            targetEl.style.removeProperty('--st-sidebar-width');
        }
    };

    const handleTargetDisplayChange = () => {
        if (targetEl.style.display === 'none') {
            setWidth();
        } else {
            removeWidth();
        }
    };


    const disconnectObservers = () => {
        sourceObserver?.disconnect();
        sourceObserver = null;

        targetObserver?.disconnect();
        targetObserver = null;
    };

    const bindObservers = () => {
        disconnectObservers();

        sourceObserver = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                    if (targetEl.style.display === 'none') {
                        setWidth();
                    }
                }
            }
        });

        // Watch for style changes on source
        sourceObserver.observe(sourceEl, {
            attributes: true,
            attributeFilter: ['style'],
        });

        // Watch for style changes on target (especially display)
        targetObserver = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                    handleTargetDisplayChange();
                }
            }
        });

        targetObserver.observe(targetEl, {
            attributes: true,
            attributeFilter: ['style'],
        });
    };

    const setupElements = async () => {
        sourceEl = await waitForElement(sourceClass);
        targetEl = await waitForElement(targetClass);
        bindObservers();
        handleTargetDisplayChange();
    };

    const sourceTracker = createContainerTracker(sourceClass, {
        onCleanup: disconnectObservers,
        onSetup: setupElements,
    });

    const rootObserver = new MutationObserver(async () => await sourceTracker.rebind());
    rootObserver.observe(document.body, {
        subtree: true,
        childList: true,
    });

    await setupElements();
}
syncWidthIfTargetHidden();




// Keep Steam's own virtualized renderer and handlers. Replacing instance render/selection
// cached stale rows after filters, collection changes and cross-window mounts.
// Presentation enhancements below only decorate visible DOM rows; they never clone row handlers.
function wrapSidebarCollections() {}


// Custom hover effect for game items
async function setupGamesHovers(rootDocument = document) {
    if (rootDocument.__stGameHovers) return;
    rootDocument.__stGameHovers = true;
    const document = rootDocument;
    const gamesContainerSelector = `${CssClassNames.Library.Games.Container} .ReactVirtualized__Grid__innerScrollContainer`;
    const itemSelector = CssClassNames.Library.Games.Game;
    const separatorSelector = CssClassNames.Library.Games.Separator;
    const widthContainerSelector = CssClassNames.Library.Games.Name;
    const pxPerSec = 70;
    const minDurationSec = 2;
    const navTextOffset = 5;
    let attrObserver = null;
    let childObserver = null;
    let rafId = 0;

    // Attributes only get written when they change: every style/attribute write makes the browser re-check the theme's
    // body:has() rules, which restyles the icons of the whole game list
    const setHoverVariables = (item, overflow) => {
        if (item.style.getPropertyValue('--st-game-overflow') === (overflow > navTextOffset ? `${overflow}px` : '')) return;

        if (overflow <= navTextOffset) {
            item.style.removeProperty('--st-game-overflow');
            item.style.removeProperty('--st-game-hover-duration');
            return;
        }

        const duration = Math.max(minDurationSec, overflow / pxPerSec);
        item.style.setProperty('--st-game-overflow', `${overflow}px`);
        item.style.setProperty('--st-game-hover-duration', `${duration}s`);
    };

    const getOverflowWidth = (item, itemText, separator) => {
        const widthContainer = separator && item.querySelector(widthContainerSelector);
        if (!widthContainer) {
            return itemText.scrollWidth - itemText.clientWidth + navTextOffset;
        }

        return widthContainer.scrollWidth - widthContainer.clientWidth;
    };

    const handleGamesHover = () => {
        const gamesContainer = containerTracker.getContainer();
        if (!gamesContainer) {
            return;
        }

        const games = [...gamesContainer.querySelectorAll(itemSelector)].map(item => {
            // Steam display status for the play/update/download icon in sidebar.css, the DOM only has it as text
            let fiber = getFiber(item);
            while (fiber && !fiber.memoizedProps?.item) fiber = fiber.return;
            const status = fiber?.memoizedProps.item.display_status;
            if (status !== undefined && item.dataset.stStatus !== String(status)) item.dataset.stStatus = status;

            const itemText = item.querySelector('span');
            return itemText && { item, itemText, separator: itemText.querySelector(separatorSelector) };
        }).filter(Boolean);

        // Reads and writes are batched, mixing them makes the browser lay out the whole game list once per game
        games.forEach(game => {
            if (!game.itemText.dataset.stHoverText) {
                game.hoverText = game.itemText.innerText;
                if (game.separator) game.hoverText += ` ${game.separator.textContent}`;
            }
            if (game.separator) game.padding = `${game.separator.offsetWidth + 4}px`;
        });
        games.forEach(({ itemText, hoverText, padding }) => {
            if (hoverText) itemText.dataset.stHoverText = hoverText;
            if (padding && itemText.style.paddingRight !== padding) itemText.style.setProperty('padding-right', padding);
        });
        games.forEach(game => game.overflow = Math.max(0, Math.ceil(getOverflowWidth(game.item, game.itemText, game.separator))));
        games.forEach(({ item, overflow }) => setHoverVariables(item, overflow));
    };

    const scheduleHoverUpdate = () => {
        if (!rafId) {
            rafId = requestAnimationFrame(() => {
                rafId = 0;
                handleGamesHover();
            });
        }
    };

    const disconnectContainerObservers = () => {
        attrObserver?.disconnect();
        attrObserver = null;

        childObserver?.disconnect();
        childObserver = null;
    };

    const bindContainerObservers = () => {
        const gamesContainer = containerTracker.getContainer();
        if (!gamesContainer) {
            return;
        }

        disconnectContainerObservers();

        attrObserver = new MutationObserver(scheduleHoverUpdate);
        // The list's scroll container gets the new width/height when the sidebar is resized
        attrObserver.observe(gamesContainer.parentElement, { attributes: true, attributeFilter: ['style'] });

        childObserver = new MutationObserver(scheduleHoverUpdate);
        childObserver.observe(gamesContainer, { childList: true, subtree: true });
    };

    const containerTracker = createContainerTracker(gamesContainerSelector, {
        onCleanup: disconnectContainerObservers,
        onSetup: () => {
            wrapSidebarCollections(containerTracker.getContainer());
            bindContainerObservers();
        },
        onUpdate: scheduleHoverUpdate,
    }, rootDocument);

    const rootObserver = new MutationObserver(async () => await containerTracker.rebind());
    rootObserver.observe(document.body, {
        subtree: true,
        childList: true,
    });

    rootDocument.defaultView?.addEventListener('pagehide', () => {
        rootObserver.disconnect(); disconnectContainerObservers(); cancelAnimationFrame(rafId);
    }, { once: true });
    await containerTracker.rebind();
}
window.SpaceThemeSetupGameHovers = setupGamesHovers;
setupGamesHovers();



// Sync User panel and Download bar width with Store sidebar
function syncUserPanelWidth() {
    const sourceClass = CssClassNames.Library.Body;
    const userPanelSelector = CssClassNames.UserPanel.Container;
    const downloadBarSelector = CssClassNames.DownloadBar;

    let sourceEl = null;
    let userPanelEl = null;
    let downloadBarEl = null;
    let sourceObserver = null;
    let sourceResizeObserver = null;

    const setWidth = () => {
        if (!sourceEl) return;
        const computedWidth = window.getComputedStyle(sourceEl).width;
        if (computedWidth && computedWidth !== 'auto') {
            if (userPanelEl) {
                if (userPanelEl.style.width !== computedWidth) userPanelEl.style.width = computedWidth;
            }
            if (downloadBarEl) {
                if (downloadBarEl.style.width !== computedWidth) downloadBarEl.style.width = computedWidth;
            }
        }
    };

    const bindObservers = () => {
        if (!sourceEl || (!userPanelEl && !downloadBarEl)) return;

        sourceObserver?.disconnect();

        sourceObserver = new MutationObserver((mutations) => {
            for (const mutation of mutations) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'style') {
                    setWidth();
                }
            }
        });

        sourceObserver.observe(sourceEl, {
            attributes: true,
            attributeFilter: ['style'],
        });

        // Width changes through CSS, e.g. the sidebar expanding on hover
        sourceResizeObserver?.disconnect();
        sourceResizeObserver = new ResizeObserver(setWidth);
        sourceResizeObserver.observe(sourceEl);

        setWidth();
    };

    const setupElements = () => {
        const nextSource = document.querySelector(sourceClass);
        const nextUserPanel = document.querySelector(userPanelSelector);
        const nextDownloadBar = document.querySelector(downloadBarSelector);
        if (sourceObserver && nextSource === sourceEl && nextUserPanel === userPanelEl && nextDownloadBar === downloadBarEl) return;
        sourceEl = nextSource; userPanelEl = nextUserPanel; downloadBarEl = nextDownloadBar;

        if (sourceEl && (userPanelEl || downloadBarEl)) {
            bindObservers();
        }
    };

    window.addEventListener('resize', setWidth);
    new ResizeObserver(setWidth).observe(document.documentElement);
    window.visualViewport?.addEventListener('resize', setWidth);

    const rootObserver = new MutationObserver(() => setupElements());

    rootObserver.observe(document.body, {
        subtree: true,
        childList: true,
    });

    setupElements();
}
syncUserPanelWidth();




// Create userpanel button container and move buttons
// React remounts the userpanel and the bottom bar (e.g. during startup), which drops the moved buttons,
// so this runs on every DOM change and only does work when something is missing.
const buildUserPanel = (rootDocument = document) => {
    const parent = rootDocument.querySelector(CssClassNames.UserPanel.Container);
    if (!parent) return;

    const existing = parent.querySelector('.userpanel-buttoncontainer');
    if (existing) {
        // Native notification/account buttons can arrive after the panel itself.
        for (const child of [...parent.children]) {
            if (child !== existing && (child.matches(CssClassNames.UserPanel.Button) || child.querySelector(CssClassNames.UserPanel.Button))) existing.appendChild(child);
        }
        // The friends/family buttons live in Steam's bottom bar and come back there when it remounts
        for (const selector of [CssClassNames.UserPanel.FriendButton, CssClassNames.UserPanel.FamilyButton]) {
            const button = rootDocument.querySelector(selector);
            if (button && button.parentElement !== existing) existing.appendChild(button);
        }
        return;
    }

    const friendButton = rootDocument.querySelector(CssClassNames.UserPanel.FriendButton);
    const familyButton = rootDocument.querySelector(CssClassNames.UserPanel.FamilyButton);

    const buttonContainer = rootDocument.createElement('div');
    buttonContainer.className = 'userpanel-buttoncontainer';

    const buttons = parent.querySelectorAll(`div${CssClassNames.UserPanel.Container} > div`);
    const buttonsToMove = Array.from(buttons).filter((button) => {
        return button.querySelector(CssClassNames.UserPanel.Button);
    });

    buttonsToMove.forEach((button) => {
        buttonContainer.appendChild(button);
    });

    if (friendButton) {
        buttonContainer.appendChild(friendButton);
    }
    if (familyButton) {
        buttonContainer.appendChild(familyButton);
    }

    // Create custom settings button
    const settingsButton = rootDocument.createElement('div');
    settingsButton.className = 'tool-tip-source Focusable st-steam-settings';
    settingsButton.style.order = '999';

    const settingsIconWrapper = rootDocument.createElement('div');
    settingsIconWrapper.className = `${CssClassNames.UserPanel.Button.slice(1)} _-7-qiduVay0-`;

    const settingsIcon = rootDocument.createElement('svg');
    settingsIcon.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    settingsIcon.setAttribute('viewBox', '0 0 20 19');
    settingsIcon.setAttribute('fill', 'none');
    settingsIcon.setAttribute('class', 'JWXZwNncFjE-');

    settingsIconWrapper.appendChild(settingsIcon);
    settingsButton.appendChild(settingsIconWrapper);

    settingsButton.addEventListener('click', () => {
        window.opener.MILLENNIUM_API.openQuickAccess({ theme: "SpaceTheme · 流光中文混搭" });
    });

    buttonContainer.appendChild(settingsButton);

    parent.appendChild(buttonContainer);
};

window.SpaceThemeBuildUserPanel = buildUserPanel;

(async () => {
    await waitForElement(CssClassNames.UserPanel.Container); // bind as soon as the user panel mounts

    new MutationObserver(() => buildUserPanel()).observe(document.body, { subtree: true, childList: true });
    buildUserPanel();
})();



// Sidebar width
// The custom resize behaviour only changes the element's style, so the width is saved here and given to Steam's library too.
// Otherwise the library falls back to its own width every time it gets mounted again (e.g. after the downloads page).
// Steam itself only restores whole percentages, so the exact width is kept in an own key.
const sidebarWidthKey = 'st-sidebar-width';

const getSidebarWidth = () => {
    const width = parseFloat(localStorage.getItem(sidebarWidthKey) ?? localStorage.getItem('GameListWidthPercentage'));
    return Number.isNaN(width) ? null : width;
};

const getLibraryInstance = body => {
    for (let fiber = getFiber(body); fiber; fiber = fiber.return) {
        if (fiber.stateNode?.SetGameListWidth) return fiber.stateNode;
    }
    return null;
};

const applySidebarWidth = body => {
    const width = getSidebarWidth();
    if (width === null) return;

    const library = getLibraryInstance(body);
    if (!library) {
        body.style.width = `${width}%`;
    } else if (library.state.nListWidthPercentage !== width) {
        library.setState({ nListWidthPercentage: width });
    }
};

const saveSidebarWidth = (body, width) => {
    localStorage.setItem(sidebarWidthKey, width);
    localStorage.setItem('GameListWidthPercentage', width);
    getLibraryInstance(body)?.setState({ nListWidthPercentage: width });
};



// Game sidebar on the downloads page
// Steam routes the downloads page next to the library instead of inside it, so the game list is never rendered there.
// The downloads page component gets patched to render the game list through a portal into a container
// that mirrors the library's left list, so the sidebar styles, width sync and resize behaviour apply to it as well.
(() => {
    const React = window.opener?.SP_REACT;
    const ReactDOM = window.opener?.SP_REACTDOM;
    if (!React || !ReactDOM) return;

    let libraryParts = null;
    let downloadsPatched = false;

    const findFiberDown = (fiber, predicate, depth = 0) => {
        for (let f = fiber; f && depth < 60; f = f.sibling) {
            if (predicate(f)) return f;
            const found = findFiberDown(f.child, predicate, depth + 1);
            if (found) return found;
        }
        return null;
    };

    // Steam's route switch with the downloads and the library route, exists on both pages
    const isRouteSwitch = fiber => {
        const children = fiber.memoizedProps?.children;
        return Array.isArray(children) && children.some(child => child?.props?.children?.type?.WrappedComponent);
    };

    // Render the library component once to get the game list and its wrappers, the library doesn't have to be open for it
    const getLibraryParts = () => {
        const fiber = findFiberDown(getFiber(document.querySelector(CssClassNames.MainBody)), isRouteSwitch);
        if (!fiber) return null;

        const libraryElement = fiber.memoizedProps.children.find(child => child?.props?.children?.type?.WrappedComponent).props.children;
        const library = libraryElement.type.WrappedComponent;
        const tree = library.prototype.render.call({ props: { ...libraryElement.props }, state: { loaded: true }, context: {} });

        let gameList = null;
        const walk = node => {
            if (!node || gameList || typeof node !== 'object') return;
            if (Array.isArray(node)) return node.forEach(walk);
            if (node.props?.bSmallMode === false) {
                gameList = node;
                return;
            }
            walk(node.props?.children);
        };
        walk(tree);
        if (!gameList) return null;

        const [keyHandler] = [].concat(tree.props.children);
        return { wrapper: tree.type, wrapperProps: { ...tree.props, children: undefined }, keyHandler: keyHandler.type, keyProps: keyHandler.props, gameList: gameList.type, gameProps: gameList.props };
    };

    const renderSidebar = () => React.createElement(libraryParts.wrapper, libraryParts.wrapperProps,
        React.createElement(libraryParts.keyHandler, { ...libraryParts.keyProps, key: 'keys' }),
        React.createElement(libraryParts.gameList, { ...libraryParts.gameProps, key: 'games', bSmallMode: false }),
    );

    // Expose the same real Steam game list to the separate native drawer window.
    window.SpaceThemeLibrarySidebar = {
        widthPercent: getSidebarWidth,
        render() { libraryParts ??= getLibraryParts(); return libraryParts ? renderSidebar() : null; }
    };
    window.dispatchEvent(new Event('st-library-sidebar-ready'));

    const createSidebarElements = () => {
        const sidebar = document.createElement('div');
        sidebar.className = `${CssClassNames.Library.Body.slice(1)} st-downloads-sidebar`;
        const width = getSidebarWidth();
        if (width !== null) sidebar.style.width = `${width}%`;

        const divider = document.createElement('div');
        divider.className = CssClassNames.Library.Divider.slice(1);

        return { sidebar, divider };
    };

    const attachSidebar = instance => {
        const elements = instance.stSidebarElements;
        if (!elements || elements.sidebar.isConnected) return;

        const rightPanel = document.querySelector(`${CssClassNames.MainBody} > ${CssClassNames.RightPanel}`);
        if (!rightPanel) return;

        rightPanel.before(elements.sidebar, elements.divider);
    };

    const patchDownloadsPage = downloadsPage => {
        const proto = downloadsPage.prototype;
        const { render, componentDidMount, componentDidUpdate, componentWillUnmount } = proto;

        proto.render = function (...args) {
            const result = render.apply(this, args);
            if (this.props.bInGamepadUI || !libraryParts) return result;

            this.stSidebarElements ??= createSidebarElements();
            return React.createElement(React.Fragment, null, result, ReactDOM.createPortal(renderSidebar(), this.stSidebarElements.sidebar));
        };

        proto.componentDidMount = function (...args) {
            attachSidebar(this);
            return componentDidMount?.apply(this, args);
        };

        proto.componentDidUpdate = function (...args) {
            attachSidebar(this);
            return componentDidUpdate?.apply(this, args);
        };

        proto.componentWillUnmount = function (...args) {
            this.stSidebarElements?.sidebar.remove();
            this.stSidebarElements?.divider.remove();
            return componentWillUnmount?.apply(this, args);
        };
    };

    // The downloads page component can only be found while it's open, so wait for it and patch it on the first visit
    const tryPatch = () => {
        if (downloadsPatched) return;

        try {
            libraryParts ??= getLibraryParts();
        } catch (error) {
            console.error('[SpaceTheme] Could not find the game list', error);
        }
        if (!libraryParts) return;

        const rightPanel = document.querySelector(`${CssClassNames.MainBody} > ${CssClassNames.RightPanel}`);
        const downloadsFiber = findFiberDown(getFiber(rightPanel), fiber =>
            fiber.tag === 1 && 'bOffline' in (fiber.memoizedProps || {}) && 'onShowRemoteClientMenu' in fiber.memoizedProps);
        if (!downloadsFiber) return;

        downloadsPatched = true;
        patchDownloadsPage(downloadsFiber.type);
        downloadsFiber.stateNode.forceUpdate();
    };

    let rafId = 0;
    const rootObserver = new MutationObserver(() => {
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
            rafId = 0;
            tryPatch();
        });
    });
    rootObserver.observe(document.body, {
        subtree: true,
        childList: true,
    });

    tryPatch();
})();



// Custom side panel resize behaviour
(async () => {
    const containerSelector = CssClassNames.WebkitRoot;
    const panelSelector = CssClassNames.Library.Container;
    const panelBodySelector = CssClassNames.Library.Body;
    const panelResizerSelector = CssClassNames.Library.Divider;

    await waitForElement(panelSelector);

    let container = null;
    let body = null;
    let resizer = null;

    const minWidthPx = 256;
    let isResizing = false;
    let startX = 0;
    let startWidthPx = 0;
    let containerWidthPx = 0;
    let resizeDirection = 1;

    const clickCallback = e => {
        if (e.button !== 0 || !body?.isConnected || !container?.isConnected) return;
        e.preventDefault();
        e.stopPropagation();
        isResizing = true;

        const containerRect = container.getBoundingClientRect();
        const bodyRect = body.getBoundingClientRect();

        startX = e.clientX;
        startWidthPx = bodyRect.width;
        containerWidthPx = containerRect.width;

        const containerCenterX = containerRect.left + containerRect.width / 2;
        const bodyCenterX = bodyRect.left + bodyRect.width / 2;

        const panelIsOnLeft = bodyCenterX < containerCenterX;

        resizeDirection = panelIsOnLeft ? 1 : -1;
    };

    const moveCallback = e => {
        if (!isResizing) return;
        if (!(e.buttons & 1) || !body?.isConnected) { releaseCallback(); return; }

        const dx = (e.clientX - startX) * resizeDirection;

        let newWidthPx = startWidthPx + dx;

        newWidthPx = Math.max(minWidthPx, newWidthPx);
        newWidthPx = Math.min(containerWidthPx, newWidthPx);

        const newWidthPercent = Math.min((newWidthPx / containerWidthPx) * 100, 50);

        body.style.width = `${newWidthPercent}%`;
    };
    const releaseCallback = () => {
        if (!isResizing) return;
        isResizing = false;

        const width = parseFloat(body?.style.width);
        if (body?.isConnected && Number.isFinite(width)) saveSidebarWidth(body, width);
    };

    const handleUpdate = () => {
        resizer.onmousedown = null;
        resizer.onpointerdown = null;
        resizer.onclick = null;

        resizer.addEventListener('mousedown', clickCallback);
        document.addEventListener("mousemove", moveCallback);
        document.addEventListener("mouseup", releaseCallback);
        window.addEventListener("blur", releaseCallback);
        window.addEventListener("resize", releaseCallback);
        document.addEventListener("pointercancel", releaseCallback);
    }

    const handleSetup = async () => {
        container = await waitForElement(containerSelector);
        body = await waitForElement(panelBodySelector);
        resizer = await waitForElement(panelResizerSelector);
        applySidebarWidth(body);
    };

    const handleCleanup = () => {
        releaseCallback();
        resizer?.removeEventListener('mousedown', clickCallback);
        document.removeEventListener("mousemove", moveCallback);
        document.removeEventListener("mouseup", releaseCallback);
        window.removeEventListener("blur", releaseCallback);
        window.removeEventListener("resize", releaseCallback);
        document.removeEventListener("pointercancel", releaseCallback);
    };

    const containerTracker = createContainerTracker(panelSelector, {
        onSetup: handleSetup,
        onUpdate: handleUpdate,
        onCleanup: handleCleanup
    });

    const rootObserver = new MutationObserver(async () => await containerTracker.rebind());
    rootObserver.observe(document.body, {
        subtree: true,
        childList: true,
    });
    await containerTracker.rebind();
})();
