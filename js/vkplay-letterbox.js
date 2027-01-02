/* VK Play only: rasterize ambient letterbox art instead of enabling a CSS
   filter layer (which caused unstable HUD composition in the old WebView). */
(function(root){
  'use strict';
  const doc=root.document, html=doc.documentElement;
  const property='--mb-vkp-letterbox';
  const fallback='assets/bg/fon_menu_hd.webp?v=18806';
  let installed=false;
  function install(){
    if(installed||!html.classList.contains('vkplay-ui-safe')||!doc.body||
       typeof root.MutationObserver!=='function'||typeof root.Image!=='function')return;
    const ui=doc.getElementById('ui');
    if(!ui)return;
    installed=true;
    let active='',generation=0;
    const cache=new Map();
    function currentSource(){
      const loading=ui.querySelector('.loading-art .loading-bg');
      if(loading&&loading.getAttribute('src'))return {src:loading.getAttribute('src'),image:loading};
      const value=doc.body.style.getPropertyValue('--mb-ambient-bg').trim();
      const match=/^url\(["']?(assets\/bg\/[a-zA-Z0-9_]+\.(?:jpg|webp)(?:\?[a-zA-Z0-9_=.-]+)?)["']?\)$/.exec(value);
      return {src:match?match[1]:fallback,image:null};
    }
    function rasterize(img){
      if(!img.naturalWidth||!img.naturalHeight)return null;
      const tiny=doc.createElement('canvas');
      tiny.width=64;
      tiny.height=Math.max(1,Math.round(tiny.width*img.naturalHeight/img.naturalWidth));
      const ctx=tiny.getContext('2d');
      if(!ctx)return null;
      ctx.imageSmoothingEnabled=true;
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(img,0,0,tiny.width,tiny.height);
      // A tiny CPU box blur, with clamped borders; never enable a live CSS
      // blur/backdrop or transform on the game's stage or HUD.
      const w=tiny.width,h=tiny.height,pixels=ctx.getImageData(0,0,w,h);
      const original=new Uint8ClampedArray(pixels.data),r=2;
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const color=[0,0,0,0];
        for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){
          const i=(Math.max(0,Math.min(h-1,y+dy))*w+Math.max(0,Math.min(w-1,x+dx)))*4;
          for(let c=0;c<4;c++)color[c]+=original[i+c];
        }
        const i=(y*w+x)*4;
        for(let c=0;c<4;c++)pixels.data[i+c]=color[c]/25;
      }
      ctx.putImageData(pixels,0,0);
      return tiny.toDataURL('image/png');
    }
    function refresh(){
      const next=currentSource(),src=next.src;
      if(!src||src===active)return;
      active=src;
      const request=++generation;
      const set=data=>{if(request===generation&&data)html.style.setProperty(property,'url("'+data+'")');};
      if(cache.has(src)){set(cache.get(src));return;}
      const image=next.image||new root.Image();
      let done=false;
      function loaded(){
        if(done||!image.naturalWidth)return;
        done=true;
        try{
          const data=rasterize(image);
          if(!data)return;
          cache.set(src,data);
          if(cache.size>24)cache.delete(cache.keys().next().value);
          set(data);
        }catch(e){/* Retain the previous soft background or the solid fallback. */}
      }
      if(next.image){
        if(image.complete)loaded();
        else image.addEventListener('load',loaded,{once:true});
      }else{
        image.addEventListener('load',loaded,{once:true});
        image.src=src;
        if(image.complete)loaded();
      }
    }
    const observer=new root.MutationObserver(refresh);
    observer.observe(doc.body,{attributes:true,attributeFilter:['style']});
    observer.observe(ui,{childList:true});
    refresh();
  }
  // An early launcher detection or the later verified SDK handshake may enable
  // safe mode. Other platforms never allocate a canvas or touch the background.
  root.addEventListener('mb-vkp-ui-change',install);
  install();
})(window);
