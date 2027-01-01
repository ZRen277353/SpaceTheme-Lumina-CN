/* WebWallGL 3.1.0 particle compatibility; upstream MIT, oneincase.
 * Keep modifications separate from the locally installed renderer and wallpaper.
 */
(() => {
  'use strict';
  const shapeChanges = [
    ['s.vx+=f.speedMin[0]+(f.speedMax[0]-f.speedMin[0])*M,s.vy+=f.speedMin[1]+(f.speedMax[1]-f.speedMin[1])*M,s.vz+=f.speedMin[2]+(f.speedMax[2]-f.speedMin[2])*M',
     'const stvx=f.speedMin[0]+(f.speedMax[0]-f.speedMin[0])*M,stvy=f.speedMin[1]+(f.speedMax[1]-f.speedMin[1])*M;s.vx+=stvx*Math.cos(v)-stvy*Math.sin(v),s.vy+=stvx*Math.sin(v)+stvy*Math.cos(v),s.vz+=f.speedMin[2]+(f.speedMax[2]-f.speedMin[2])*M'],
    ['case"sizechange":this.ops.sizeChange={startTime:Ee(a.starttime,0),endTime:Ee(a.endtime,1),startValue:Ee(a.startvalue,1),endValue:Ee(a.endvalue,1)};break;',
     'case"sizechange":this.ops.sizeChange={startTime:Ee(a.starttime,0),endTime:Ee(a.endtime,1),startValue:Ee(a.startvalue,1),endValue:Ee(a.endvalue,1)};(this.ops._stSizeChanges ||= []).push(this.ops.sizeChange);break;'],
    ['if(i.sizeChange){const c=i.sizeChange,a=c.endTime-c.startTime,l=a>0?Math.min(1,Math.max(0,(r-c.startTime)/a)):r>=c.startTime?1:0;s*=c.startValue+(c.endValue-c.startValue)*l}',
     'if(i.sizeChange){for(const c of this.init.mapAround&&i._stSizeChanges?.length?i._stSizeChanges:[i.sizeChange]){const a=c.endTime-c.startTime,l=a>0?Math.min(1,Math.max(0,(r-c.startTime)/a)):r>=c.startTime?1:0;s*=c.startValue+(c.endValue-c.startValue)*l}}']
  ];
  // A one-mip sprite atlas must not acquire black-contaminated mip levels.
  // In particular, GIF petal atlases use opaque colour against transparent black;
  // auto-generated RGB mipmaps darken those edges before alpha blending again.
  // Retain supplied mip chains and ordinary image/particle texture filtering.
  const atlasChanges = [
    ['V.setTexture({glTex:ne.glTex,width:ne.width,height:ne.height,frames:ne.frames});',
     'V.setTexture({glTex:ne.glTex,width:ne.width,height:ne.height,frames:ne.frames,_stSourceMipCount:ne._stSourceMipCount,generated:ne.generated});'],
    ['if(V.clampUvs=(Number(C.flags)&2)!==0,V.declaredWidth=C.textureWidth',
     'if(V._stSourceMipCount=C.images?.[0]?.length||1,V.clampUvs=(Number(C.flags)&2)!==0,V.declaredWidth=C.textureWidth'],
    ['setTexture(e){this.albedoR8=!!(e&&e.albedoR8),this.texture=e,this._ready=!!e;',
     'setTexture(e){if(e?.glTex&&e.frames?.length&&e._stSourceMipCount===1&&!e.generated){const stgl=this.gl,stbound=stgl.getParameter(stgl.TEXTURE_BINDING_2D);stgl.bindTexture(stgl.TEXTURE_2D,e.glTex);stgl.texParameteri(stgl.TEXTURE_2D,stgl.TEXTURE_MIN_FILTER,stgl.LINEAR);stgl.bindTexture(stgl.TEXTURE_2D,stbound)}this.albedoR8=!!(e&&e.albedoR8),this.texture=e,this._ready=!!e;']
  ];
  const patchEngine = source => {
    const groups = [
      ['/* spacetheme-particles-v1 */', shapeChanges],
      ['/* spacetheme-particle-atlas-v2 */', atlasChanges]
    ];
    // Validate every pending change before changing anything, including when
    // upgrading an already shape-patched 3.1.0 source. Unknown builds fail closed.
    const pending = groups.filter(([marker]) => !source.includes(marker));
    for(const [,changes] of pending) for(const [before] of changes)
      if(source.split(before).length !== 2) throw new Error('此 Scene 播放器版本尚未适配。需要主题内置的 WebWallGL 3.1.0。');
    for(const [marker,changes] of pending){
      for(const [before,after] of changes) source=source.replace(before,after);
      source+='\n'+marker;
    }
    return source;
  };
  globalThis.SpaceThemeWallpaperCompat = Object.freeze({patchEngine,version:2});
})();
