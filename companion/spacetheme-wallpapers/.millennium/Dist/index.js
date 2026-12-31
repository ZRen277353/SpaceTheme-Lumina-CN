const MILLENNIUM_IS_CLIENT_MODULE = true, pluginName = 'spacetheme-wallpapers';
(window.PLUGIN_LIST ||= {})[pluginName] ||= {};
window.MILLENNIUM_SIDEBAR_NAVIGATION_PANELS ||= {};
Object.assign(window.PLUGIN_LIST[pluginName], {default: async () => {}, __millennium_internal_plugin_name_do_not_use_or_change__: pluginName});
MILLENNIUM_BACKEND_IPC.postMessage(1, {pluginName});
