/* Chinese settings display for SpaceTheme. Internal keys and saved values remain unchanged. */
(() => {
const DICT = {
  "labels": {
    "Background settings": "背景设置",
    "Sidebar opacity": "其他页面侧边栏背景不透明度",
    "Library sidebar opacity": "库侧边栏背景不透明度",
    "Notification opacity": "通知面板背景不透明度",
    "Dropdown opacity": "下拉菜单不透明度",
    "Downloads button": "隐藏下载按钮",
    "Window Controls": "窗口控制按钮",
    "Navigation buttons": "隐藏前进和后退按钮",
    "Always show sidebar": "始终显示侧边栏",
    "Sidebar on right": "侧边栏放在右侧",
    "Sidebar only on hover": "侧边栏仅悬停时显示",
    "Sidebar fixed width": "固定侧边栏宽度",
    "Sidebar width": "侧边栏宽度",
    "Friend icon": "隐藏游戏列表好友图标",
    "Always show download bar": "始终显示下载栏",
    "Wallet balance": "隐藏钱包余额",
    "Steam VR button": "隐藏 SteamVR 按钮",
    "Big Picture Mode button": "隐藏大屏幕模式按钮",
    "News button": "隐藏新闻按钮",
    "Notification button": "隐藏通知按钮",
    "Friend list button": "隐藏好友列表按钮",
    "Settings button": "隐藏设置按钮",
    "Font": "界面字体",
    "Border radius": "界面圆角",
    "System accent colors": "使用系统强调色",
    "Scrollbars": "隐藏滚动条",
    "Mica & Acrylic plugin support": "Mica 与 Acrylic 插件兼容",
    "Mica Transparency": "Mica 不透明度",
    "Game Overlay": "新版游戏内叠加界面",
    "Max Width": "商店内容最大宽度",
    "Tabs Section": "扩展商店游戏推荐列表",
    "Send a Gift Card button": "隐藏赠送礼物卡按钮",
    "Broadcast": "隐藏商店直播",
    "Info sidebar on right": "调整商店信息侧栏位置",
    "Write a Review": "隐藏撰写评测区域",
    "Recommendations": "隐藏购物车推荐",
    "Digital product info": "隐藏数字商品提示",
    "Follow the creators": "隐藏关注创作者提示",
    "Landing Header": "隐藏点数商店顶部横幅",
    "URL bar": "隐藏链接地址栏",
    "Footer": "隐藏商店页脚",
    "Steam-Custom-Artworks Support": "自定义游戏插画兼容",
    "What's New": "最新动态区域",
    "Add shelf button": "隐藏添加陈列架按钮",
    "Game cover shiny effect": "隐藏游戏封面高光",
    "Darken not installed games": "未安装游戏封面亮度",
    "Darken installed games": "已安装游戏封面亮度",
    "Darken gamepage banner": "游戏详情页横幅亮度",
    "Banner position": "横幅图片对齐方式",
    "Bigger banner": "加大游戏横幅",
    "Dynamic banner height": "动态横幅高度",
    "Banner Infos": "横幅信息仅悬停时显示",
    "Playbar in Banner": "将启动栏放入横幅",
    "Playbar play button only icon": "启动按钮仅显示图标",
    "Playbar play button center": "启动按钮内容居中",
    "Hide playbar info icons": "隐藏启动栏统计图标",
    "Always show game infos": "始终显示游戏信息",
    "Game info box artwork": "隐藏游戏信息面板插画",
    "Links panel buttons": "游戏链接使用整行按钮",
    "Sidebar on left": "详情页侧栏放在左侧",
    "Favorite friends status background": "收藏好友显示状态底色",
    "Hide group chat": "隐藏群组聊天",
    "VAC-Ban visibility": "隐藏 VAC 封禁记录",
    "Profile pages header": "隐藏个人资料页顶部栏"
  },
  "descriptions": {
    "Sidebar opacity": "调整商店、社区等其他页面的侧边栏背景不透明度。数值越小越透明，与库侧边栏分别设置。",
    "Library sidebar opacity": "单独调整库界面的侧边栏背景不透明度，不影响其他页面。数值越小越透明。",
    "Notification opacity": "调整左下角通知面板的背景不透明度，默认 94%。数值越大，通知内容越容易看清。",
    "Dropdown opacity": "调整 Steam、商店和库等下拉菜单的背景不透明度。数值越小越透明，100% 为完全不透明。",
    "Downloads button": "隐藏用户面板中位于好友列表与设置之间的下载按钮。",
    "Window Controls": "设置标题栏中最小化、最大化和关闭按钮的显示方式。",
    "Navigation buttons": "隐藏标题栏中的前进、后退导航按钮。",
    "Always show sidebar": "在所有页面保留侧边栏。关闭后，用户面板和下载栏只在库页面显示；可配合“侧边栏仅悬停时显示”使用。",
    "Sidebar on right": "将主侧边栏移到窗口右侧。",
    "Sidebar only on hover": "在商店页面，将鼠标移到侧边栏区域时才显示侧边栏。",
    "Sidebar fixed width": "为侧边栏使用固定宽度。",
    "Sidebar width": "固定侧边栏的宽度，默认 256 像素。",
    "Friend icon": "隐藏游戏列表条目旁的好友图标。",
    "Always show download bar": "始终显示下载进度栏。",
    "Wallet balance": "在用户面板中隐藏 Steam 钱包余额。",
    "Steam VR button": "在用户面板中隐藏 SteamVR 按钮。",
    "Big Picture Mode button": "在用户面板中隐藏大屏幕模式按钮。",
    "News button": "在用户面板中隐藏新闻按钮。",
    "Notification button": "在用户面板中隐藏通知按钮。",
    "Friend list button": "在用户面板中隐藏好友列表按钮。",
    "Settings button": "在用户面板中隐藏设置按钮。",
    "Font": "为 Steam 客户端界面选择字体。",
    "Border radius": "调整界面元素的圆角大小，默认 8 像素。",
    "System accent colors": "用 Windows 系统强调色替换 SpaceTheme 强调色，仅适用于 Windows。",
    "Scrollbars": "隐藏 Steam 客户端界面中的滚动条。",
    "Mica & Acrylic plugin support": "适配 Mica / Acrylic 桌面背景插件，仅适用于主题默认配色。",
    "Mica Transparency": "调整 Mica 背景的不透明度，默认 50%。",
    "Game Overlay": "使用 SpaceTheme 概念设计中的游戏内叠加界面，属于实验功能。",
    "Max Width": "调整商店内容宽度，默认 1200 像素。宽度过小可能导致部分元素错位。",
    "Tabs Section": "在“热门新品”“热销商品”“热门即将推出”等列表中显示更多游戏。",
    "Send a Gift Card button": "隐藏商店主页的“赠送 Steam 礼物卡”按钮。",
    "Broadcast": "隐藏商店游戏详情页中的直播。",
    "Info sidebar on right": "调整商店游戏详情页中信息侧栏的位置。",
    "Write a Review": "隐藏商店游戏详情页中的撰写评测区域。",
    "Recommendations": "隐藏购物车中的推荐商品。",
    "Digital product info": "隐藏购物车中有关数字商品的说明。",
    "Follow the creators": "隐藏购物车中的关注创作者区域。",
    "Landing Header": "隐藏点数商店顶部带大金币的欢迎横幅。",
    "URL bar": "隐藏商店和其他页面的链接地址栏。关闭此项时，使用 Lumina 胶囊地址栏。",
    "Footer": "隐藏商店页面底部的 Valve / Steam 页脚。",
    "Steam-Custom-Artworks Support": "增强对 Steam Custom Artworks 自定义游戏插画的兼容。",
    "What's New": "设置库主页“最新动态”区域的显示方式。",
    "Add shelf button": "隐藏库主页中的“添加陈列架”按钮。",
    "Game cover shiny effect": "关闭游戏封面的光泽和高光效果。",
    "Darken not installed games": "调整未安装游戏的封面亮度。20% 较暗，100% 不变暗；默认 60%。",
    "Darken installed games": "调整已安装游戏的封面亮度。20% 较暗，100% 不变暗；默认 100%。",
    "Darken gamepage banner": "调整游戏详情页横幅亮度。20% 较暗，100% 不变暗；默认 100%。",
    "Banner position": "设置游戏详情页横幅图片的对齐方式，对所有横幅生效。",
    "Bigger banner": "在游戏详情页中显示更大的横幅。",
    "Dynamic banner height": "随窗口尺寸调整横幅高度，尽量保留完整图片比例。",
    "Banner Infos": "仅在鼠标悬停时显示横幅上的合集、HLTB 插件等信息。",
    "Playbar in Banner": "将开始游戏按钮及游戏统计栏放入横幅区域。",
    "Playbar play button only icon": "在开始游戏或安装按钮中仅保留图标。",
    "Playbar play button center": "将开始游戏或安装按钮中的文字和图标居中。",
    "Hide playbar info icons": "隐藏启动栏中游戏时长等统计信息旁的图标。",
    "Always show game infos": "在游戏详情页中始终显示游戏信息。",
    "Game info box artwork": "隐藏游戏信息面板中的插画。",
    "Links panel buttons": "将商店页面、DLC、社区中心等链接显示为整行按钮。",
    "Sidebar on left": "将游戏详情页的侧栏从右侧移到左侧。",
    "Favorite friends status background": "启用紧凑收藏好友区域时，用背景色区分在线、离线和游戏中状态。",
    "Hide group chat": "隐藏好友列表中的群组聊天区域。",
    "VAC-Ban visibility": "设置是否在自己的资料页或所有玩家资料页隐藏 VAC 封禁记录。",
    "Profile pages header": "隐藏社区个人资料页面顶部的栏位。"
  },
  "groups": {
    "Background settings": "背景设置",
    "Wallpaper sounds": "壁纸声音",
    "General": "常规",
    "Store": "商店",
    "Library": "游戏库",
    "Friends & Chat": "好友与聊天",
    "Community": "社区",
    "Titlebar": "标题栏",
    "Sidebar": "侧边栏",
    "Userpanel": "用户面板",
    "Other": "其他",
    "Experimental": "实验功能",
    "Pinned": "固定选项",
    "Home": "主页",
    "Gamepage": "游戏详情页",
    "Cart": "购物车",
    "Points Shop": "点数商店",
    "Firends list": "好友列表",
    "Friends list": "好友列表",
    "Profile": "个人资料",
    "Colors": "配色"
  },
  "values": {
    "yes": "是",
    "no": "否",
    "Show": "显示",
    "Hide": "隐藏",
    "Show only on hover": "仅鼠标悬停时显示",
    "Compact": "紧凑显示",
    "Left": "居左",
    "Right": "居右",
    "Middle (default)": "居中（默认）",
    "For me": "仅自己的资料页",
    "For all": "所有玩家资料页",
    "Be Vietnam Pro (default)": "Be Vietnam Pro（默认）"
  },
  "options": {
    "Downloads button": ["no", "yes"],
    "Window Controls": [
      "Show",
      "Show only on hover",
      "Hide"
    ],
    "Navigation buttons": [
      "no",
      "yes"
    ],
    "Always show sidebar": [
      "no",
      "yes"
    ],
    "Sidebar on right": [
      "no",
      "yes"
    ],
    "Sidebar only on hover": [
      "no",
      "yes"
    ],
    "Sidebar fixed width": [
      "no",
      "yes"
    ],
    "Sidebar width": [],
    "Friend icon": [
      "no",
      "yes"
    ],
    "Always show download bar": [
      "no",
      "yes"
    ],
    "Wallet balance": [
      "no",
      "yes"
    ],
    "Steam VR button": [
      "no",
      "yes"
    ],
    "Big Picture Mode button": [
      "no",
      "yes"
    ],
    "News button": [
      "no",
      "yes"
    ],
    "Notification button": [
      "no",
      "yes"
    ],
    "Friend list button": [
      "no",
      "yes"
    ],
    "Settings button": [
      "no",
      "yes"
    ],
    "Font": [
      "Be Vietnam Pro (default)",
      "Arial",
      "Gluten",
      "Montserrat",
      "Google Sans",
      "Quicksand",
      "Roboto",
      "Source Code Pro",
      "Ubuntu"
    ],
    "Border radius": [],
    "System accent colors": [
      "no",
      "yes"
    ],
    "Scrollbars": [
      "no",
      "yes"
    ],
    "Mica & Acrylic plugin support": [
      "no",
      "yes"
    ],
    "Mica Transparency": [],
    "Game Overlay": [
      "no",
      "yes"
    ],
    "Max Width": [],
    "Tabs Section": [
      "no",
      "yes"
    ],
    "Send a Gift Card button": [
      "no",
      "yes"
    ],
    "Broadcast": [
      "no",
      "yes"
    ],
    "Info sidebar on right": [
      "no",
      "yes"
    ],
    "Write a Review": [
      "no",
      "yes"
    ],
    "Recommendations": [
      "no",
      "yes"
    ],
    "Digital product info": [
      "no",
      "yes"
    ],
    "Follow the creators": [
      "no",
      "yes"
    ],
    "Landing Header": [
      "no",
      "yes"
    ],
    "URL bar": [
      "no",
      "yes"
    ],
    "Footer": [
      "no",
      "yes"
    ],
    "Steam-Custom-Artworks Support": [
      "no",
      "yes"
    ],
    "What's New": [
      "Show",
      "Compact",
      "Hide"
    ],
    "Add shelf button": [
      "no",
      "yes"
    ],
    "Game cover shiny effect": [
      "no",
      "yes"
    ],
    "Darken not installed games": [],
    "Darken installed games": [],
    "Darken gamepage banner": [],
    "Banner position": [
      "Left",
      "Middle (default)",
      "Right"
    ],
    "Bigger banner": [
      "no",
      "yes"
    ],
    "Dynamic banner height": [
      "no",
      "yes"
    ],
    "Banner Infos": [
      "no",
      "yes"
    ],
    "Playbar in Banner": [
      "no",
      "yes"
    ],
    "Playbar play button only icon": [
      "no",
      "yes"
    ],
    "Playbar play button center": [
      "no",
      "yes"
    ],
    "Hide playbar info icons": [
      "no",
      "yes"
    ],
    "Always show game infos": [
      "no",
      "yes"
    ],
    "Game info box artwork": [
      "no",
      "yes"
    ],
    "Links panel buttons": [
      "no",
      "yes"
    ],
    "Sidebar on left": [
      "no",
      "yes"
    ],
    "Favorite friends status background": [
      "no",
      "yes"
    ],
    "Hide group chat": [
      "no",
      "yes"
    ],
    "VAC-Ban visibility": [
      "Show",
      "For me",
      "For all"
    ],
    "Profile pages header": [
      "no",
      "yes"
    ]
  }
};

(() => {
    if (window.__spaceThemeZhCN) return;
    window.__spaceThemeZhCN = true;
    const html = document.documentElement;
    const language = html.lang || navigator.language || '';
    if (!/^(zh|schinese|tchinese)/i.test(language) && !/[?&]LANGUAGE=(schinese|tchinese)(?:&|$)/i.test(location.search)) return;
    const isMain = html.classList.contains('MillenniumWindow_MainSteamWindow');
    const isPopup = html.matches('._75X6HzwBhoc-');
    if (!isMain && !isPopup) return;
    let owner = window;
    try { if (window.opener && window.opener.document) owner = window.opener; } catch {}
    const context = () => {
        try { return owner.__spaceThemeZhContext || (owner.__spaceThemeZhContext = {}); }
        catch { return {}; }
    };
    const normalize = text => text.replace(/\s+/g, ' ').trim();
    const replaceText = (root, dictionary) => {
        if (!root) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (node.parentElement?.closest('script,style,textarea,input,[contenteditable="true"]')) continue;
            const translated = dictionary[normalize(node.nodeValue)];
            if (translated && node.nodeValue !== translated) node.nodeValue = translated;
        }
    };
    const pageRows = () => [...document.querySelectorAll('[data-condition]')]
        .filter(row => Object.hasOwn(DICT.labels, row.getAttribute('data-condition')));
    const translateDescription = (row, key) => {
        const description = row.querySelector('._7IQ7dO6JJsQ-, [class*="FieldDescription"]');
        if (!description || !Object.hasOwn(DICT.descriptions, key)) return;
        const walker = document.createTreeWalker(description, NodeFilter.SHOW_TEXT);
        const textNodes = [];
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            if (!node.parentElement?.closest('a')) textNodes.push(node);
        }
        if (!textNodes.length) return;
        const wanted = DICT.descriptions[key] + (description.querySelector('a') ? ' ' : '');
        if (textNodes[0].nodeValue !== wanted) textNodes[0].nodeValue = wanted;
        for (const node of textNodes.slice(1)) if (node.nodeValue !== '') node.nodeValue = '';
    };
    const translatePage = () => {
        if (!isMain) return false;
        const rows = pageRows();
        if (rows.length < 1) return false;
        const state = context();
        state.pageSeen = Date.now();
        for (const row of rows) {
            const key = row.getAttribute('data-condition');
            replaceText(row.querySelector('.ApdBYSq-TZo-, [class*="FieldLabel"]') || row, DICT.labels);
            translateDescription(row, key);
            replaceText(row.querySelector('.DialogDropDown_CurrentDisplay'), DICT.values);
        }
        replaceText(document.body, DICT.groups);
        return true;
    };
    const itemSelector = '._76JQCA2LSJ0-, .Ms21PK5mdjY-, .O19fZ13-A5w-, .S7ceo4XABGY-, [role="option"]';
    const translateMenus = () => {
        const state = context();
        if (!state.opened || Date.now() - state.opened > 15000 || !state.pageSeen || Date.now() - state.pageSeen > 15000) return;
        const options = DICT.options[state.condition];
        const isGroup = state.condition === '@groups';
        const allowed = isGroup ? Object.keys(DICT.groups) : options;
        const dictionary = isGroup ? DICT.groups : DICT.values;
        if (!allowed || !allowed.length) return;
        for (const menu of document.querySelectorAll('.JFSzUCtMXFw-, .tWKaLgB0owM-, .AWM2T-sfNd0-')) {
            const items = [...menu.querySelectorAll(itemSelector)];
            const texts = items.map(item => normalize(item.textContent)).filter(Boolean);
            if (!texts.length || !texts.every(text => allowed.includes(text) || allowed.some(key => dictionary[key] === text) || (isGroup && /[\u3400-\u9fff]/.test(text)))) continue;
            if (isGroup) menu.setAttribute('data-st-settings-group-menu','1');
            replaceText(menu, dictionary);
        }
    };
    const track = event => {
        if (!isMain || !event.target?.closest || pageRows().length < 1) return;
        const row = event.target.closest('[data-condition]');
        const state = context();
        if (row && Object.hasOwn(DICT.labels, row.getAttribute('data-condition'))) {
            state.condition = row.getAttribute('data-condition');
        } else if (event.target.closest('.DialogDropDown_CurrentDisplay')) {
            state.condition = '@groups';
        } else return;
        state.opened = Date.now();
        state.pageSeen = Date.now();
    };
    document.addEventListener('pointerdown', track, true);
    document.addEventListener('focusin', track, true);
    document.addEventListener('keydown', track, true);
    const refresh = () => { translatePage(); translateMenus(); };
    const start = () => {
        refresh();
        new MutationObserver(refresh).observe(document.body, { childList: true, characterData: true, subtree: true });
        document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    };
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
})();
