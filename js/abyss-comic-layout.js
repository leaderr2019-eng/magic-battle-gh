/* Overlay layout, independent from game state. Drawn over the existing art, not baked into sprites. */
(function(root){
  const W=1000,H=663;
  // x, y (or bottom positioning), width; dialogue tail points toward its speaker.
  const layout=[
    {n:{x:18,b:18,w:470},s:{x:45,y:23,w:310,tail:[235,170],side:'bottom',anchor:.68}},
    {n:{x:526,b:18,w:456},s:{x:280,y:111,w:300,tail:[461,242],side:'bottom',anchor:.70}},
    {n:{x:18,b:18,w:425},s:{x:688,y:208,w:294,tail:[827,335],side:'bottom',anchor:.52}},
    {n:{x:18,y:18,w:435},s:{x:445,y:165,w:310,tail:[532,268],side:'bottom',anchor:.60}},
    {n:{x:18,y:18,w:460},s:{x:666,y:238,w:315,tail:[712,345],side:'bottom',anchor:.30}},
    {n:{x:18,b:18,w:424},s:{x:343,y:15,w:327,tail:[538,152],side:'bottom',anchor:.65}},
    {n:{x:18,b:18,w:460},s:{x:656,y:442,w:326,tail:[1000,538],side:'right',anchor:.62,offscreen:true}},
    {n:{x:532,b:18,w:450},s:{x:20,y:18,w:230,tail:[248,157],side:'bottom',anchor:.82}},
  ];
  const font=(size,bold=false)=>`${bold?'700':'400'} ${size}px "Astoria Comic", "PT Sans", sans-serif`;
  function wrap(ctx,text,width){const lines=[];let line='';for(const word of text.split(/\s+/)){const part=line?line+' '+word:word;if(line&&ctx.measureText(part).width>width){lines.push(line);line=word;}else line=part;}if(line)lines.push(line);return lines;}
  function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
  function caption(ctx,text,pos){const size=22,lh=27,pad=14;ctx.font=font(size,true);const lines=wrap(ctx,text,pos.w-2*pad);const h=lines.length*lh+pad*2;const x=pos.x,y=pos.y??H-pos.b-h;ctx.save();ctx.shadowColor='#080509b8';ctx.shadowBlur=6;ctx.shadowOffsetY=3;rr(ctx,x,y,pos.w,h,3);ctx.fillStyle='#ffedcd';ctx.fill();ctx.shadowColor='transparent';ctx.strokeStyle='#4b2d21';ctx.lineWidth=3.5;ctx.stroke();rr(ctx,x+5,y+5,pos.w-10,h-10,1);ctx.strokeStyle='#be9155';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#302018';ctx.font=font(size,true);ctx.textBaseline='top';lines.forEach((v,i)=>ctx.fillText(v,x+pad,y+pad+i*lh));ctx.restore();return {x,y,w:pos.w,h,lines};}
  function speech(ctx,quote,pos){const original=quote;const spoken=quote.replace(/^«|^“/,'').replace(/[»”]\s*—.*$/,'');const size=24,lh=27,pad=16;ctx.font=font(size,true);const lines=wrap(ctx,spoken,pos.w-2*pad);const extra=0,h=lines.length*lh+2*pad+extra;const x=pos.x,y=pos.y,w=pos.w;const [tx,ty]=pos.tail;const r=25;
    // draw one continuous outline; the tail has no seam inside the bubble.
    ctx.save();ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    if(pos.side==='right'){const mid=y+Math.max(r+10,Math.min(h-r-10,h*pos.anchor));ctx.lineTo(x+w,mid-10);ctx.quadraticCurveTo(tx-10,ty-15,tx,ty);ctx.quadraticCurveTo(x+w+7,mid+14,x+w,mid+14);}
    ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
    if(pos.side==='bottom'){const mid=x+Math.max(r+15,Math.min(w-r-15,w*pos.anchor));ctx.lineTo(mid+13,y+h);ctx.quadraticCurveTo(mid+2,y+h+16,tx,ty);ctx.quadraticCurveTo(mid-20,y+h+9,mid-13,y+h);}
    ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
    ctx.shadowColor='#100b12b0';ctx.shadowBlur=5;ctx.shadowOffsetY=3;ctx.fillStyle='#fff9eb';ctx.fill();ctx.shadowColor='transparent';ctx.lineWidth=3.5;ctx.strokeStyle='#302017';ctx.lineJoin='round';ctx.stroke();
    ctx.fillStyle='#322019';ctx.font=font(size,true);ctx.textBaseline='top';ctx.textAlign='center';lines.forEach((line,i)=>ctx.fillText(line,x+w/2,y+pad+i*lh));
    
    ctx.restore();return {x,y,w,h,lines,tail:pos.tail};
  }
  function draw(ctx,img,page,index){ctx.clearRect(0,0,W,H);ctx.drawImage(img,0,0,W,H);const p=layout[index];const n=caption(ctx,page.text[0],p.n);const s=speech(ctx,page.quote[0],p.s);return {n,s};}
  const out={W,H,layout,draw};
  if(typeof module!=='undefined'&&module.exports)module.exports=out;else root.AstoriaComicLayout=out;
})(typeof window!=='undefined'?window:globalThis);