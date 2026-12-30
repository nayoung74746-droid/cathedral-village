(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const all = window.FIELD_CATALOG || {assets:[],stats:{},categoryPackages:{}};
  const pilot = window.PF || {assets:[]};
  const categories = {terrain:["지형","Terrain"],nature:["자연물","Nature"],buildings:["건축물","Buildings"],furniture:["가구·소품","Furniture"],characters:["인물","Characters"],animals:["동물","Animals"],items:["아이템","Items"],effects:["효과","Effects"],ui:["인터페이스","UI"],portraits:["초상화","Portraits"],backgrounds:["배경","Backdrops"]};
  const regions = {farm:["살구빛 농가","Apricot farm"],workshop:["약초사의 공방","Herbalist’s workshop"],forest:["숲속 연못","Woodland pool"],village:["마을 광장","Village square"],residential:["느릅나무 골목","Elm Lane"],mountain:["관측소 고갯길","Observatory Pass"],harbor:["밀물 부두","Tidewater Quay"],underwater:["잠긴 산호초","Sunken Reef"],cavern:["청람 광산","Azurite Mine"],ruins:["물결무늬 회랑","Wave-Carved Cloister"],snowfield:["별빛 설원","Starlit Snowfield"],"storm-watch":["폭풍의 곶","Storm Headland"],orchard:["물레방아 과수원","Mill Orchard"],"bakery-kitchen":["제과점 주방","Bakehouse Kitchen"],"seed-store":["종자 교환소","Seed Exchange"],"fisher-home":["어부의 집","Fisher’s House"]};
  const subjects = {tree:["나무","Tree"],house:["건축물","House"],human:["인물","Character"],cat:["동물","Animal"],terrain:["지형","Terrain"]};
  const styles = {A:["살구빛 정원","Apricot Garden"],B:["녹청빛 공방","Verdigris Workshop"],C:["월광 온실","Moonlit Glasshouse"]};
  const directions = {s:["남","South"],se:["남동","Southeast"],e:["동","East"],ne:["북동","Northeast"],n:["북","North"],nw:["북서","Northwest"],w:["서","West"],sw:["남서","Southwest"]};
  const state = {lang:"ko",mode:"main",kind:"house",zoom:"fit",back:"checker",zone:"farm",legacyStyle:null};
  const originals = new Map([...document.querySelectorAll("[data-en],[data-en-aria],[data-en-placeholder],[data-en-alt]")].map(n=>[n,[n.textContent,n.getAttribute("aria-label"),n.getAttribute("placeholder"),n.getAttribute("alt")]]));
  const t = (ko,en) => state.lang==="ko"?ko:en;
  const label = pair => pair?t(pair[0],pair[1]):"";
  const node = (tag,cl="",txt=null) => {
    const out=document.createElement(tag); if(cl)out.className=cl; if(txt!=null)out.textContent=txt; return out;
  };
  function button(text,call) {const el=node("button","",text);el.type="button";el.addEventListener("click",call);return el;}
  function link(text,path,dl=true) {const el=node("a","",text);el.href=path;if(dl)el.download="";return el;}
  function select(options,value,accessibleName) {
    const el=node("select");el.setAttribute("aria-label",accessibleName);
    for(const [key,text] of options)el.add(new Option(text,key));
    el.value=String(value);
    return el;
  }
  function resetSelect(el,options) {
    const prev=el.value;el.replaceChildren(...options.map(([v,txt])=>new Option(txt,v)));
    el.value=options.some(o=>o[0]===prev)?prev:options[0][0];
  }
  function pressedList(parent,list,selected,click) {
    parent.replaceChildren();
    for (const [id,text] of list) {
      const b=button(text,()=>click(id));b.dataset.value=id;b.setAttribute("aria-pressed",String(id===selected));parent.append(b);
    }
  }
  let currentPlayer=null;
  function stopPlayer(){currentPlayer?.stop();}
  function sortedCategories() {
    const present=new Set(all.assets.map(a=>a.category).filter(Boolean));
    return [...Object.keys(categories).filter(k=>present.has(k)),...[...present].filter(k=>!(k in categories))];
  }
  function refreshFilters() {
    resetSelect($("world-location"),Object.keys(window.FIELD_REGIONS?.maps||{}).map(k=>[k,label(regions[k])||k]));
    $("world-location").value=state.zone;
    resetSelect($("category-filter"),[["all",t("모든 분류","All categories")],...sortedCategories().map(c=>[c,label(categories[c])||c])]);
    resetSelect($("region-filter"),[["all",t("모든 지역","All regions")],...Object.entries(regions).map(([k,p])=>[k,label(p)])]);
    $("category-filter").disabled=$("region-filter").disabled=state.mode==="pilot";
    $("main-mode").setAttribute("aria-pressed",String(state.mode==="main"));$("pilot-mode").setAttribute("aria-pressed",String(state.mode==="pilot"));
    $("pilot-tabs").hidden=state.mode!=="pilot";
    $("cards").classList.toggle("trials",state.mode==="pilot");
    pressedList($("kinds"),Object.entries(subjects).map(([k,p])=>[k,label(p)]),state.kind,key=>{
      state.kind=key;$("search").value="";refreshFilters();render();
    });
    pressedList($("pilot-scenes"),Object.keys(styles).map(s=>[s,t("장면 ","Scene ")+s]),state.legacyStyle,s=>{
      state.legacyStyle=s;window.FieldScene?.setStyle(s);refreshFilters();
    });
    pressedList($("zoom"),[["fit",t("맞춤","Fit")],...["1","2","4","8"].map(z=>[z,z+"×"])],state.zoom,z=>{
      state.zoom=z;refreshFilters();scaleVisible();
    });
    const btypes={checker:t("투명 격자","Checkerboard"),light:t("밝은 배경","Light"),dark:t("어두운 배경","Dark")};
    pressedList($("backdrops"),Object.entries(btypes),state.back,b=>{state.back=b;refreshFilters();document.querySelectorAll(".viewport, .bench-stage").forEach(el=>{for(const c of Object.keys(btypes))el.classList.remove("backdrop-"+c);el.classList.add("backdrop-"+b);});});
    for(const b of $("backdrops").children){const key=b.dataset.value;b.title=btypes[key];b.setAttribute("aria-label",btypes[key]);b.replaceChildren(node("i","backdrop-"+key));}
    const cat=$("category-filter").value;
    const dest=all.categoryPackages?.[cat];const cp=$("category-pack");
    cp.hidden=!dest||state.mode==="pilot";if(dest){cp.href=typeof dest==="string"?dest:dest.path;cp.textContent=label(categories[cat])+" ZIP ↓";}
    const pk=$("package-list");pk.replaceChildren();
    for(const [k,d] of Object.entries(all.categoryPackages||{})) {
      const path=typeof d==="string"?d:d.path;if(path)pk.append(link((label(categories[k])||k)+" ZIP ↓",path));
    }
    $("packages").hidden=!pk.childElementCount;
  }
  function stats() {
    const entries={produced:["에셋","Assets"],animations:["클립","Clips"],frames:["프레임","Frames"],transitions:["연결 타일","Transitions"],variants:["변형","Variants"],playableRegions:["플레이 지역","Playable areas"]};
    $("stats").replaceChildren();
    for(const [key,txt] of Object.entries(entries)){
      const v=all.stats?.[key];if(v==null)continue;
      const amount=Array.isArray(v)?v.length:Number(v);if(!Number.isFinite(amount))continue;
      const item=node("span");item.append(node("b","",amount.toLocaleString(state.lang)),document.createTextNode(label(txt)));$("stats").append(item);
    }
    $("stats").hidden=!$("stats").childElementCount;
    $("license-status").textContent=t("그림·에셋 데이터 CC0 1.0 · 코드 MIT","Art and asset data CC0 1.0 · Code MIT");
  }
  function clipName(n) {
    const names={harvest:["수확","Harvest"],water:["물 주기","Water"],cast:["낚싯대 던지기","Cast"],idle:["대기","Idle"],walk:["보행","Walk"],ripples:["잔물결","Ripples"],sway:["흔들림","Sway"],blink:["눈 깜박임","Blink"],grow:["성장","Growth"],rain:["비","Rain"],glow:["빛","Glow"],flicker:["깜박임","Flicker"],flutter:["펄럭임","Flutter"],swim:["유영","Swim"],bob:["떠오름","Bob"],sparkle:["반짝임","Sparkle"],move:["이동","Move"],flow:["흐름","Flow"]};
    return label(names[n])||n.replaceAll("-"," ");
  }
  function groupClips(asset) {
    const groups=new Map();
    for(const clip of asset.animations||[]){
      if(!Array.isArray(clip.frames)||clip.frames.length<2)continue;
      const parts=clip.name.match(/^(.*)-(s|se|e|ne|n|nw|w|sw)$/);
      const name=parts?parts[1]:clip.name;const facing=parts?parts[2]:"";
      if(!groups.has(name))groups.set(name,new Map());groups.get(name).set(facing,clip);
    }
    return groups;
  }
  function makePlayer(asset,image) {
    const groups=groupClips(asset);if(!groups.size)return null;
    const bar=node("div","anim-tools");
    const clips=select([...groups.keys()].map(k=>[k,clipName(k)]),groups.keys().next().value,t("동작 선택","Choose motion"));clips.className="clip-list";
    const dir=node("select","clip-direction");dir.setAttribute("aria-label",t("재생 방향","Facing direction"));
    const range=node("input");range.type="range";range.min=0;range.step=1;range.setAttribute("aria-label",t("프레임 선택","Choose frame"));
    const count=node("output","counter");
    const speed=select([.5,1,1.5,2].map(k=>[k,k+"×"]),1,t("재생 속도","Playback speed"));
    const play=button("",()=>running?stop():start());
    let anim,frame=0,timer=0,running=false;
    const ctrl={stop};
    function show(update=true){range.max=anim.frames.length-1;range.value=frame;count.value=(frame+1)+"/"+anim.frames.length;range.setAttribute("aria-valuetext",count.value);if(update)image.src=anim.frames[frame];}
    function choose(refresh=true){
      const options=groups.get(clips.value);const old=dir.value;dir.replaceChildren();
      if(options.has("")&&options.size>1)dir.add(new Option(t("기본 자세","Base pose"),""));
      for(const [face] of options)if(face)dir.add(new Option(label(directions[face]),face));
      dir.hidden=dir.options.length===0;
      if(options.has(old)&&old)dir.value=old;
      else if(options.has("s"))dir.value="s";
      anim=options.get(dir.value)||options.values().next().value;
      frame=0;show(refresh);if(running)schedule();
    }
    function schedule(){clearTimeout(timer);if(!running)return;timer=setTimeout(()=>{
      if(frame===anim.frames.length-1&&anim.loop===false){stop();return;}
      frame=(frame+1)%anim.frames.length;show();schedule();
    },Math.max(16,(Number(anim.durationsMs?.[frame])||140)/Number(speed.value)));}
    function stop(){clearTimeout(timer);running=false;play.textContent=t("재생","Play");play.setAttribute("aria-pressed","false");if(currentPlayer===ctrl)currentPlayer=null;}
    function start(){stopPlayer();currentPlayer=ctrl;running=true;play.textContent=t("정지","Pause");play.setAttribute("aria-pressed","true");show();schedule();}
    clips.addEventListener("change",()=>choose());dir.addEventListener("change",()=>choose());
    range.addEventListener("input",()=>{stop();frame=Number(range.value);show();});range.addEventListener("focus",stop);
    speed.addEventListener("change",schedule);stop();choose(false);
    bar.append(clips,dir,play,range,count,speed);return bar;
  }
  function scaleImage(img){
    const view=img.closest(".viewport");if(!view)return;
    const w=Number(img.dataset.width)||1,h=Number(img.dataset.height)||1;
    const factor=state.zoom==="fit"?Math.max(1,Math.min(4,Math.floor((view.clientWidth-16)/w),Math.floor((view.clientHeight-16)/h))):Number(state.zoom);
    img.style.width=w*factor+"px";img.style.height=h*factor+"px";
  }
  function scaleVisible(){document.querySelectorAll(".viewport img").forEach(scaleImage);}
  const sizeObserver=new ResizeObserver(entries=>entries.forEach(({target})=>target.querySelectorAll("img").forEach(scaleImage)));
  function view(asset,path,txt){
    const v=node("div","viewport backdrop-"+state.back), content=node("div","viewport-content"),img=node("img");
    img.alt=txt;img.src=path;img.loading="lazy";img.dataset.width=asset.width;img.dataset.height=asset.height;
    img.addEventListener("load",()=>{img.hidden=false;content.querySelector(".image-error")?.remove();scaleImage(img);});
    img.addEventListener("error",()=>{img.hidden=true;if(!content.querySelector(".image-error"))content.append(node("span","image-error",t("PNG를 열 수 없습니다.","PNG unavailable.")));});
    content.append(img);v.append(content);sizeObserver.observe(v);return [v,img];
  }
  function card(a){
    const el=node("article","asset-card");el.dataset.id=a.id;
    const title=t(a.nameKo,a.nameEn)||a.id;
    const head=node("div","card-head");
    head.append(node("small","",state.mode==="pilot"?(a.style+" · "+label(styles[a.style])):(label(categories[a.category])||a.category||"")),node("span","dimensions",a.width+" × "+a.height+" px"));el.append(head);
    if($("revision").value==="pair"&&a.draft){el.append(node("div","pane-label",t("개선 전","Before")),view(a,a.draft,title)[0],node("div","pane-label",t("개선 후","After")));}
    const [stage,img]=view(a,a.image,title);el.append(stage);const player=makePlayer(a,img);if(player)el.append(player);
    const variants=(a.variants||[]).filter(v=>typeof v==="string"&&v!==a.image);
    if(variants.length){
      const ln=node("label","variant-control",t("형태","Variant"));
      const opts=[[a.image,t("기본","Base")],...variants.map((v,i)=>{
        const slug=v.split("/").pop().replace(/\.png$/i,"");
        const tag=a.expressions&&Object.entries(a.expressions).find(([,x])=>x===v)?.[0];
        const text=tag==="thoughtful"?t("숙고","Thoughtful"):v.includes("/facing/")&&directions[slug]?label(directions[slug]):slug==="thoughtful"?t("숙고","Thoughtful"):slug.replaceAll("-"," ");
        return [v,text||String(i+1)];
      })];
      const sel=select(opts,a.image,t("에셋 변형","Asset variant"));sel.addEventListener("change",()=>{stopPlayer();img.src=sel.value;});ln.append(sel);el.append(ln);
    }
    const body=node("div","card-bottom"),links=node("div","asset-links");
    links.append(link("PNG ↓",a.image));
    if(a.walkSheet||a.sheet)links.append(link(t("시트","Sheet"),a.walkSheet||a.sheet,false));
    if(a.package)links.append(link("ZIP ↓",a.package));
    if(a.sourcePackage)links.append(link(t("원본 ZIP","Source ZIP"),a.sourcePackage));
    const record=link("JSON",a.image.startsWith("library/")?a.image.replace(/base\.png$/,"asset.json"):"data:application/json;charset=utf-8,"+encodeURIComponent(JSON.stringify(a,null,2)));record.download=a.id+".json";links.append(record);
    body.append(node("h3","",title),links);el.append(body);return el;
  }
  let pageIndex=0,lastFilter="",pageCount=1;
  function render(){
    stopPlayer();sizeObserver.disconnect();
    const q=$("search").value.trim().toLocaleLowerCase(),cat=$("category-filter").value,region=$("region-filter").value,motion=$("motion-filter").value;
    const source=state.mode==="main"?all.assets:pilot.assets;
    const rows=source.filter(a=>{
      if(state.mode==="pilot"&&a.kind!==state.kind)return false;
      if(state.mode==="main"&&((cat!=="all"&&cat!==a.category)||(region!=="all"&&!(a.regions||[]).includes(region))))return false;
      const anim=groupClips(a).size>0;if(motion!=="all"&&(motion==="animated")!==anim)return false;
      return !q||[a.id,a.nameKo,a.nameEn,a.category,label(categories[a.category]),...(a.tags||[]),...(a.regions||[]).flatMap(r=>regions[r]||[])].join(" ").toLocaleLowerCase().includes(q);
    });
    const filterKey=JSON.stringify([state.mode,state.kind,q,cat,region,motion,$("revision").value]);
    if(filterKey!==lastFilter){lastFilter=filterKey;pageIndex=0;}
    const pageSize=36;pageCount=Math.max(1,Math.ceil(rows.length/pageSize));
    pageIndex=Math.min(pageIndex,pageCount-1);
    $("cards").replaceChildren(...rows.slice(pageIndex*pageSize,(pageIndex+1)*pageSize).map(card));
    $("collection-pages").hidden=pageCount<2;
    $("page-ordinal").value=(pageIndex+1)+" / "+pageCount;
    $("previous-page").disabled=pageIndex===0;$("next-page").disabled=pageIndex===pageCount-1;
    $("results").value=rows.length+t("종"," assets");$("no-results").hidden=rows.length>0;
    $("no-results").textContent=t("조건에 맞는 에셋이 없습니다.","No assets match these filters.");
    scaleVisible();
  }
  function regionLabel(){
    $("region-label").textContent=state.legacyStyle?t("스타일 ","Style ")+state.legacyStyle+" · "+label(styles[state.legacyStyle]):label(regions[state.zone]||regions.farm);
    $("world-location").value=state.zone;
  }
  function showCaptures(){
    const grid=document.querySelector("#captures .captures");if(!grid)return;
    grid.replaceChildren(...Object.keys(window.FIELD_REGIONS.maps).map(k=>{
      const a=node("a"),img=node("img");a.href="gallery-media/"+k+".png";img.src=a.href;
      img.loading="lazy";img.alt=label(regions[k])+" · Godot";a.append(img,node("span","",label(regions[k])+" ↗"));return a;
    }));
  }
  function translate(){
    document.documentElement.lang=state.lang;document.title=t("PixelFoundry · 살구빛 마을 에셋 도감","PixelFoundry · Apricot Village asset library");
    for(const [n,p] of originals){if(n.hasAttribute("data-en"))n.textContent=t(p[0],n.dataset.en);if(n.hasAttribute("data-en-aria"))n.setAttribute("aria-label",t(p[1],n.dataset.enAria));if(n.hasAttribute("data-en-placeholder"))n.placeholder=t(p[2],n.dataset.enPlaceholder);if(n.hasAttribute("data-en-alt"))n.alt=t(p[3],n.dataset.enAlt);}
    $("language").textContent=t("EN","한국어");$("language").setAttribute("aria-label",t("Switch to English","한국어로 전환"));
    refreshFilters();stats();render();regionLabel();showCaptures();window.FieldScene?.labels?.();
    document.dispatchEvent(new CustomEvent("fieldlanguage",{detail:{language:state.lang}}));
  }
  function setMode(key){
    state.mode=key;$("search").value="";$("motion-filter").value="all";$("revision").value="final";
    if(key==="main"&&state.legacyStyle){state.legacyStyle=null;document.querySelector('[data-zone="'+state.zone+'"]')?.click();}
    refreshFilters();render();
  }
  $("main-mode").addEventListener("click",()=>setMode("main"));$("pilot-mode").addEventListener("click",()=>setMode("pilot"));
  for(const id of ["category-filter","region-filter","motion-filter","revision"])$(id).addEventListener("change",()=>{refreshFilters();render();});
  $("search").addEventListener("input",render);$("language").addEventListener("click",()=>{state.lang=t("en","ko");translate();});
  for(const [id,step] of [["previous-page",-1],["next-page",1]])$(id).addEventListener("click",()=>{
    pageIndex=Math.max(0,Math.min(pageCount-1,pageIndex+step));render();$("library").scrollIntoView({block:"start"});
  });
  $("world").addEventListener("regionready",e=>{state.zone=e.detail.id;regionLabel();});
  $("world-location").addEventListener("change",e=>{state.legacyStyle=null;window.FieldScene?.travel(e.target.value);});
  document.querySelectorAll("[data-zone]").forEach(b=>b.addEventListener("click",()=>{state.legacyStyle=null;state.zone=b.dataset.zone;regionLabel();}));
  for(const b of document.querySelectorAll(".touch-pad button")){
    const send=type=>$("world").dispatchEvent(new KeyboardEvent(type,{key:b.dataset.key,bubbles:true,cancelable:true}));
    b.addEventListener("pointerdown",e=>{e.preventDefault();$("world").focus({preventScroll:true});b.setPointerCapture(e.pointerId);send("keydown");});
    b.addEventListener("lostpointercapture",()=>send("keyup"));b.addEventListener("blur",()=>send("keyup"));
    b.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();send("keydown");}});
    b.addEventListener("keyup",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();send("keyup");}});
  }
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stopPlayer();});
  translate();
})();

