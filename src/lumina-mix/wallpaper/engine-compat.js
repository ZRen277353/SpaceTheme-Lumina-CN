/* WebWallGL 3.1.0 particle compatibility; upstream MIT, oneincase.
 * Keep modifications separate from the locally installed renderer and wallpaper.
 */
(() => {
  'use strict';
  const changes = [
    ['s.vx+=f.speedMin[0]+(f.speedMax[0]-f.speedMin[0])*M,s.vy+=f.speedMin[1]+(f.speedMax[1]-f.speedMin[1])*M,s.vz+=f.speedMin[2]+(f.speedMax[2]-f.speedMin[2])*M',
     'const stvx=f.speedMin[0]+(f.speedMax[0]-f.speedMin[0])*M,stvy=f.speedMin[1]+(f.speedMax[1]-f.speedMin[1])*M;s.vx+=stvx*Math.cos(v)-stvy*Math.sin(v),s.vy+=stvx*Math.sin(v)+stvy*Math.cos(v),s.vz+=f.speedMin[2]+(f.speedMax[2]-f.speedMin[2])*M'],
    ['case"sizechange":this.ops.sizeChange={startTime:Ee(a.starttime,0),endTime:Ee(a.endtime,1),startValue:Ee(a.startvalue,1),endValue:Ee(a.endvalue,1)};break;',
     'case"sizechange":this.ops.sizeChange={startTime:Ee(a.starttime,0),endTime:Ee(a.endtime,1),startValue:Ee(a.startvalue,1),endValue:Ee(a.endvalue,1)};(this.ops._stSizeChanges ||= []).push(this.ops.sizeChange);break;'],
    ['if(i.sizeChange){const c=i.sizeChange,a=c.endTime-c.startTime,l=a>0?Math.min(1,Math.max(0,(r-c.startTime)/a)):r>=c.startTime?1:0;s*=c.startValue+(c.endValue-c.startValue)*l}',
     'if(i.sizeChange){for(const c of this.init.mapAround&&i._stSizeChanges?.length?i._stSizeChanges:[i.sizeChange]){const a=c.endTime-c.startTime,l=a>0?Math.min(1,Math.max(0,(r-c.startTime)/a)):r>=c.startTime?1:0;s*=c.startValue+(c.endValue-c.startValue)*l}}']
  ];
  const patchEngine = source => {
    if(source.includes('/* spacetheme-particles-v1 */')) return source;
    // Reject unknown builds instead of silently applying only part of the fix.
    for(const [before] of changes) if(source.split(before).length !== 2) throw new Error('此 Scene 播放器版本尚未适配。需要 Lumina 附带的 WebWallGL 3.1.0。');
    for(const [before,after] of changes) source=source.replace(before,after);
    return source+'\n/* spacetheme-particles-v1 */';
  };
  globalThis.SpaceThemeWallpaperCompat = Object.freeze({patchEngine,version:1});
})();
