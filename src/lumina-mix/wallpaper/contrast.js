/* Sample only local media at 24x14, at most once per 2.5 seconds. Web pages use their preview. */
(() => {
    'use strict';
    if(window.SpaceThemeWallpaperContrast)return;
    const linear=value=>{const n=value/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;};
    function analyze(data,width,height){
        const zones={overall:[],top:[],left:[],bottom:[]};
        for(let y=0;y<height;y++)for(let x=0;x<width;x++){
            const i=(y*width+x)*4;if(data[i+3]<32)continue;
            const l=.2126*linear(data[i])+.7152*linear(data[i+1])+.0722*linear(data[i+2]);
            zones.overall.push(l);if(y<height*.25)zones.top.push(l);if(x<width*.3&&y>=height*.15)zones.left.push(l);if(y>=height*.8)zones.bottom.push(l);
        }
        if(zones.overall.length<width*height*.2)return null;
        const percentile=values=>{if(!values.length)return null;values.sort((a,b)=>a-b);return Math.round(values[Math.floor((values.length-1)*.8)]*1000)/1000;};
        const overall=percentile(zones.overall),out={overall};for(const key of ['top','left','bottom'])out[key]=percentile(zones[key])??overall;return out;
    }
    function create({getMedia,getPreview,onSample}){
        const canvas=document.createElement('canvas');canvas.width=24;canvas.height=14;
        const context=canvas.getContext('2d',{willReadFrequently:true});
        let enabled=false,paused=true,timer=0,generation=0,previewUrl='',preview=null,loading=null,disposed=false,last=null;
        const stats={liveReads:0,previewReads:0,sent:0};
        function draw(source){
            if(!context||!source)return null;
            const sw=source.videoWidth||source.naturalWidth||source.width,sh=source.videoHeight||source.naturalHeight||source.height;if(!sw||!sh)return null;
            const ratio=innerWidth/Math.max(1,innerHeight),src=sw/sh;let sx=0,sy=0,cw=sw,ch=sh;
            if(src>ratio){cw=sh*ratio;sx=(sw-cw)/2;}else{ch=sw/ratio;sy=(sh-ch)/2;}
            try{context.clearRect(0,0,24,14);context.drawImage(source,sx,sy,cw,ch,0,0,24,14);return analyze(context.getImageData(0,0,24,14).data,24,14);}catch{return null;}
        }
        async function poster(){
            const url=getPreview();if(!url)return null;
            if(url!==previewUrl){previewUrl=url;preview=null;const img=new Image();img.decoding='async';
                loading=new Promise(resolve=>{const timeout=setTimeout(()=>resolve(null),2000);img.onload=()=>{clearTimeout(timeout);resolve(img);};img.onerror=()=>{clearTimeout(timeout);resolve(null);};img.src=url;}).then(image=>{if(previewUrl===url)preview=image;return image;});
            }
            return preview||loading;
        }
        function schedule(ms=0){clearTimeout(timer);timer=0;if(enabled&&!disposed)timer=setTimeout(run,ms);}
        async function run(){
            timer=0;if(!enabled||disposed||document.hidden)return;const ticket=generation;
            let value=null,source='live';const media=getMedia();
            if(media&&(!('readyState'in media)||media.readyState>=2)){stats.liveReads++;value=draw(media);}
            if(!value){const image=await poster();if(ticket!==generation||!enabled||disposed||document.hidden)return;if(image){stats.previewReads++;value=draw(image);source='preview';}}
            if(ticket!==generation||!enabled||disposed)return;
            if(value){last={...value,source};stats.sent++;onSample(last);}
            if(!paused&&!document.hidden)schedule(2500);
        }
        function configure(next,nextPaused){const changed=enabled!==!!next||paused!==!!nextPaused;enabled=!!next;paused=!!nextPaused;if(!enabled){clearTimeout(timer);timer=0;++generation;return;}if(changed)schedule();}
        function reset(){++generation;clearTimeout(timer);timer=0;previewUrl='';preview=null;loading=null;last=null;}
        const visibility=()=>{if(document.hidden){clearTimeout(timer);timer=0;}else if(enabled)schedule();};document.addEventListener('visibilitychange',visibility);
        return {configure,reset,sampleNow:()=>schedule(),getState:()=>({enabled,paused,last:last?{...last}:null,...stats}),destroy:()=>{disposed=true;enabled=false;reset();document.removeEventListener('visibilitychange',visibility);}};
    }
    window.SpaceThemeWallpaperContrast={create,analyze};
})();
