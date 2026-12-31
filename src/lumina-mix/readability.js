/* Opt-in neutral-glyph contrast. No screenshots, pixels or wallpaper metadata leave loopback. */
((install)=>{
    window.SpaceThemeInstallReadability=target=>install(target,window.SpaceThemeReadability);
    if(document.documentElement.classList.contains('MillenniumWindow_MainSteamWindow'))install(window,null);
})(function(win,owner){
    'use strict';
    if(win.SpaceThemeReadability)return win.SpaceThemeReadability;
    const doc=win.document,html=doc.documentElement;
    const marks=['st-contrast-neutral','st-contrast-neutral-before','st-contrast-neutral-fill','st-contrast-neutral-stroke'];
    const scopes=[['.d6lC1DgobB8-,.AvYYV-KXj-0-,.AG1LMhd36Ls-,.VDQJuFEEWG0-','top'],['.jsz9DAW75D8-','left'],['.lTKivHuJlDM-,.DzHIT5Uwdts-','bottom']];
    const candidates='span,div,button,a,label,small,svg,path,circle,rect,polygon,line,polyline';
    const pseudo='.tool-tip-source,._3pKfin8hHyw-,._7U251swWt7s-,.st-downloads-icon,.st-steam-settings,.h6ztqgqtW-M-,.zxdpjCqJYFQ-,.alU3I0pZ40g->div';
    const marked=new Set(),regions=new Set(),subscribers=new Set();
    let enabled=false,mode='aurora',sample=null,timer=0,observer=null,unsubscribe=null,disposed=false,scans=0;
    const setVar=(name,value)=>{if(html.style.getPropertyValue(name)!==value)html.style.setProperty(name,value);};
    function neutral(color){
        if(!color||color==='none'||color==='transparent')return false;
        const n=color.match(/[\d.]+/g)?.map(Number);if(!n||n.length<3||n[3]<.45)return false;
        const min=Math.min(...n.slice(0,3)),max=Math.max(...n.slice(0,3));
        return max>=60&&max<=225&&max-min<=30;
    }
    function safeSample(value){
        if(!value)return null;
        const result={};for(const key of ['overall','top','left','bottom']){
            const n=Number(value[key]);if(!Number.isFinite(n))return null;result[key]=Math.max(0,Math.min(1,n));
        }return result;
    }
    function paint(){
        setVar('--st-adaptive-contrast',enabled?'1':'0');html.classList.toggle('st-adaptive-contrast',enabled);
        for(const region of ['top','left','bottom']){
            const level=sample?.[region]??(mode==='wallpaper'?.45:.08);
            const strength=level>.32?'bright':level>.10?'mixed':'dark';
            setVar('--st-readable-'+region+'-color',strength==='dark'?'#dce4f3':'#f7f9ff');
            setVar('--st-readable-'+region+'-shadow',strength==='bright'?'0 1px 2px #000, -1px 0 1px #000a, 1px 0 1px #000a, 0 -1px 1px #000a':strength==='mixed'?'0 1px 2px #000d, 0 0 2px #000a':'0 1px 1px #0009');
            setVar('--st-readable-'+region+'-icon-shadow',strength==='bright'?'drop-shadow(0 1px 1px #000) drop-shadow(0 0 1px #000c)':'drop-shadow(0 1px 1px #000a)');
        }
    }
    function clearMarks(){for(const node of marked)node.classList.remove(...marks);marked.clear();}
    function scan(){
        timer=0;if(!enabled||disposed||!doc.body)return;scans++;
        // Remove only our classes before measuring original colors; otherwise a running-game
        // status could stay white after Steam changes it to green. Batch reads before writes.
        clearMarks();for(const root of regions)root.removeAttribute('data-st-contrast-region');regions.clear();
        const nodes=new Set();for(const [selector,region]of scopes)for(const root of doc.querySelectorAll(selector)){
            root.setAttribute('data-st-contrast-region',region);regions.add(root);nodes.add(root);
            for(const node of root.querySelectorAll(candidates)){nodes.add(node);if(nodes.size>=2400)break;}
        }
        const decisions=[];
        for(const node of nodes){
            if(node.closest('[disabled],[aria-disabled="true"],[data-disabled="true"],.disabled,.Disabled,.avatarHolder,.st-motion-indicator'))continue;
            const shape=node.namespaceURI==='http://www.w3.org/2000/svg',hasText=[...node.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim()),hasPseudo=node.matches(pseudo);
            if(!shape&&!hasText&&!hasPseudo)continue;
            const css=win.getComputedStyle(node);if(Number(css.opacity)<.5||css.display==='none'||css.visibility==='hidden')continue;
            const classes=[];
            if(hasText&&neutral(css.color))classes.push(marks[0]);
            if(shape){if(neutral(css.fill))classes.push(marks[2]);if(neutral(css.stroke))classes.push(marks[3]);}
            if(hasPseudo){const before=win.getComputedStyle(node,'::before');if(before.content!=='none'&&before.content!=='normal'&&before.content!=='""'&&neutral(before.color))classes.push(marks[1]);}
            if(classes.length)decisions.push([node,classes]);
        }
        for(const [node,classes]of decisions){node.classList.add(...classes);marked.add(node);}
    }
    function schedule(){if(enabled&&!disposed&&!timer)timer=win.setTimeout(scan,100);}
    const withoutMarks=value=>(value||'').split(/\s+/).filter(v=>v&&!marks.includes(v)).join(' ');
    function watch(){
        if(observer||!doc.body)return;
        observer=new win.MutationObserver(records=>{
            if(records.some(r=>r.type!=='attributes'||(r.attributeName==='class'&&withoutMarks(r.oldValue)!==withoutMarks(r.target.className?.baseVal??r.target.className))||(r.attributeName==='aria-disabled')) )schedule();
        });
        observer.observe(doc.body,{childList:true,characterData:true,subtree:true,attributes:true,attributeOldValue:true,attributeFilter:['class','aria-disabled']});
    }
    const snapshot=()=>({enabled,mode,sample:sample?{...sample}:null});
    const publish=()=>{for(const fn of subscribers)fn(snapshot());};
    function configure(value,nextMode='aurora'){
        const next=value===true,changed=enabled!==next;if(nextMode!==mode)sample=null;mode=nextMode;enabled=next;paint();
        if(enabled){watch();if(changed)schedule();}else{observer?.disconnect();observer=null;win.clearTimeout(timer);timer=0;clearMarks();for(const root of regions)root.removeAttribute('data-st-contrast-region');regions.clear();}
        publish();
    }
    function acceptSample(value){const next=safeSample(value);if(JSON.stringify(next)===JSON.stringify(sample))return;sample=next;paint();publish();}
    const api={configure,acceptSample,refresh:schedule,getState:()=>({...snapshot(),marked:marked.size,scans}),subscribe:fn=>{subscribers.add(fn);fn(snapshot());return()=>subscribers.delete(fn);}};
    win.SpaceThemeReadability=api;
    const start=()=>{
        if(owner?.subscribe)unsubscribe=owner.subscribe(state=>{configure(state.enabled,state.mode);acceptSample(state.sample);});
        else{try{const saved=JSON.parse(win.localStorage.getItem('spacetheme.wallpaper.v1'))||{};configure(saved.adaptiveContrast===true,saved.mode);}catch{configure(false);}}
        if(enabled){watch();schedule();}
    };
    if(doc.body)start();else doc.addEventListener('DOMContentLoaded',start,{once:true});
    win.addEventListener('pagehide',()=>{disposed=true;observer?.disconnect();win.clearTimeout(timer);unsubscribe?.();subscribers.clear();},{once:true});
    return api;
});
