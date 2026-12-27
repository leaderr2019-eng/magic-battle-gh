/* Abyss-only sprite effects. Presentation clock; no combat/stat mutations. */
(function(root){
  'use strict';
  const timing={
    windup:260,jumpHeight:106,jumpUp:190,jumpDown:290,
    meteorFlight:510,rayHit:300,rayDuration:620,impactDuration:550
  };
  const names=['abyss_meteor','abyss_beam','abyss_impact'];
  const isSpecial=fx=>fx==='abyss_meteor'||fx==='abyss_ray';
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  const ease=t=>1-(1-t)*(1-t);
  function castOrigin(a){return {x:a.x-a.w*.52+(a.ox||0),y:a.y-a.h*.60+(a.oy||0)};}
  function launch(fx,a,targets,t0){
    const ts=targets.filter(t=>t&&t.alive!==false);
    if(fx==='abyss_meteor')return ts.flatMap((t,i)=>{
      const w=clamp(t.w*.53,80,112),y=t.y-t.h*.48;
      const side=i%2===0?-1:1;
      return [
        {abyss:true,kind:'fall',name:'abyss_meteor',x:t.x,y,w,t0,ms:timing.meteorFlight,fromX:t.x+side*35,fromY:-110,tilt:side*.11},
        {abyss:true,kind:'fall',name:'abyss_meteor',x:t.x+side*w*.48,y:y+14,w:w*.54,t0:t0+75,ms:timing.meteorFlight-75,fromX:t.x+side*95,fromY:-135,tilt:-side*.22,a:.82}
      ];
    });
    if(fx==='abyss_ray'){
      const source=castOrigin(a);
      return ts.map((t,i)=>({abyss:true,kind:'beam',name:'abyss_beam',x:source.x,y:source.y+(i-(ts.length-1)/2)*8,x1:t.x,y1:t.y-t.h*.54,w:clamp(t.h*.31,45,77),t0,ms:timing.rayDuration}));
    }
    return [];
  }
  function impact(t,fx,t0,dodge=false){
    return {abyss:true,kind:'impact',name:'abyss_impact',x:t.x+(dodge?26:0),y:dodge?t.y-13:t.y-t.h*.48,
      w:clamp(t.w*(fx==='abyss_meteor'?1.09:.86),fx==='abyss_meteor'?154:122,220),t0,ms:timing.impactDuration,a:dodge?.63:1};
  }
  function draw(g,f,im,now){
    const age=now-f.t0;if(age<0)return true;if(age>=f.ms)return false;
    if(!im||!im.naturalWidth&&!im.width)return true;
    const k=clamp(age/f.ms,0,1),ratio=(im.naturalHeight||im.height)/(im.naturalWidth||im.width);
    g.save();
    try{
      if(f.kind==='fall'){
        const t=k*k*.62+k*.38,x=f.fromX+(f.x-f.fromX)*t,y=f.fromY+(f.y-f.fromY)*t;
        const w=f.w,h=w*ratio;
        g.translate(x,y);g.rotate(f.tilt*(1-k));
        g.globalAlpha=f.a??1;
        // Image has the tail above the boulder. Lower end is the impact point.
        g.drawImage(im,-w/2,-h,w,h);
      }else if(f.kind==='beam'){
        const dx=f.x1-f.x,dy=f.y1-f.y,len=Math.hypot(dx,dy),grow=ease(Math.min(1,age/(timing.rayHit*.72)));
        const w=Math.max(1,len*grow),h=f.w*(.89+.10*Math.sin(age/55));
        g.translate(f.x,f.y);g.rotate(Math.atan2(dy,dx));
        g.globalAlpha=Math.min(1,age/60)*(k>.70?(1-k)/.30:1);
        g.drawImage(im,0,-h/2,w,h);
      }else if(f.kind==='impact'){
        const size=.68+.48*ease(Math.min(1,k/.32))-.14*Math.max(0,(k-.32)/.68);
        const w=f.w*size,h=w*ratio;
        g.globalAlpha=(f.a??1)*(k>.38?(1-k)/.62:1);
        g.drawImage(im,f.x-w/2,f.y-h*.52,w,h);
      }
    }finally{g.restore();}
    return true;
  }
  const api={timing,names,isSpecial,castOrigin,launch,impact,draw,ease};
  root.MBAbyssVfx=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
