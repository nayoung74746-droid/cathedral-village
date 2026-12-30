(() => {
  'use strict';
  const get=id=>document.getElementById(id),units=window.PixelFoundryUnits;
  const unit=get('unit'),clip=get('clip'),canvas=get('screen'),ctx=canvas.getContext('2d');
  let record,animation,frames=[],time=0,last=0,playing=false,request=0,index=-1;
  for(const a of units)unit.add(new Option(a.nameKo+' · '+a.nameEn,a.id));
  function frameAt(ms){
    if(!animation)return 0;
    const times=animation.durationsMs,total=times.reduce((a,b)=>a+b,0);
    let t=animation.loop?ms%total:Math.min(ms,total-1);
    for(let i=0;i<times.length;i++){if(t<times[i])return i;t-=times[i];}
    return times.length-1;
  }
  function show(i){
    if(!frames[i])return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(frames[i],0,0);
    index=i;get('status').textContent=record.width+' × '+record.height+' px  ·  '+(i+1)+' / '+frames.length;
    get('download').href=frames[i].src;
  }
  function resize(){
    const n=Math.max(1,Math.round(Number(get('zoom').value)*devicePixelRatio))/devicePixelRatio;
    canvas.style.width=(canvas.width*n)+'px';canvas.style.height=(canvas.height*n)+'px';
  }
  function toggle(on){playing=on;get('play').textContent=on?'일시 정지':'재생';}
  async function selectClip(){
    const ticket=++request;toggle(false);time=0;last=0;index=-1;frames=[];
    animation=record.animations.find(c=>c.name===clip.value);
    const paths=animation?animation.frames:[record.image];
    get('play').disabled=paths.length<2;
    try{
      const loaded=await Promise.all(paths.map(p=>new Promise((ok,fail)=>{
        const img=new Image();img.onload=()=>ok(img);img.onerror=fail;img.src='../../'+p;
      })));
      if(ticket!==request)return;frames=loaded;
      canvas.width=record.width;canvas.height=record.height;ctx.imageSmoothingEnabled=false;resize();show(0);
      toggle(!!animation && !matchMedia('(prefers-reduced-motion: reduce)').matches);
    }catch(e){if(ticket===request)get('status').textContent='원본 PNG 경로를 확인하세요.';}
  }
  function selectUnit(){
    record=units.find(a=>a.id===unit.value);clip.replaceChildren(new Option('기준 자세','base'));
    for(const a of record.animations)clip.add(new Option(a.name,a.name));
    clip.value=record.animations.find(c=>c.name==='walk-e')?.name||record.animations[0]?.name||'base';
    selectClip();
  }
  function tick(now){
    if(playing && frames.length && !document.hidden){
      if(last)time+=Math.min(100,now-last);
      const i=frameAt(time);if(i!==index)show(i);
      if(animation && !animation.loop && time>=animation.durationsMs.reduce((a,b)=>a+b,0))toggle(false);
    }
    last=now;requestAnimationFrame(tick);
  }
  unit.value='field-botanist';unit.onchange=selectUnit;clip.onchange=selectClip;get('zoom').onchange=resize;
  get('play').onclick=()=>{if(!playing && animation && !animation.loop && index===frames.length-1)time=0;last=0;toggle(!playing);};
  selectUnit();requestAnimationFrame(tick);
})();
