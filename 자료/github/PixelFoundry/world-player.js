/* Pixel-addressed playback and input for the regional showcase. */
(() => {
  'use strict';
  const canvas=document.getElementById('world'), frame=canvas?.parentElement;
  if (!canvas || !window.PF_WORLD) return;
  const ctx=canvas.getContext('2d'), images=new Map(), keys=new Set();
  const ground=document.createElement('canvas'), g=ground.getContext('2d');
  const clips=new Map(), owned=new Set(), reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const library=new Map((window.FIELD_CATALOG?.assets || []).map(a=>[a.id,a]));
  const maps=window.FIELD_REGIONS?.maps || {farm:window.PF_WORLD};
  const directions=['e','se','s','sw','w','nw','n','ne'];
  let style='A', zone='farm', map, player, cat, mode='main', sceneAssets, npcs=new Map(),action=null;
  let tour=!reduced.matches, target=1, catTarget=1, catStep=1, catWait=0, catSpeed=0, time=0, last=0, raf=0, awake=true;
  let atmosphereMs=0, fireflies=[], environmentPlayback=false;
  let ready=false,ticket=0,scale=1,close=false,night=false,rain=false,bag=false,talk=null;
  const growth=new Map(),toolsInBag=[null,'copper-can','willow-rod',...['orchard-billhook','linden-shield','broad-hoe','iron-pickaxe','apprentice-bow'].filter(k=>library.has(k))];let equipped=0,hitFlash=0,vitality=4,battleFx=null;
  function label(ko,en){return document.documentElement.lang==='en'?en:ko;}
  function text(id,s){const n=document.getElementById(id);if(n && n.textContent!==s)n.textContent=s;}
  function message(ko,en){text('scene-message',label(ko,en));}
  function load(path){
    if (!path) return Promise.resolve();
    if (!images.has(path)){
      const im=new Image();
      const done=new Promise((resolve,reject)=>{im.onload=()=>resolve();im.onerror=()=>reject(new Error(path));});
      images.set(path,{im,done});im.src=path;
    }
    return images.get(path).done;
  }
  function img(path){return images.get(path)?.im;}
  function sprite(o){return o.kind==='prop'?library.get(o.id):sceneAssets[o.kind];}
  function initial(o){return {...o,facing:o.kind==='cat'?'e':'s',distance:0,moving:false};}
  function tilePaths(t){
    if(t.image || t.frames?.length)return [t.image||t.frames[0]];
    const prefix='assets/'+style+'/terrain/';
    return [prefix+(t.variant?'v'+t.variant+'.png':'base.png'),...(t.worn?[prefix+'worn/'+t.worn+'.png']:[])];
  }
  function decalPath(d){return d.image || 'assets/'+style+'/terrain/detail/'+d.type+'.png';}
  function objectPath(o){
    const a=sprite(o);
    if(o.growth){const stage=growth.get(o.key)??o.stage??0;return (o.stageImages||a?.variants)?.[stage] || a?.image;}
    return o.image || a?.image;
  }
  function drawTexture(where,path,x,y){const im=img(path);if(im?.complete && im.naturalWidth)where.drawImage(im,Math.round(x),Math.round(y));}
  function clearGround(){
    ground.width=map.size[0];ground.height=map.size[1];g.imageSmoothingEnabled=false;
    for(const cell of map.tiles)for(const path of tilePaths(cell))drawTexture(g,path,cell.x,cell.y);
    for(const d of map.details||[])drawTexture(g,decalPath(d),d.x,d.y);
  }
  function updateButtons(){
    const motion=document.getElementById('environment-motion');
    if(motion){
      motion.hidden=!reduced.matches;
      motion.setAttribute('aria-pressed',String(environmentPlayback));
      motion.textContent=environmentPlayback?label('환경 움직임 정지','Pause environment motion'):label('환경 움직임 재생','Play environment motion');
    }
    const actionButton=document.getElementById('field-action');
    if(actionButton)actionButton.hidden=!map?.playerAsset;
    const t=document.getElementById('tour');
    if(t){t.textContent=tour?label('자동 보행 멈춤','Pause tour'):label('자동 보행 시작','Start tour');t.setAttribute('aria-pressed',String(tour));}
    for(const id of ['close-view','night-view','rain-view','bag-view']){
      const val={'close-view':close,'night-view':night,'rain-view':rain,'bag-view':bag}[id];
      document.getElementById(id)?.setAttribute('aria-pressed',String(val));
    }
    for(const b of document.querySelectorAll('[data-zone]'))b.setAttribute('aria-pressed',String(mode==='main'&&b.dataset.zone===zone));
  }
  async function activate(id='farm',spawn=null){
    const seq=++ticket;ready=false;keys.clear();zone=id;talk=null;bag=false;action=null;last=0;
    map=mode==='pilot'?window.PF_WORLD:(maps[id]||maps.farm);
    atmosphereMs=0;fireflies=fireflyHabitat();
    if(map.weather==='storm'){night=true;rain=true;}
    hitFlash=0;vitality=4;battleFx=null;
    canvas.setAttribute('aria-busy','true');
    sceneAssets=Object.fromEntries(window.PF.assets.filter(a=>a.style===style).map(a=>[a.kind,a]));
    if(mode==='main'&&map.playerAsset&&library.has(map.playerAsset))sceneAssets.human=library.get(map.playerAsset);
    player=initial(map.objects.find(o=>o.kind==='human')||{kind:'human',x:150,y:160});
    if(spawn)[player.x,player.y]=spawn;
    const c=map.objects.find(o=>o.kind==='cat');cat=c&&{...initial(c),idleMs:0};
    npcs=new Map(map.objects.filter(o=>(o.route||o.patrol)?.length>1).map(o=>{
      const m=o.animalMotion;
      const actor={...initial(o),goal:1,wait:m?(m.loop?0:m.pause*.65):1.8,cooldown:0,striking:0,stun:0,hp:3,
        progress:0,trackSign:1,speed:m?.loop?m.speed:0};
      if(m)actor.facing=o.patrol[1][0]<o.x?'w':'e';
      return [o,actor];
    }));
    target=1;catTarget=1;catStep=1;catWait=.78;catSpeed=0;
    if(cat&&map.catRoute?.length>1)cat.facing=map.catRoute[1][0]<cat.x?'w':'e';
    if(id!=='farm')tour=false;
    const paths=new Set();
    for(const t of map.tiles){tilePaths(t).forEach(p=>paths.add(p));for(const p of t.frames||[])paths.add(p);}
    for(const d of map.details||[])paths.add(decalPath(d));
    for(const o of map.objects){
      const a=sprite(o);paths.add(objectPath(o));paths.add(a?.shadow);paths.add(o.shadow);
      if(o.growth)for(const p of o.stageImages||a?.variants||[])paths.add(p);
      if(o.dialogue)paths.add(o.dialogue.portrait);
      paths.add(o.animalMotion?.restImage);
      for(const p of a?.animations?.find(c=>c.name==='wind')?.frames||[])paths.add(p);
      for(const c of a?.animations||[])if([o.displayClip,o.moveClip,o.strikeClip,'swim','dive','sword-attack','hurt'].includes(c.name)||o.kind==='cat'&&['idle-e','idle-w'].includes(c.name))for(const p of c.frames)paths.add(p);
      if(!a?.walkSheet)continue;
      paths.add(a.walkSheet);
      Object.values(a.facing||{}).forEach(p=>paths.add(p));
      Object.values(a.directionalShadows||{}).forEach(p=>paths.add(p));
      for(const clip of a.animations.filter(c=>c.name==='idle'||!c.loop))for(const p of clip.frames)paths.add(p);
    }
    for(const id of ['inventory-slot','dialogue-panel','saffron-threads','copper-can','willow-rod','botany-journal','brook-trout','rain-shower','firefly-glow','seed-packet',map.ambient,'sword-afterimage',...toolsInBag]){
      const a=library.get(id);paths.add(a?.image);paths.add(a?.equipped?.image);
      for(const c of a?.animations||[])for(const p of c.frames)paths.add(p);
    }
    try{
      await Promise.all([...paths].filter(Boolean).map(load));
      if(seq!==ticket)return;
      clearGround();ready=true;canvas.removeAttribute('aria-busy');updateButtons();resize();wake();
      canvas.dispatchEvent(new CustomEvent('regionready',{detail:{id,style}}));
    }catch(e){if(seq===ticket){message('장면 PNG를 열 수 없습니다. 압축을 모두 푼 후 열어 주세요.','A scene PNG could not load. Extract the full package.');console.error('Missing scene texture',e.message);}}
  }
  function blocked(x,y,actor){
    return map.objects.some(o=>{
      if(npcs.has(o) && npcs.get(o)===actor)return false;
      o=npcs.get(o)||o;
      if(o.hp===0)return false;
      if(o.kind==='cat'||o.kind==='human')return false;
      const a=sprite(o),r=o.collision||a?.collisionRectRelativeToPivot;
      if(!r)return false;
      const w=actor.kind==='cat'?2:4;
      return x+w>o.x+r[0] && x-w<o.x+r[0]+r[2] && y>o.y+r[1] && y-3<o.y+r[1]+r[3];
    }) || (map.barriers||[]).some(r=>x+3>r[0]&&x-3<r[0]+r[2]&&y>r[1]&&y-3<r[1]+r[3]);
  }
  function move(actor,dx,dy){
    const ox=actor.x,oy=actor.y;
    const x=Math.max(5,Math.min(map.size[0]-5,ox+dx)),y=Math.max(6,Math.min(map.size[1]-2,oy+dy));
    if(!blocked(x,oy,actor))actor.x=x;
    if(!blocked(actor.x,y,actor))actor.y=y;
    const ax=actor.x-ox,ay=actor.y-oy,travel=Math.hypot(ax,ay);
    actor.moving=travel>.001;
    if(actor.moving){
      actor.facing=actor.kind==='cat'?(ax>=0?'e':'w'):directions[(Math.round(Math.atan2(ay,ax)/(Math.PI/4))+8)%8];
      actor.distance+=travel;
    }
    return travel;
  }
  function travelTo(actor,p,dt,speed){
    const dx=p[0]-actor.x,dy=p[1]-actor.y,len=Math.hypot(dx,dy);
    if(len<.04)return true;
    const step=Math.min(speed*dt,len);
    return move(actor,dx*step/len,dy*step/len)>=len-.04;
  }
  function advanceAnimal(o,dt){
    const m=o.animalMotion,points=o.patrol,marks=m.trackDistances,end=marks.at(-1);
    if(o.wait>0){
      o.wait=Math.max(0,o.wait-dt);
      if(o.wait<.18){
        const next=o.trackSign>0?points[1]:points.at(-2);
        o.facing=next[0]<o.x?'w':'e';
      }
      return;
    }
    const remaining=o.trackSign>0?end-o.progress:o.progress,accel=m.speed*3.6;
    o.speed=m.loop?m.speed:Math.min(m.speed,o.speed+accel*dt,Math.sqrt(2*accel*remaining));
    const travel=m.loop?o.speed*dt:Math.min(remaining,o.speed*dt);
    o.progress+=o.trackSign*travel;
    o.progress=m.loop?o.progress%end:Math.max(0,Math.min(end,o.progress));
    let j=1;
    while(j<marks.length-1 && marks[j]<o.progress)j++;
    const t=(o.progress-marks[j-1])/(marks[j]-marks[j-1]);
    const a=points[j-1],b=points[j],x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t;
    const dx=x-o.x,dy=y-o.y,len=Math.hypot(dx,dy);
    if(Math.abs(dx)>len*.16)o.facing=dx<0?'w':'e';
    o.x=x;o.y=y;o.moving=len>.0001;o.distance+=len;
    if(!m.loop && travel>=remaining-.00001){
      o.wait=m.pause;o.trackSign*=-1;o.speed=0;
      o.distance=Math.round(o.distance/m.stride)*m.stride;
    }
  }
  function advance(dt){
    time+=dt;
    const dx=+(keys.has('arrowright')||keys.has('d'))-+(keys.has('arrowleft')||keys.has('a'));
    const dy=+(keys.has('arrowdown')||keys.has('s'))-+(keys.has('arrowup')||keys.has('w'));
    player.moving=false;
    if(action){
      action.ms+=dt*1000;
      if(action.ms>=action.total){const finish=action.finish;action=null;finish();}
    }else if(!talk&&!bag){
      if(dx||dy){const v=60*dt/Math.hypot(dx,dy);move(player,dx*v,dy*v);}
      else if(tour && map.tour?.length>1){
        if(travelTo(player,map.tour[target],dt,60))target=(target+1)%map.tour.length;
      }
    }
    if(cat){
      const beforeFacing=cat.facing;
      cat.moving=false;
      if(map.catRoute?.length>1 && (!reduced.matches||tour)){
        const goal=map.catRoute[catTarget];
        if(catWait>0){
          catWait=Math.max(0,catWait-dt);
          if(catWait<.18)cat.facing=goal[0]<cat.x?'w':'e';
        }else{
          const remaining=Math.hypot(goal[0]-cat.x,goal[1]-cat.y);
          catSpeed=Math.min(22,catSpeed+80*dt,Math.sqrt(160*remaining));
          if(travelTo(cat,goal,dt,catSpeed)){
            cat.x=goal[0];cat.y=goal[1];
            if(catTarget===0||catTarget===map.catRoute.length-1){
              catStep*=-1;catWait=1.22;catSpeed=0;
              const stride=sceneAssets.cat.stridePixels,contact=Math.round(cat.distance/stride)*stride;
              if(Math.abs(cat.distance-contact)<.1)cat.distance=contact;
            }
            catTarget+=catStep;
          }
        }
      }
      cat.idleMs=cat.moving||cat.facing!==beforeFacing?0:cat.idleMs+dt*1000;
    }
    for(const [raw,npc] of npcs){
      npc.moving=false;
      if(npc.hp===0)continue;
      const lastStrike=npc.striking;
      npc.cooldown=Math.max(0,npc.cooldown-dt);npc.striking=Math.max(0,npc.striking-dt);npc.stun=Math.max(0,npc.stun-dt);
      if(lastStrike>.26&&npc.striking<=.26&&!npc.stun&&Math.hypot(npc.x-player.x,npc.y-player.y)<45){
        hitFlash=.22;vitality--;
        if(vitality<=0){const spawn=map.objects.find(o=>o.kind==='human');player.x=spawn.x;player.y=spawn.y;vitality=4;}
        message('체력 '+vitality+' / 4','Vitality '+vitality+' / 4');
      }
      if(npc.stun>0||npc.striking>0)continue;
      if(npc.enemy&&!talk&&!bag&&npc.cooldown===0&&Math.hypot(npc.x-player.x,npc.y-player.y)<43){
        npc.striking=.58;npc.cooldown=2.35;continue;
      }
      if(talk===npc.dialogue || reduced.matches)continue;
      if(npc.animalMotion){advanceAnimal(npc,dt);continue;}
      const route=raw.route||raw.patrol;
      if(npc.wait>0)npc.wait-=dt;
      else if(travelTo(npc,route[npc.goal],dt,npc.enemy?22:30)){
        npc.goal=(npc.goal+1)%route.length;npc.wait=1.8;
      }
    }
    hitFlash=Math.max(0,hitFlash-dt);
  }
  function cycle(anim,t){
    let v=t%anim.durationsMs.reduce((s,n)=>s+n,0);
    for(let i=0;i<anim.frames.length;i++){if(v<anim.durationsMs[i])return anim.frames[i];v-=anim.durationsMs[i];}
    return anim.frames[0];
  }
  function fireflyHabitat(){
    if(map.indoors || !['farm','forest','orchard'].includes(zone))return [];
    const plants=['tree','river-willow','hollow-stump','saffron-crocus','orchard-pear','mandarin-tree'];
    const anchors=[],insects=[];
    for(const o of map.objects){
      if(!plants.includes(o.id||o.kind) || anchors.some(a=>Math.hypot(a.x-o.x,a.y-o.y)<88))continue;
      anchors.push(o);
      for(let k=0;k<3;k++){
        const seed=(o.x*31+o.y*17+k*53)%997;
        insects.push({seed,x:o.x+seed%63-31,y:o.y-12-(seed*7)%37});
      }
    }
    return insects;
  }
  function drawFireflies(cx,cy){
    const a=library.get('firefly-glow'),pulse=a?.animations?.[0];
    if(!pulse || rain || map.weather==='storm' || style!=='A')return;
    const ms=atmosphereMs,t=ms/1000;
    ctx.save();
    for(const insect of fireflies){
      const s=insect.seed,p=s*.173;
      const sweepX=Math.sin(t*(.133+.011*(s%7))+p*.63)*(23+s%16);
      const sweepY=Math.sin(t*(.176+.013*(s%5))+p*1.71)*(8+s%11);
      const x=insect.x+sweepX+Math.sin(t*(.24+.025*(s%7))+p)*(6+s%9)+3.5*Math.sin(t*.79+p*1.9);
      const y=insect.y+sweepY+Math.sin(t*(.32+.04*(s%5))+p*1.3)*(3+s%6)+2.5*Math.cos(t*.67+p*.8);
      const brightness=.5+.5*Math.sin(t*(.72+.07*(s%5))+p);
      ctx.globalAlpha=.30+.68*brightness*brightness;
      const px=Math.max(12,Math.min(map.size[0]-12,x)),py=Math.max(12,Math.min(map.size[1]-12,y));
      drawTexture(ctx,cycle(pulse,ms*(.74+.061*(s%9))+s*83),px-cx-a.pivot[0],py-cy-a.pivot[1]);
    }
    ctx.restore();
  }
  function drawActor(o,cx,cy){
    const a=sprite(o),pivot=o.pivot||a?.pivot||[0,0];
    const x=Math.round(o.x-pivot[0])-cx,y=Math.round(o.y-pivot[1])-cy;
    if(o===player && action){drawTexture(ctx,cycle(action.clip,Math.min(action.ms,action.total-1)),x,y);return;}
    if(o===player && zone==='underwater'){
      const swim=a?.animations.find(c=>c.name==='swim');
      if(swim){ctx.save();if(o.facing.includes('w')){ctx.translate(x+a.width,y);ctx.scale(-1,1);drawTexture(ctx,cycle(swim,time*1000),0,0);}else drawTexture(ctx,cycle(swim,time*1000),x,y);ctx.restore();return;}
    }
    if(o.animalMotion){
      const m=o.animalMotion,clipName=o.striking>0?o.strikeClip:o.moving?o.moveClip:o.displayClip;
      const anim=a?.animations?.find(c=>c.name===clipName);
      const profile=anim?.motionProfile||a?.motionProfile||m;
      const facing=profile.facing||m.facing;
      const flip=facing!=='front'&&((o.facing==='w')!==(facing==='w'));
      const anchorX=Math.round(o.x)-cx,anchorY=Math.round(o.y)-cy-(m.elevation||0);
      let path=m.restImage||a?.image;
      if(anim){
        const duration=anim.durationsMs.reduce((sum,v)=>sum+v,0);
        const elapsed=o.striking>0?Math.min(duration-1,(.58-o.striking)*1000):
          o.moving?o.distance/m.stride*duration:time*1000;
        path=cycle(anim,Math.max(0,elapsed));
      }
      ctx.save();ctx.translate(anchorX,anchorY);if(flip)ctx.scale(-1,1);
      if(o.stun>0)ctx.globalAlpha=.65;
      drawTexture(ctx,path,-pivot[0],-pivot[1]);ctx.restore();return;
    }
    if(o.displayClip){
      const name=o.striking>0?o.strikeClip:o.moving?o.moveClip:o.displayClip,cl=a?.animations?.find(c=>c.name===name);
      if(cl){ctx.save();if(o.stun>0)ctx.globalAlpha=.65;drawTexture(ctx,cycle(cl,(time+o.x*.003)*1000),x,y);ctx.restore();return;}
    }
    if(a?.walkSheet && o.moving){
      const cols=a.walkFrameCount,row=a.walkDirections.indexOf(o.facing);
      const i=Math.floor(o.distance/a.stridePixels*cols)%cols;
      if(row>=0){ctx.drawImage(img(a.walkSheet),i*a.width,row*a.height,a.width,a.height,x,y,a.width,a.height);return;}
    }
    let path=objectPath(o);
    const wind=a?.animations?.find(c=>c.name==='wind');
    if(wind && (!reduced.matches || environmentPlayback || atmosphereMs>0))path=cycle(wind,atmosphereMs+o.x*4);
    if(a?.facing && o.facing){
      const idle=a.animations.find(c=>c.name===(o.kind==='cat'?'idle-'+o.facing:'idle'));
      path=((o.kind==='cat'||o.facing==='s')&&idle&&!reduced.matches)?cycle(idle,o.kind==='cat'?o.idleMs:time*1000):a.facing[o.facing]||path;
    }
    drawTexture(ctx,path,x,y);
  }
  function drawGear(o,cx,cy){
    const gear=library.get(toolsInBag[equipped])?.equipped;
    if(!gear||action||mode!=='main')return;
    const mirror=o.facing.includes('w')||o.facing==='s';
    const phase=o.moving?Math.floor(o.distance/28*8)%8:2;
    const hand=sceneAssets.human.handGrips?.[o.facing]?.[phase]||[40,39];
    const handX=Math.round(o.x)-cx+hand[0]-32,handY=Math.round(o.y)-cy+hand[1]-61;
    ctx.save();ctx.translate(handX,handY);if(mirror)ctx.scale(-1,1);
    drawTexture(ctx,gear.image,-gear.grip[0],-gear.grip[1]);ctx.restore();
  }
  function nine(path,x,y,w,h,a=6){
    const im=img(path);if(!im)return;
    const sx=[0,a,im.width-a,im.width],sy=[0,a,im.height-a,im.height];
    const dx=[x,x+a,x+w-a,x+w],dy=[y,y+a,y+h-a,y+h];
    for(let j=0;j<3;j++)for(let i=0;i<3;i++)ctx.drawImage(im,sx[i],sy[j],sx[i+1]-sx[i],sy[j+1]-sy[j],dx[i],dy[j],dx[i+1]-dx[i],dy[j+1]-dy[j]);
  }
  function render(){
    const cw=canvas.width,ch=canvas.height;
    const cx=Math.max(0,Math.min(map.size[0]-cw,Math.round(player.x-cw/2)));
    const offset=(map.cameraOffset?.[1]??-44)*ch/256;
    const cy=Math.max(0,Math.min(map.size[1]-ch,Math.round(player.y+offset-ch/2)));
    ctx.imageSmoothingEnabled=false;ctx.clearRect(0,0,cw,ch);ctx.drawImage(ground,-cx,-cy);
    for(const t of map.tiles)if(t.frames?.length){
      const id=(Math.floor(time*1000/(t.timer||160))+(t.phase||0))%t.frames.length;
      drawTexture(ctx,t.frames[id],t.x-cx,t.y-cy);
    }
    const all=map.objects.map(o=>o.kind==='human'?player:o.kind==='cat'?cat:npcs.get(o)||o).filter(o=>o&&o.hp!==0);
    const objects=all.filter(o=>o.drawLayer!=='ground').sort((a,b)=>a.y-b.y);
    for(const o of all.filter(o=>o.drawLayer==='ground'))drawActor(o,cx,cy);
    for(const o of objects){
      const a=sprite(o),path=o.shadow||a?.directionalShadows?.[o.facing]||a?.shadow,p=o.pivot||a?.pivot||[0,0];
      if(path)drawTexture(ctx,path,o.x-p[0]-cx,o.y-p[1]-cy);
    }
    for(const o of objects){
      const back=o===player&&o.facing.startsWith('n');
      if(back)drawGear(o,cx,cy);
      drawActor(o,cx,cy);
      if(o===player&&!back)drawGear(o,cx,cy);
    }
    if(night && !map.indoors && zone!=='workshop'){
      ctx.fillStyle='rgba(30,37,91,.38)';ctx.fillRect(0,0,cw,ch);
      drawFireflies(cx,cy);
    }
    if(rain && !map.indoors && zone!=='workshop'){
      ctx.fillStyle='rgba(62,83,110,.16)';ctx.fillRect(0,0,cw,ch);
      const a=library.get('rain-shower'),clip=a?.animations[0];
      if(a)for(let j=0;j<17;j++){
        const s=time+(j*21.31)%2,xx=(j*113+cw+s*18)%cw, yy=(s*121+j*47)%ch;
        drawTexture(ctx,clip?cycle(clip,s*1000):a.image,xx,yy);
      }
    }
    if(bag){
      const items=[...owned],slot=library.get('inventory-slot');
      if(slot)items.forEach((id,i)=>{const x=12+i*43;nine(slot.image,x,12,41,42,8);const a=library.get(id);if(a)drawTexture(ctx,a.image,x+Math.floor((41-a.width)/2),16);});
    }
    if(map.ambient && !reduced.matches){
      const c=library.get(map.ambient)?.animations?.[0];
      if(c){ctx.save();ctx.globalAlpha=.46;for(let j=0;j<6;j++)drawTexture(ctx,cycle(c,(time+j*.61)*1000),(j*127+9)%cw,(j*61+18)%ch);ctx.restore();}
    }
    if(hitFlash>0){ctx.save();ctx.globalAlpha=hitFlash*1.2;ctx.fillStyle='#ad594a';ctx.fillRect(0,0,cw,ch);ctx.restore();}
    if(battleFx){const a=library.get('sword-afterimage'),clip=a?.animations?.[0],ms=(time-battleFx.start)*1000;
      if(clip&&ms<clip.durationsMs.reduce((sum,n)=>sum+n,0))drawTexture(ctx,cycle(clip,ms),battleFx.x-cx-a.pivot[0],battleFx.y-cy-a.pivot[1]);else battleFx=null;}
    if(talk){
      const panel=library.get('dialogue-panel');if(panel)nine(panel.image,12,ch-78,cw-24,67,12);
      const portrait=img(talk.portrait);
      if(portrait){const extent=Math.min(56,portrait.width);ctx.drawImage(portrait,18,ch-72,extent,extent);}
      ctx.fillStyle='#402e27';ctx.font='bold 11px "Malgun Gothic",sans-serif';ctx.textBaseline='top';
      ctx.fillText(label(talk.name,talk.nameEn),80,ch-71);
      ctx.font='10px "Malgun Gothic",sans-serif';
      let line='',lineY=ch-55;
      for(const word of label(talk.text,talk.textEn).split(' ')){
        const next=line?line+' '+word:word;
        if(line && ctx.measureText(next).width>cw-110){ctx.fillText(line,80,lineY);lineY+=13;line=word;}else line=next;
        if(lineY>ch-24)break;
      }
      if(lineY<=ch-24)ctx.fillText(line,80,lineY);
    }
  }
  // Select an integer number of physical display pixels per logical pixel.
  // The canvas keeps a native-pixel viewport and the camera follows the actor.
  function resize(){
    if(!frame.clientWidth)return;
    const dpr=devicePixelRatio||1, box=frame.getBoundingClientRect();
    const pixelWidth=Math.max(100,Math.floor(box.width*dpr));
    scale=Math.max(1,Math.round(pixelWidth/480))*(close?2:1);
    const w=Math.min(480,Math.max(88,Math.floor(pixelWidth/scale)));
    const h=Math.min(256,Math.max(72,Math.floor(Math.round(pixelWidth*256/480)/scale)));
    frame.style.height=(h*scale/dpr)+'px';
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    canvas.style.width=(w*scale/dpr)+'px';canvas.style.height=(h*scale/dpr)+'px';
    canvas.style.left=((Math.round(box.left*dpr+(pixelWidth-w*scale)/2)-box.left*dpr)/dpr)+'px';
    canvas.style.top=((Math.round(box.top*dpr)-box.top*dpr)/dpr)+'px';
    if(ready)render();
  }
  function tick(now){
    raf=0;if(!ready||!awake||document.hidden)return;
    const elapsed=last?Math.max(0,now-last):0;last=now;
    if(!reduced.matches || environmentPlayback)atmosphereMs+=elapsed;
    const dt=Math.min(.1,elapsed/1000);
    const n=Math.max(1,Math.ceil(dt*60));
    for(let i=0;i<n;i++)advance(dt/n);
    render();wake();
  }
  function wake(){if(!raf && ready && awake && !document.hidden)raf=requestAnimationFrame(tick);}
  function toggleTour(on=!tour){
    if(on && !(map.tour?.length>1))return;
    tour=on;keys.clear();
    if(on){[player.x,player.y]=map.tour[0];player.distance=0;target=1;talk=null;bag=false;}
    updateButtons();
  }
  function interact(){
    if(!ready||action)return;
    if(talk){talk=null;message('대화를 마쳤습니다.','Conversation ended.');return;}
    const npc=map.objects.map(o=>npcs.get(o)||o).find(o=>o.dialogue&&Math.hypot(player.x-o.x,player.y-o.y)<53);
    if(npc){talk=npc.dialogue;tour=false;keys.clear();message(talk.name+' · '+talk.text,talk.nameEn+' · '+talk.textEn);updateButtons();return;}
    for(const e of map.exits||[])if(player.x>=e.x-8&&player.x<=e.x+e.w+8&&player.y>=e.y-8&&player.y<=e.y+e.h+8){
      tour=false;message('지역을 이동했습니다.','Entered the next area.');activate(e.to,e.spawn);return;
    }
    const crop=map.objects.filter(o=>o.growth).sort((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)-Math.hypot(b.x-player.x,b.y-player.y))[0];
    if(crop && Math.hypot(crop.x-player.x,crop.y-player.y)<36){
      const stage=growth.get(crop.key)??crop.stage;
      perform(stage===3?'harvest':'water',()=>{
        if(stage===3){growth.set(crop.key,4);const id=crop.harvest||'saffron-threads';owned.add(id);const a=library.get(id);message((a?.nameKo||'작물')+' 수확 · I 키로 가방 열기','Harvested '+(a?.nameEn||'crop')+'. Press I to open the bag.');}
        else{growth.set(crop.key,stage===4?0:stage+1);message('작물의 다음 성장 단계를 표시했습니다.','Showing the next growth stage.');}
      });
      return;
    }
    if(map.fishing && Math.hypot(player.x-map.fishing[0],player.y-map.fishing[1])<43){
      perform('cast',()=>{owned.add('brook-trout');message('송어를 낚았습니다. I 키로 가방을 엽니다.','Caught a trout. Press I to open the bag.');});return;
    }
    message('문 앞, 작물, 약초상 또는 낚시 잔교 가까이에서 E를 누르세요.','Press E near a doorway, crop, herbalist or fishing pier.');
  }
  function perform(name,finish){
    const clip=sceneAssets.human.animations.find(c=>c.name===name);
    tour=false;keys.clear();updateButtons();player.moving=false;player.facing=name==='harvest'?'se':'e';
    if(clip)action={clip,ms:0,total:clip.durationsMs.reduce((a,b)=>a+b,0),finish};else finish();
  }
  function fieldAction(){
    if(!ready||action||talk||bag)return;
    if(zone==='underwater'){perform('dive',()=>message('잠수 지점을 살폈습니다.','Inspected the dive site.'));return;}
    const hero=sceneAssets.human;
    if(!hero.animations.some(c=>c.name==='sword-attack'))return;
    perform('sword-attack',()=>{
      battleFx={start:time,x:player.x+15,y:player.y-18};
      const target=[...npcs.values()].find(n=>n.enemy&&n.hp>0&&Math.hypot(n.x-player.x,n.y-player.y)<64);
      if(target){target.hp--;target.stun=1.1;target.cooldown=2.1;target.striking=0;
        message(target.hp?'적 체력 '+target.hp+' / 3':'전투 종료',target.hp?'Enemy vitality '+target.hp+' / 3':'Encounter cleared');}
    });
  }
  function bagToggle(){bag=!bag;talk=null;keys.clear();if(bag)tour=false;updateButtons();message(bag?'가방을 열었습니다.':'가방을 닫았습니다.',bag?'Bag open.':'Bag closed.');}
  function gearToggle(){
    equipped=(equipped+1)%toolsInBag.length;
    const a=library.get(toolsInBag[equipped]);message(a?'장착 · '+a.nameKo:'도구를 넣었습니다.',a?'Equipped · '+a.nameEn:'Tool stowed.');
  }
  canvas.addEventListener('keydown',e=>{
    const k=e.key.toLowerCase();
    if(['arrowleft','arrowright','arrowup','arrowdown','a','s','d','w'].includes(k)){
      e.preventDefault();if(tour)toggleTour(false);keys.add(k);wake();return;
    }
    if(e.repeat)return;
    if(k==='e'){e.preventDefault();interact();}
    if(k==='i'){e.preventDefault();bagToggle();}
    if(k==='q'){e.preventDefault();gearToggle();}
    if(k==='f'){e.preventDefault();fieldAction();}
    if(k==='n'){e.preventDefault();night=!night;updateButtons();}
    if(k==='r'){e.preventDefault();rain=!rain;updateButtons();}
    if(k===' '){e.preventDefault();toggleTour();}
    if(k==='escape'){talk=null;bag=false;updateButtons();message('','');}
  });
  canvas.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointerdown',()=>canvas.focus({preventScroll:true}));
  canvas.addEventListener('blur',()=>keys.clear());
  document.addEventListener('visibilitychange',()=>{last=0;keys.clear();wake();});
  new IntersectionObserver(([e])=>{awake=e.isIntersecting;last=0;wake();}).observe(canvas);
  new ResizeObserver(resize).observe(frame);
  window.addEventListener('resize',resize);
  document.addEventListener('fieldlanguage',updateButtons);
  reduced.addEventListener('change',()=>{environmentPlayback=false;updateButtons();wake();});
  document.getElementById('environment-motion')?.addEventListener('click',()=>{
    if(!reduced.matches)return;
    environmentPlayback=!environmentPlayback;updateButtons();wake();
  });
  for(const b of document.querySelectorAll('[data-zone]'))b.addEventListener('click',()=>{
    mode='main';style='A';tour=b.dataset.zone==='farm'&&!reduced.matches;message('','');activate(b.dataset.zone);
  });
  document.getElementById('tour')?.addEventListener('click',()=>toggleTour());
  document.getElementById('interact')?.addEventListener('click',interact);
  document.getElementById('close-view')?.addEventListener('click',()=>{close=!close;resize();updateButtons();});
  document.getElementById('night-view')?.addEventListener('click',()=>{night=!night;updateButtons();});
  document.getElementById('rain-view')?.addEventListener('click',()=>{rain=!rain;updateButtons();});
  document.getElementById('bag-view')?.addEventListener('click',bagToggle);
  document.getElementById('equip-view')?.addEventListener('click',gearToggle);
  document.getElementById('field-action')?.addEventListener('click',fieldAction);
  owned.add('seed-packet');owned.add('botany-journal');owned.add('copper-can');owned.add('willow-rod');
  window.FieldScene={
    travel(id){if(!maps[id])return;style='A';mode='main';tour=false;message('','');activate(id);},
    setStyle(s){style=s;mode='pilot';tour=!reduced.matches;activate('farm');},
    reset(){tour=!reduced.matches&&zone==='farm';activate(zone);},
    labels:updateButtons
  };
  activate();
})();
