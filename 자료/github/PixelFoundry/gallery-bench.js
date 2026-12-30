(() => {
  "use strict";
  const $=id=>document.getElementById(id);
  const t=(ko,en)=>document.documentElement.lang==="en"?en:ko;
  const el=(tag,text,cls="")=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;};
  const defs={
    human:{name:["인물 레이어","Character layers"],path:"source/editable/A/human/locomotion/",layers:[["far-arm","뒤팔","Far arm"],["far-leg","뒤 다리","Far leg"],["near-leg","앞 다리","Near leg"],["coat","옷과 장비","Coat and gear"],["near-arm","앞팔","Near arm"],["head","머리","Head"]],tint:"coat"},
    house:{name:["건물 부품","House components"],path:"source/editable/A/house/",layers:[["walls","벽체","Walls"],["roof","지붕","Roof"],["lit-details","창과 조명","Windows and lights"]],tint:"roof"},
    terrain:{name:["지형 연결","Terrain joins"]}
  };
  const ds=[["s","남","South"],["se","남동","Southeast"],["e","동","East"],["ne","북동","Northeast"],["n","북","North"],["nw","북서","Northwest"],["w","서","West"],["sw","남서","Southwest"]];
  const cache=new Map();let current="human", ticket=0, resize=null, paintTicket=0;
  const enabled={human:new Set(defs.human.layers.map(a=>a[0])),house:new Set(defs.house.layers.map(a=>a[0]))};
  const pose={row:0,col:2,colors:{human:"",house:""},material:"road",points:[0,0,0,0,0,1,1,0,0,1,0,0,0,1,0,0]};
  function image(path){
    if(!cache.has(path)){const im=new Image();const waiting=new Promise((yes,no)=>{im.onload=()=>yes(im);im.onerror=()=>no(new Error(path));});cache.set(path,waiting);im.src=path;}
    return cache.get(path);
  }
  function opt(pairs,val){const sel=el("select");for(const [key,text] of pairs)sel.add(new Option(text,String(key)));sel.value=String(val);return sel;}
  function field(text,input){const l=el("label",text);l.append(input);return l;}
  function render(){
    const seq=++ticket;if(resize)resize.disconnect();const parent=$("bench-body");parent.replaceChildren();
    $("bench-tabs").replaceChildren(...Object.entries(defs).map(([key,d])=>{const b=el("button",t(...d.name));b.type="button";b.setAttribute("aria-pressed",String(key===current));b.addEventListener("click",()=>{current=key;render();});return b;}));
    const stage=el("div",null,"bench-stage backdrop-"+($("backdrops").querySelector('[aria-pressed="true"]')?.dataset.value||"checker"));
    const canvas=el("canvas");const w=current==="human"?64:current==="house"?176:96,h=current==="human"?64:current==="house"?160:96;
    canvas.width=w;canvas.height=h;canvas.setAttribute("role","img");canvas.setAttribute("aria-label",t(...defs[current].name));
    const context=canvas.getContext("2d");context.imageSmoothingEnabled=false;stage.append(canvas);
    const tools=el("div",null,"bench-tools"),actions=el("div",null,"bench-actions");
    parent.append(stage,tools);
    resize=new ResizeObserver(()=>{
      const factor=Math.min(current==="human"?4:3,Math.max(1,Math.floor((stage.clientWidth-24)/w)),Math.max(1,Math.floor(285/h)));
      canvas.style.width=w*factor+"px";canvas.style.height=h*factor+"px";
    });resize.observe(stage);
    const kind=current;
    const warn=()=>{if(seq!==ticket)return;if(!tools.querySelector(".image-error"))tools.append(el("p",t("일부 레이어를 열 수 없습니다.","Some source layers could not be opened."),"image-error"));};
    if(kind==="terrain"){
      tools.append(el("h3",t("모서리를 공유하는 아홉 타일","Nine tiles with shared corners")),el("p",t("아래 점을 누르면 이웃한 타일이 함께 바뀝니다. 같은 모서리 상태를 공유하는 32 × 32 PNG를 배치합니다.","Toggle a vertex to update every adjoining tile. Each cell uses an actual 32 × 32 PNG selected by its four shared corners.")));
      const mat=opt([["road",t("다져진 길","Worn path")],["tilled-soil",t("경작지","Tilled soil")],["pond-water",t("연못","Pond")]],pose.material);
      actions.append(field(t("지면","Material"),mat));tools.append(actions);
      const points=el("div",null,"mask-points");points.style.marginTop="10px";tools.append(points);
      const update=async()=>{
        const serial=++paintTicket;const cell=[];
        for(let y=0;y<3;y++)for(let x=0;x<3;x++){
          const v=y*4+x,m=pose.points[v]+2*pose.points[v+1]+4*pose.points[v+4]+8*pose.points[v+5];
          const p=pose.material==="road"?(m?"assets/A/terrain/worn/"+m+".png":null):"library/"+pose.material+"/transitions/"+m+".png";
          cell.push({x,y,p});
        }
        const grass=await image("assets/A/terrain/base.png");await Promise.all(cell.filter(c=>c.p).map(c=>image(c.p)));
        if(serial!==paintTicket||seq!==ticket)return;context.clearRect(0,0,w,h);
        for(const c of cell){context.drawImage(grass,c.x*32,c.y*32);if(c.p)context.drawImage(await image(c.p),c.x*32,c.y*32);}
      };
      for(let i=0;i<16;i++){
        const b=el("button",pose.points[i]?"●":"○");b.type="button";b.setAttribute("aria-pressed",String(Boolean(pose.points[i])));b.setAttribute("aria-label",t("꼭짓점 ","Vertex ")+(i%4+1)+", "+(Math.floor(i/4)+1));
        b.addEventListener("click",()=>{pose.points[i]=+!pose.points[i];b.textContent=pose.points[i]?"●":"○";b.setAttribute("aria-pressed",String(Boolean(pose.points[i])));update().catch(warn);});points.append(b);
      }
      mat.addEventListener("change",()=>{pose.material=mat.value;update().catch(warn);});update().catch(warn);return;
    }
    const def=defs[kind],isHuman=kind==="human";
    tools.append(el("h3",isHuman?t("야외 식물학자의 보행 셀","Field botanist walking cels"):t("약초집의 지붕과 벽체","Herb cottage construction")));
    tools.append(el("p",isHuman?t("방향과 프레임을 고른 뒤 팔, 다리, 옷과 머리의 가시성을 바꿔 보세요.","Choose a direction and a frame, then inspect the limbs, garment and head separately."):t("지붕, 벽, 채광 장식을 켜고 끄면 각 재질의 경계와 조립 상태를 확인할 수 있습니다.","Toggle the roof, walls and lit details to inspect how their edges meet.")));
    const checks=el("div",null,"checks");tools.append(checks,actions);
    const swatches=opt([["",t("원본","Original")],["#b8733f",t("구리색","Copper")],["#398378",t("청록색","Teal")],["#77628c",t("자주색","Plum")]],pose.colors[kind]);
    const update=async()=>{
      const serial=++paintTicket;
      const used=def.layers.filter(v=>enabled[kind].has(v[0]));
      const parts=await Promise.all(used.map(async ([id])=>[id,await image(def.path+id+".png")]));
      if(serial!==paintTicket||seq!==ticket)return;
      context.clearRect(0,0,w,h);
      const tmp=el("canvas");tmp.width=w;tmp.height=h;const ink=tmp.getContext("2d");ink.imageSmoothingEnabled=false;
      for(const [name,png] of parts){
        ink.clearRect(0,0,w,h);
        if(isHuman)ink.drawImage(png,pose.col*64,pose.row*64,64,64,0,0,64,64);
        else ink.drawImage(png,0,0);
        if(name===def.tint&&pose.colors[kind]){ink.globalCompositeOperation="source-atop";ink.globalAlpha=.44;ink.fillStyle=pose.colors[kind];ink.fillRect(0,0,w,h);ink.globalAlpha=1;ink.globalCompositeOperation="source-over";}
        context.drawImage(tmp,0,0);
      }
    };
    for(const [id,ko,en] of def.layers){const check=el("input");check.type="checkbox";check.checked=enabled[kind].has(id);check.addEventListener("change",()=>{if(check.checked)enabled[kind].add(id);else enabled[kind].delete(id);update().catch(warn);});const l=el("label");l.append(check,document.createTextNode(t(ko,en)));checks.append(l);}
    if(isHuman){const d=opt(ds.map(([key,ko,en],i)=>[i,t(ko,en)]),pose.row);d.addEventListener("change",()=>{pose.row=Number(d.value);update().catch(warn);});actions.append(field(t("방향","Facing"),d));const frame=el("input");frame.type="range";frame.min=0;frame.max=7;frame.value=pose.col;const c=el("output",String(pose.col+1)+"/8");frame.addEventListener("input",()=>{pose.col=Number(frame.value);c.value=(pose.col+1)+"/8";update().catch(warn);});actions.append(field(t("프레임","Frame"),frame),c);}
    swatches.addEventListener("change",()=>{pose.colors[kind]=swatches.value;update().catch(warn);});actions.append(field(isHuman?t("옷 색상","Coat tint"):t("지붕 색상","Roof tint"),swatches));
    const links=el("div",null,"bench-dl");
    const dl=el("a",t("편집 원본 받기 ↓","Download editable source ↓"));dl.href="downloads/editable.zip";dl.download="";links.append(dl);tools.append(links);
    update().catch(warn);
  }
  for(const container of document.querySelectorAll("[data-tile]")){
    for(let i=0;i<9;i++){const im=el("img");im.loading="lazy";im.alt="";im.src=container.dataset.tile;container.append(im);}
  }
  document.addEventListener("fieldlanguage",render);
  render();
})();
