/* 리비도 외형: 도트 꾸미기(파츠별 직접 수정) 또는 PNG 그림.
   값 {v:2, mode:"pixel"|"png", pixel:{고른 파츠·색·고친 칸}, png:"data:image/..."}
   기본 몸 틀: Eris Esra, Character Templates Pack (16x32). 예전 값({skin,hairStyle,...})은 자동으로 바꿔 읽는다. */
window.LibidoAvatar=(function(){
"use strict";
var T=[
"237.6a25.ab4cba23.ab6cba21.ab8cba20.a10ca20.a10ca20.acca4cacca19.abcca4caccba18.abcca4daccba19.aaee4ceeaa22.a6ca25.a4ba25.ab4cba23.a8ca21.a10ca20.a10ca19.accb6cbcca18.accb6cbcca17.a3cb6cb3ca16.accaa6baacca17.aa.abbaabba.aa21.abbaabba24.abbaabba24.abbaabba23.accbaabcca11.",
"269.6a25.ab4cba23.ab6cba21.ab8cba20.a10ca20.a10ca20.acca4cacca19.abcca4caccba18.abcca4daccba19.aaee4ceeaa22.a6ca25.a4ba25.ab4cba23.a8ca21.a10ca20.a10ca19.accb6cbcca18.accb6cbcca17.a3cb6cb3ca16.ac3a6b3aca17.aa.abbaabba.aa21.abbaabba24.abbaabba23.accbaabcca11.",
"301.6a25.ab4cba23.ab6cba21.ab8cba20.a10ca20.a10ca20.acca4cacca19.abcca4caccba18.abcca4daccba19.aaee4ceeaa22.a6ca24.aa4baa23.a8ca21.a10ca20.a10ca19.accb6cbcca18.accb6cbcca17.a3cb6cb3ca16.accaa6baacca17.aa.abbaabba.aa21.abbaabba24.abbaabba23.accbaabcca11.",
"237.6a25.ab4cba23.ab6cba21.ab8cba20.a10ca20.a10ca20.acca4cacca19.abcca4caccba18.abcca4daccba19.aaee4ceeaa22.a6ca25.a4ba25.ab4cba23.a8ca21.a10ca20.a10ca19.accb6cbcca18.accb6cbcca17.a3cb6cb3ca16.accaa6baacca17.aa.abbaabba.aa21.abbaabba24.abbaabba24.abbaabba23.accbaabcca11."];
/* ---------- 색 ---------- */
function hx(c){c=c.replace("#","");return [parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]}
function mix(a,b,t){var x=hx(a),y=hx(b);return "#"+[0,1,2].map(function(i){return Math.round(x[i]+(y[i]-x[i])*t).toString(16).padStart(2,"0")}).join("")}
function tones(c){return {h:c,b:c,s:mix(c,"#1b1022",.36),l:mix(c,"#ffffff",.26),o:mix(c,"#0d0810",.6)}}
var LINE="#2f2522";
/* ---------- 고를 거리 ---------- */
var SKIN=["#faf3e8","#f6dcc6","#eec3a3","#d9a184","#b97c5f","#8c5a45","#5e3b30","#d4d0e2"];
var EYEC=["#2f2522","#4a6a9a","#7a3448","#b02a3a","#8a6a30","#3f6a46","#7a5aa8","#8c8aa0"];
var HAIRC=["#1f1823","#3a2436","#6e2f45","#9a3a3a","#b88b55","#e0c690","#e8e2da","#5d7480","#3b4f6b","#4a5a3c","#c87a9a"];
var CLOTH=["#1d1724","#2c2236","#4b1727","#7a2234","#263d39","#2e3550","#3f2a52","#786344","#5a4636","#8a8478","#d7cbb7","#efe6d8"];
var SHOEC=["#17131c","#3a2a22","#5a2a2a","#2e3550","#786344","#d7cbb7"];

/* 표정: 머리 기준 좌표(u: 1~10 열, v: 행). '.' 그대로, c/d 피부, a 눈(눈 색), b 눈썹(머리색), w 흰색, r 빨강, e/E 볼, m 입, t 눈물. 마이룸 대화(ㅋㅋ·ㅠㅠ 등)에서도 이 표정을 쓴다 */
var FACES=[
 ["무표정",{b:{6:"..a....a..",7:"..a....a..",8:"..adddda.."}}],
 ["흐뭇",{b:{6:"..a....a..",7:"..a....a..",8:"..adddda..",9:".ee.mm.ee."}}],
 ["행복",{b:{6:"..c....c..",7:"..a....a..",8:".a.adda.a."}}],
 ["신남",{b:{6:"..c....c..",7:"..a....a..",8:".a.adda.a.",9:".ee.mm.ee."}}],
 ["슬픔",{b:{6:"..a....a..",7:"..a....a..",8:"..adddda..",9:".et....te."}}],
 ["절망",{b:{6:"..c....c..",7:".aaa..aaa.",8:"..tddddt..",9:".et....te."}}],
 ["화남",{b:{6:"..aa..aa..",7:"..a....a..",8:"..adddda.."}}],
 ["짜증",{b:{6:".aaa..aaa.",7:"..a....a..",8:"..adddda.."}}],
 ["놀람",{b:{5:"..a....a..",6:"..a....a..",7:"..a....a..",8:"..adddda..",9:".ee.mm.ee."}}],
 ["두려움",{b:{6:"..w....w..",7:"..a....a..",8:"..adddda.."}}],
 ["졸림",{b:{6:"..c....c..",7:"..c....c..",8:".aaaddaaa."}}],
 ["윙크",{b:{6:"..a....c..",7:"..a....a..",8:"..adddaca."}}],
 ["반함",{b:{6:".r.r..r.r.",7:".rrr..rrr.",8:"..rddddr..",9:".EE....EE."}}],
 ["혼란",{b:{6:"..a....c..",7:"..a....a..",8:"..addddc.."}}],
 ["의기양양",{b:{6:".aaa..aaa.",7:"..a....a..",8:"..cddddc.."}}],
 ["수줍음",{b:{6:"..ca...ca.",7:"..ca...ca.",8:"..cadddca.",9:".EE....EE."}}]
];
var FC={w:"#ffffff",r:"#c83a52",e:"#d19da7",E:"#e0707f",m:"#5a2a32",t:"#8fc8ef"};

/* 머리카락: (r, M) — r(u,v,w,h,톤), M.C=턱 줄 */
function cap(r){r(3,-1,6,1);r(1,0,10,1);r(0,1,12,2);r(0,3,2,2);r(10,3,2,2,"s");r(3,-1,3,1,"l");r(2,0,3,1,"l");r(9,0,2,3,"s")}
var HAIR=[
 ["단정한 숏컷",null,function(r){cap(r);r(1,3,3,1);r(6,3,4,1);r(-1,4,1,2);r(12,4,1,2,"s")}],
 ["단발",null,function(r,M){cap(r);r(-1,2,2,M.C);r(11,2,2,M.C,"s");r(1,3,10,1);r(2,4,2,1);r(6,4,2,1)}],
 ["긴 생머리",function(r,M){r(-1,3,14,M.C+7,"s")},function(r,M){cap(r);r(-1,2,2,M.C+5);r(11,2,2,M.C+5,"s");r(2,3,8,1);r(-1,4,1,6,"l")}],
 ["포니테일",function(r){r(11,0,3,3,"s");r(12,3,3,6,"s");r(13,9,2,3,"s")},function(r){cap(r);r(1,3,4,1);r(8,3,2,1);r(11,1,1,2,"#a34d68")}],
 ["트윈테일",null,function(r,M){cap(r);r(1,3,10,1);r(-4,2,3,3);r(-4,5,3,M.C);r(-4,5,1,M.C,"l");r(13,2,3,3,"s");r(13,5,3,M.C,"s");r(-2,2,2,2,"#a34d68");r(12,2,2,2,"#a34d68")}],
 ["넘긴 앞머리",null,function(r){cap(r);r(1,3,6,1);r(1,4,4,1);r(1,5,2,1);r(-1,2,2,6);r(11,2,2,3,"s")}],
 ["올림머리",null,function(r){cap(r);r(3,-4,6,3);r(4,-5,4,1);r(3,-4,2,1,"l");r(7,-4,2,3,"s");r(1,3,2,1);r(9,3,2,1)}],
 ["부스스한 머리",null,function(r){cap(r);r(0,-1,2,1);r(4,-2,1,1);r(6,-2,2,1);r(10,-1,2,1,"s");r(-1,1,1,3);r(12,1,1,3,"s");r(1,3,2,2);r(4,3,2,1);r(7,3,2,2);r(10,3,1,2,"s");r(-1,4,2,3);r(11,4,2,3,"s")}],
 ["민머리",null,null]
];
var HATS=[
 ["없음",null],
 ["실크햇",function(r){r(-2,-1,16,1,"s");r(1,-7,10,6);r(1,-2,10,1,"#7a1f30");r(1,-7,2,5,"l");r(9,-7,2,5,"s")}],
 ["베레모",function(r){r(-1,-2,13,3);r(1,-3,9,1);r(11,0,2,1,"s");r(5,-4,2,1);r(0,-2,4,1,"l");r(-1,0,13,1,"s")}],
 ["후드",function(r,M){r(0,-3,12,1);r(-2,-2,16,4);r(-2,2,3,M.C+2);r(11,2,3,M.C+2,"s");r(0,-2,5,1,"l");r(-2,M.C+3,16,2,"s")}],
 ["베일",function(r,M){r(-1,-1,14,2,"l");for(var v=1;v<M.C+5;v++){r(-2+(v&1),v,1,1);r(13-(v&1),v,1,1)}for(var u=0;u<12;u+=2)r(u+((u>>1)&1),1,1,1,"s")}],
 ["뿔",function(r){r(1,-2,2,2);r(0,-4,2,2);r(0,-5,1,1,"l");r(9,-2,2,2,"s");r(10,-4,2,2,"s");r(11,-5,1,1,"s")}]
];
var ACC=[
 ["없음",null],
 ["십자가 목걸이",null],
 ["리본",function(r){r(9,-1,3,2,"#a34d68");r(12,-1,1,2,"#7d3149");r(8,0,1,1,"#7d3149")}],
 ["장미",function(r){r(-1,1,3,3,"#9a1f35");r(0,2,1,1,"#d4485e");r(-1,4,2,1,"#3f6a3f")}],
 ["안경",function(r,M){var g="#d8c49a",y=M.ey-1,h=M.eh+2;r(1,y,4,1,g);r(7,y,4,1,g);r(1,y+h-1,4,1,g);r(7,y+h-1,4,1,g);r(1,y,1,h,g);r(4,y,1,h,g);r(7,y,1,h,g);r(10,y,1,h,g);r(5,y+1,2,1,g)}],
 ["안대",function(r,M){r(0,M.ey-1,12,1,"#1c1220");r(2,M.ey,3,M.eh,"#1c1220")}],
 ["초커",null]
];
/* 상의: 칠할 곳 (x, yy=숨쉬기 보정한 줄) → "top" | "top2"(상아색 셔츠) | null */
function sleeveLong(x,yy){if(yy>=19&&yy<=25)return "top";return null}
var TOPS=[
 ["반팔 셔츠",function(x,yy){return yy>=19&&yy<=23?"top":null},function(r,dy){r(14,19+dy,4,1,"l")}],
 ["긴팔 셔츠",sleeveLong,function(r,dy){r(14,19+dy,4,1,"l")}],
 ["긴 코트",sleeveLong,function(r,dy){r(11,26+dy,10,4-dy);r(15,27+dy,2,3-dy,"s");r(13,19+dy,2,3,"l");r(17,19+dy,2,3,"l");r(14,23+dy,1,1,"#d8b46a");r(17,23+dy,1,1,"#d8b46a")}],
 ["성직자 로브",sleeveLong,function(r,dy){r(10,26+dy,12,6-dy);r(15,19+dy,2,13-dy,"l");r(13,19+dy,6,1,"#e8dcc4");r(10,31,12,1,"s")}],
 ["셔츠와 조끼",function(x,yy){if(yy>=20&&yy<=25&&x>=13&&x<=18)return "top";return sleeveLong(x,yy)?"top2":null},function(r,dy){r(15,19+dy,2,2,"o");r(14,22+dy,1,1,"#d8b46a");r(14,24+dy,1,1,"#d8b46a")}],
 ["망토",function(x,yy){return sleeveLong(x,yy)?"top2":null},function(r,dy){r(11,19+dy,10,1,"l");r(15,20+dy,2,1,"#d8b46a")}],
 ["민소매 상의",function(x,yy){return yy>=19&&yy<=25&&x>=12&&x<=19?"top":null},null]
];
var CAPE=function(r,dy){r(8,19+dy,16,11);r(22,20+dy,2,10,"s");r(8,29+dy,16,1,"s")};
var BOTTOMS=[
 ["바지",function(x,y,yy,up){return (up&&yy===26&&x>=12&&x<=19)||(!up&&y>=27&&y<=30&&x>=12&&x<=19)},null],
 ["반바지",function(x,y,yy,up){return (up&&yy===26&&x>=12&&x<=19)||(!up&&y>=27&&y<=28&&x>=12&&x<=19)},null],
 ["긴 치마",function(x,y,yy,up){return up&&yy===26&&x>=12&&x<=19},function(r,dy){r(11,26+dy,10,1);r(10,27+dy,12,2);r(9,29+dy,14,2-dy>0?2-dy:1);r(18,27+dy,3,3,"s")}],
 ["짧은 치마",function(x,y,yy,up){return up&&yy===26&&x>=12&&x<=19},function(r,dy){r(11,26+dy,10,1);r(10,27+dy,12,2);r(18,27+dy,3,2,"s")}]
];
var SHOES=[
 ["구두",function(x,y){return y===31}],
 ["부츠",function(x,y){return y>=29&&x>=12&&x<=19||y===31}],
 ["맨발",function(){return false}]
];
TOPS.push(["없음 (직접 그리기)",function(){return null},null]);
BOTTOMS.push(["없음 (직접 그리기)",function(){return false},null]);
SHOES.push(["없음 (직접 그리기)",function(){return false}]);
/* 고딕 옷장 — DBB's Victorian Gothic Closet 1 (Fashion Sense 도트, 원작자 donutbunnybunny)의 앞모습을 그대로 옮겨 입힌다.
   (2026-11-28) 원작자가 출처를 밝히는 조건으로 사용을 허락해서 그림을 다시 넣었다 — 출처 표기: "DBB's Victorian Gothic Closet 1" by donutbunnybunny
   (목록에서 숨기는 .hide 장치는 남겨 둠: 나중에 못 쓰게 되는 옷이 생기면 같은 번호에 e.hide=1 만 붙이면 된다)
   '(색 바꾸기)'가 붙은 것은 회색 부분이 고른 색(상의 색·모자 색)으로 물든다. 번호는 맨 뒤에 붙여서 예전에 저장한 외형은 그대로다.
   서버(_naru/mutations/game.js PIX_MAX)의 top·hat 최대 번호도 같이 늘려야 저장된다. */
var CLOSET={"tops":[{"n":"고딕 정장 드레스","w":16,"h":18,"x":8,"y":18,"t":0,"p":["140407ff","251c29ff","777d8fff","2c222eff","312e39ff","8795a4ff","fefefeff","8f1031ff","cf2240ff","64697bff","f63851ff","b6d3d9ff"],"d":".......00............................................00..00.........01231210........04113140........03156130.......7863113669.....9a7416614669....776161161679...9a76636516aa89..96a6b665668a79..746b616b164569.7a51b6a8b6a645b91714668ab446b451914b6b45b4668749.949b115454b7a9....9944999449..."},{"n":"고딕 정장 드레스 (색 바꾸기)","w":16,"h":18,"x":8,"y":18,"t":1,"p":["140407ff","251c29ff","777d8fff","2c222eff","312e39ff","8795a4ff","fefefeff","969696ff","c8c8c8ff","64697bff","fdfdfdff","b6d3d9ff"],"d":".......00............................................00..00.........01231210........04113140........03156130.......7863113669.....9a7416614669....776161161679...9a76636516aa89..96a6b665668a79..746b616b164569.7a51b6a8b6a645b91714668ab446b451914b6b45b4668749.949b115454b7a9....9944999449..."},{"n":"리틀 레이디 드레스","w":14,"h":17,"x":9,"y":18,"t":0,"p":["140407ff","312e39ff","231a26ff","2c222eff","230920ff","1a0d20ff","660f38ff","cf2240ff","f63851ff"],"d":"......00.........00100100......12011023......03222230......03111130......00444400.....0351333530...031251142230..054525425550.022142322422300225231332512006431311313470023084444653400324234212423000123211211200..0000000000.....0.0..0.0..."},{"n":"리틀 레이디 드레스 (색 바꾸기)","w":14,"h":16,"x":9,"y":18,"t":1,"p":["140407ff","312e39ff","231a26ff","2c222eff","230920ff","1a0d20ff","646464ff","969696ff","fefefeff"],"d":"......00.........00100100......12011023......03222230......03111130......00444400.....0351333530...031251142230..054525425550.022142322422300225231332512006431311313470023084444653400324234212423000123211211200..0000000000.."},{"n":"오프숄더 드레스","w":10,"h":17,"x":11,"y":18,"t":0,"p":["140407ff","f63851ff","251c29cc","2c222eff","251c29ff","312e39ff","200e1aff"],"d":"....01................202202...20300302..04555530..04535430..00443400..03355340..03555530..03555530..03553550..04553450..04634630..06566460..04354630.0505005050.0.0..0.0."},{"n":"오프숄더 드레스 (색 바꾸기)","w":10,"h":17,"x":11,"y":18,"t":1,"p":["140407ff","fefefeff","251c29cc","2c222eff","251c29ff","312e39ff","200e1aff"],"d":"....01................202202...20300302..04555530..04535430..00443400..03355340..03555530..03555530..03553550..04553450..04634630..06566460..04354630.0505005050.0.0..0.0."},{"n":"빅토리안 잠옷","w":12,"h":17,"x":10,"y":18,"t":0,"p":["140407ff","230920ff","251c29ff","312e39ff","2c222eff"],"d":".....00.......00122100...0022112200..0033333300.020111111020040234323040030234323030.0023432300...04343230....04333430...0343334330..0243434220.032222222330032232322230013131331310.0032033300....00.000..."},{"n":"빅토리안 잠옷 (색 바꾸기)","w":12,"h":17,"x":10,"y":18,"t":1,"p":["505050ff","646464ff","969696ff","fefefeff","c8c8c8ff"],"d":".....00.......00122100...0022112200..0033333300.020111111020040234323040030234323030.0023432300...04343230....04333430...0343334330..0243434220.032222222330032232322230013131331310.0032033300....00.000..."},{"n":"고딕 여름 드레스","w":12,"h":13,"x":10,"y":18,"t":0,"p":["200e1aff","140407ff","251c29ff","312e39ff","2c222eff","190c1dff","1b0d1fff","1a0d20e5","231a26ff","241b27ff","2f2934ff","231420ff","261e2bff","21101cff","231927f9","261d2af9","2c222ee5","261d2aff","2b202cff","312e39e5","251c29e5","22121ef9","251c29f9","231420f9","1f0e1bf9","21111df9","2e2732f9"],"d":".....00.......11....11.....1....1......111111.....12333321....12433421....55666665...789a3bc9d7..efgh33ijk7.7lmgj99jlkn7ojmkpfgkkpgo77kpmgqpkp77..7ee7o777.."}],"hats":[{"n":"로리타 보닛","w":16,"h":16,"x":8,"y":-8,"t":0,"p":["140407ff","312e39ff","251c29ff","b6d3d9ff","8795a4ff","fefefeff","8f1031ff","adadadff","8d8d8dff","cf2240ff","32323292","660f38ff","999999ff","f63851ff","32323265","959595ff","49102bff"],"d":"......0000..........00111100.......0122222210.....022234332220....025443544320....054535435450...62457878785426.96237aaaaaa73269b92ca......ac2db9b6e........e6b96f9..........9f6..d..........6.....6........9.......6......6.........g69d6g...........geeg......"},{"n":"로리타 보닛 (색 바꾸기)","w":16,"h":16,"x":8,"y":-8,"t":1,"p":["616161ff","c5c5c5ff","9e9e9eff","757575ff","c8c8c8ff","969696ff","fefefeff","808080ff","444444ff","adadadff","8d8d8dff","c6c6c6ff","32323292","626262ff","fcfcfcff","999999ff","949494ff","959595ff","32323265","818181ff","c7c7c7ff","fdfdfdff","636363ff"],"d":"......0000..........00111100.......0123333210.....023345443320....036554655430....065646546560...78569a9a9a6587.b7849cccccc9487bde8fc......cf8edgdhi........ijdg7hk..........kh7..l..........j.....h........k.......h......j.........mjkljm...........miim......"},{"n":"로리타 머리띠","w":14,"h":8,"x":9,"y":-1,"t":0,"p":["190d1bcc","251c29cc","312e39cc","140716ff","190d1bff","251c29ff","3232324c","f63851ff"],"d":"....012201.......03333332....403102210305.45326666660344.706......617.54..........5545..........45.4..........4."},{"n":"로리타 머리띠 (색 바꾸기)","w":14,"h":8,"x":9,"y":-1,"t":1,"p":["969696ff","dcdcdcff","fefefeff","c8c8c8ff","c7c7c7ff","959595ff","dbdbdbff","fdfdfdff","3232324c","fcfcfcff"],"d":"....012320.......04565460....706232323407.74428888882467.918......819.74..........4754..........45.5..........5."},{"n":"고딕 챙모자","w":19,"h":10,"x":6,"y":-2,"t":0,"p":["312e39cc","140407ff","200e1aff","2e2833ff","251c29ff","2c222eff","312e39ff","464355ff","660f38ff","f63851ff","9b1948ff","cf2240ff","8f1031ff"],"d":".0111...............12321..2222.......01222314445522.....012222214226662.....12442.01472689.....0144...0117abc......01......018ab22..............2277722.............022222...............00.0"},{"n":"고딕 챙모자 (색 바꾸기)","w":19,"h":10,"x":6,"y":-2,"t":1,"p":["312e39cc","140407ff","200e1aff","2e2833ff","251c29ff","2c222eff","312e39ff","464355ff","969696ff","fefefeff","c8c8c8ff","646464ff"],"d":".0111...............12321..2222.......01222314445522.....012222214226662.....12442.01472689.....0144...01178a8......01......01b8a22..............2277722.............022222...............00.0"},{"n":"고딕 파티 모자","w":15,"h":9,"x":7,"y":0,"t":0,"p":["140407cc","140407ff","2c222ecc","312e39cc","231a26cc","231a26ff","2c222eff","312e39ff","230920ff","cf2240ff","1a0d20ff","230920cc","f63851ff","8f1031ff","660f38ff"],"d":"..0000...1111...0234201115551.0334211567866610499199677a777a0bcd9dc1886778..0c9ec9766775a..15e5e6766518...155671888a......1181........."},{"n":"고딕 파티 모자 (색 바꾸기)","w":15,"h":9,"x":7,"y":0,"t":1,"p":["140407cc","140407ff","2c222ecc","312e39cc","231a26cc","231a26ff","2c222eff","312e39ff","230920ff","c8c8c8ff","1a0d20ff","230920cc","fefefeff","969696ff","646464ff"],"d":"..0000...1111...0234201115551.0334211567866610499199677a777a0bcd9dc1886778..0c9ec9766775a..15e5e6766518...155671888a......1181........."},{"n":"레이스 리본","w":14,"h":10,"x":9,"y":0,"t":0,"p":["230920ff","2c222eff","312e39ff","464355ff","251c29ff","140407ff"],"d":"00000....000000123200002321004123022032140.541154451145.54121555512145.541515515145...5514554155....0124554210....0201001020.....0.0..0.0..."},{"n":"레이스 리본 (색 바꾸기)","w":14,"h":10,"x":9,"y":0,"t":1,"p":["646464ff","c8c8c8ff","f0f0f0ff","fefefeff","969696ff","505050ff"],"d":"00000....000000123200002321004123022032140.541154451145.54121555512145.541515515145...5514554155....0124554210....0201001020.....0.0..0.0..."}]};
var SPRC={};
function sprImg(sp,color){
  var key=sp.n+"|"+(sp.t?color:"");if(SPRC[key])return SPRC[key];
  var c=cnv(sp.w,sp.h),g=c.getContext("2d"),id=g.createImageData(sp.w,sp.h),d=id.data,k=hx(color||"#888888");
  for(var i=0;i<sp.d.length;i++){var ch=sp.d.charAt(i);if(ch===".")continue;var h=sp.p["0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ!#$%&()*+,-/:;<=>?@[]^_{|}~".indexOf(ch)],
    r=parseInt(h.substr(0,2),16),gg=parseInt(h.substr(2,2),16),b=parseInt(h.substr(4,2),16),a=parseInt(h.substr(6,2),16),j=i*4;
    if(sp.t&&r===gg&&gg===b){var v=Math.min(1.25,r/200);r=Math.min(255,Math.round(k[0]*v));gg=Math.min(255,Math.round(k[1]*v));b=Math.min(255,Math.round(k[2]*v))}
    d[j]=r;d[j+1]=gg;d[j+2]=b;d[j+3]=a}
  g.putImageData(id,0,0);return SPRC[key]=c;
}
CLOSET.tops.forEach(function(t){TOPS.push([t.n,function(){return null},null,t])});
CLOSET.hats.forEach(function(t){HATS.push([t.n,null,t])});
function tpl(s){return s.replace(/(\d+)(.)/g,function(m,n,c){return new Array(+n+1).join(c)})}
var TF=T.map(tpl),DY=[0,1,2,0];

/* ---------- 값: {v:2, mode:"pixel"|"png", pixel:{...}, png:"data:..."} ---------- */
var PDEF={skin:"#faf3e8",face:0,eyesColor:"#2f2522",hair:2,hairColor:"#3a2436",top:2,topColor:"#2c2236",bottom:0,bottomColor:"#1d1724",shoes:1,shoesColor:"#17131c",hat:0,hatColor:"#1d1724",acc:1,hatX:0,hatY:0,topX:0,topY:0};
/* 위치 옮기기 (모자·상의): 칸 단위, -8~8 */
var POSK=["hatX","hatY","topX","topY"],POSMAX=8;
var LISTS={face:FACES,hair:HAIR,top:TOPS,bottom:BOTTOMS,shoes:SHOES,hat:HATS,acc:ACC};
var COLS=["skin","eyesColor","hairColor","topColor","bottomColor","shoesColor","hatColor"];
var HEX=/^#[0-9a-f]{6}$/i,PNG=/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/,OVK=/^(body|hair|top|bottom|shoes|hat|acc|face)(:\d{1,2})?:[fsb]$/,CELL=/^([0-9]|[12][0-9]|3[01]),([0-9]|[12][0-9]|3[01])$/;
var PNG_MAX=60000;
function cleanPixel(p){
  p=p&&typeof p==="object"?p:{};var o={};
  Object.keys(LISTS).forEach(function(k){var n=Number(p[k]);o[k]=n>=0&&n<LISTS[k].length&&n%1===0?n:PDEF[k]});
  COLS.forEach(function(k){o[k]=HEX.test(p[k])?String(p[k]).toLowerCase():PDEF[k]});
  POSK.forEach(function(k){var n=Number(p[k]);o[k]=n%1===0&&n>=-POSMAX&&n<=POSMAX?n:0});
  o.ov={};
  if(p.ov&&typeof p.ov==="object")Object.keys(p.ov).forEach(function(k){
    if(!OVK.test(k)||!p.ov[k]||typeof p.ov[k]!=="object")return;var m={},n=0;
    Object.keys(p.ov[k]).forEach(function(c){var v=p.ov[k][c];if(CELL.test(c)&&(v===""||HEX.test(v))){m[c]=v===""?"":String(v).toLowerCase();n++}});
    if(n)o.ov[k]=m;
  });
  return o;
}
function fromLegacy(o){
  var p=Object.assign({},PDEF);
  if(HEX.test(o.skin))p.skin=o.skin;if(HEX.test(o.hair))p.hairColor=o.hair;if(HEX.test(o.eyes))p.eyesColor=o.eyes;if(HEX.test(o.outfit))p.topColor=o.outfit;
  var hs={short:0,bob:1,long:2,twin:4,swept:5};if(o.hairStyle in hs)p.hair=hs[o.hairStyle];
  var os={coat:2,robe:3,shirt:1,dress:0};if(o.outfitStyle in os)p.top=os[o.outfitStyle];if(o.outfitStyle==="dress"){p.bottom=2;p.bottomColor=p.topColor}
  var ac={none:0,cross:1,ribbon:2,glasses:4};if(o.accessory in ac)p.acc=ac[o.accessory];
  p.ov={};return p;
}
var MADE=[];
function clean(v,noReg){
  var o=v;if(typeof o==="string"){try{o=JSON.parse(o)}catch(e){o=null}}
  var out;
  if(o&&typeof o==="object"&&o.v===2){var png=typeof o.png==="string"&&PNG.test(o.png)&&o.png.length<=PNG_MAX?o.png:"";out={v:2,mode:o.mode==="png"&&png?"png":"pixel",pixel:cleanPixel(o.pixel),png:png}}
  else if(o&&typeof o==="object"&&(o.skin||o.hairStyle||o.outfitStyle))out={v:2,mode:"pixel",pixel:fromLegacy(o),png:""};
  else out={v:2,mode:"pixel",pixel:cleanPixel(null),png:""};
  if(!noReg){MADE.push(out);if(MADE.length>400)MADE.shift()}
  return out;
}
var defaults=clean(null);

/* ---------- 그리기 ---------- */
var S=null;
function cnv(w,h){var c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").imageSmoothingEnabled=false;return c}
function painter(c,color,ox,oy){var g=c.getContext("2d"),t=tones(color||"#888888");return function(u,v,w,h,tone){g.fillStyle=tone&&tone.charAt(0)==="#"?tone:t[tone||"h"];g.fillRect(ox+u,oy+v,w,h)}}
function withOutline(c,col){
  var w=c.width,h=c.height,p=c.getContext("2d").getImageData(0,0,w,h).data,o=cnv(w,h),og=o.getContext("2d"),od=og.createImageData(w,h),q=od.data,k=hx(col);
  function A(x,y){return x<0||y<0||x>=w||y>=h?0:p[(y*w+x)*4+3]}
  for(var y=0;y<h;y++)for(var x=0;x<w;x++){var i=(y*w+x)*4;if(p[i+3])continue;if(A(x-1,y)||A(x+1,y)||A(x,y-1)||A(x,y+1)){q[i]=k[0];q[i+1]=k[1];q[i+2]=k[2];q[i+3]=255}}
  og.putImageData(od,0,0);og.drawImage(c,0,0);return o;
}
function toHex(d,i){return "#"+[d[i],d[i+1],d[i+2]].map(function(v){return v.toString(16).padStart(2,"0")}).join("")}
function skinMap(s){return {c:s,d:mix(s,"#8a5a50",.16),b:mix(s,"#3a2430",.34),e:mix(s,"#d0506a",.42),a:LINE}}
function clothMap(c){return {c:c,d:mix(c,"#1b1022",.16),b:mix(c,"#1b1022",.38),a:LINE,e:c}}
function applyFace(set,M,rows,sm){
  var eye=mix(S.eyesColor,"#120a10",.25),brow=mix(S.hairColor,"#120a10",.45);
  Object.keys(rows).forEach(function(v){var str=rows[v];for(var i=0;i<str.length;i++){var ch=str.charAt(i);if(ch===".")continue;var col=ch==="c"?sm.c:ch==="d"?sm.d:ch==="a"?eye:ch==="b"?brow:FC[ch];set(M.L+1+i,M.T+(+v),col)}});
}
var PARTS={
 body:{label:"몸·얼굴",layer:"body"},hair:{label:"머리",list:HAIR,layer:"hair",back:"hairback"},top:{label:"상의",list:TOPS,layer:"top",back:"cape"},
 bottom:{label:"하의",list:BOTTOMS,layer:"bottom"},face:{label:"표정",list:FACES,layer:"body"},shoes:{label:"신발",list:SHOES,layer:"shoes"},hat:{label:"모자",list:HATS,layer:"hat"},acc:{label:"장신구",list:ACC,layer:"acc"}
};
var PORDER=["body","hair","top","bottom","shoes","hat","acc"];
var ORDER=["cape","hairback","body","bottom","shoes","top","hair","hat","acc"];
var OWNER={cape:"top",hairback:"hair",body:"body",bottom:"bottom",shoes:"shoes",top:"top",hair:"hair",hat:"hat",acc:"acc"};
function okey(p,dir){return p==="body"?"body:"+(dir||"f"):p+":"+S[p]+":"+(dir||"f")}
function ovOf(p){return S.ov[okey(p)]||{}}
function applyOv(g,ov,dy,back){Object.keys(ov).forEach(function(k){var p=k.split(","),x=+p[0],y=+p[1],yy=dy&&y<=26?y+dy:y;if(ov[k]===""){g.clearRect(x,yy,1,1);if(back)back.clearRect(x,yy,1,1)}else{g.fillStyle=ov[k];g.fillRect(x,yy,1,1)}})}
/* 층마다 옮긴 칸 (모자층 = 모자 위치, 상의층·망토층 = 상의 위치) */
function lofs(n){var o=OWNER[n];return o==="hat"?[S.hatX||0,S.hatY||0]:o==="top"?[S.topX||0,S.topY||0]:[0,0]}
function pofs(p){return p==="hat"?[S.hatX||0,S.hatY||0]:p==="top"?[S.topX||0,S.topY||0]:[0,0]}
/* 몸 한 장 (프레임 f, 앞모습): 파츠마다 따로 그린 층을 겹친다 */
function frame(st,f,faceIdx){
  S=st;f=f||0;
  var dy=DY[f],W=32,H=32,M={L:10,T:7+dy,C:10,ey:6,eh:3},L={},G={};
  ORDER.forEach(function(n){L[n]=cnv(W,H);G[n]=L[n].getContext("2d")});
  var hair=HAIR[S.hair],hat=HATS[S.hat],hood=S.hat===3;
  if(S.top===5){var cp=cnv(W,H);CAPE(painter(cp,S.topColor,0,0),dy);G.cape.drawImage(withOutline(cp,LINE),0,0)}
  if(hair[1]&&!hood){var hb=cnv(W,H);hair[1](painter(hb,S.hairColor,M.L,M.T),M);G.hairback.drawImage(withOutline(hb,LINE),0,0)}
  var tf=TF[f],sm=skinMap(S.skin),tm=clothMap(S.topColor),t2=clothMap("#e8dcc4"),bm=clothMap(S.bottomColor),fm=clothMap(S.shoesColor);
  var ID={body:G.body.createImageData(W,H),top:G.top.createImageData(W,H),bottom:G.bottom.createImageData(W,H),shoes:G.shoes.createImageData(W,H)};
  function put(n,i,map,cl){var c=hx(map[cl]||map.c),d=ID[n].data;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255}
  var topFn=TOPS[S.top][1],botFn=BOTTOMS[S.bottom][1],shoeFn=SHOES[S.shoes][1];
  for(var y=0;y<H;y++)for(var x=0;x<W;x++){
    var cl=tf.charAt(y*W+x);if(cl===".")continue;var i=(y*W+x)*4;
    var up=(y-dy)<=26,yy=up?y-dy:y;
    put("body",i,sm,cl);
    if(up&&yy>=19){var t=topFn(x,yy);if(t==="top")put("top",i,tm,cl);else if(t==="top2")put("top",i,t2,cl)}
    if(botFn(x,y,yy,up))put("bottom",i,bm,cl);
    if(!up&&shoeFn(x,y))put("shoes",i,fm,cl);
  }
  ["body","top","bottom","shoes"].forEach(function(n){G[n].putImageData(ID[n],0,0)});
  applyFace(function(x,y,col){G.body.fillStyle=col;G.body.fillRect(x,y,1,1)},M,FACES[faceIdx==null?S.face:faceIdx][1].b,sm);
  var b2=BOTTOMS[S.bottom][2];if(b2){var ex=cnv(W,H);b2(painter(ex,S.bottomColor,0,0),dy);G.bottom.drawImage(withOutline(ex,LINE),0,0)}
  var t3=TOPS[S.top][2];if(t3){var ex2=cnv(W,H);t3(painter(ex2,S.topColor,0,0),dy);G.top.drawImage(withOutline(ex2,LINE),0,0)}
  var t4=TOPS[S.top][3];if(t4)G.top.drawImage(sprImg(t4,S.topColor),t4.x,t4.y+dy);
  if(hair[2]&&!hood){var hf=cnv(W,H);hair[2](painter(hf,S.hairColor,M.L,M.T),M);G.hair.drawImage(withOutline(hf,LINE),0,0)}
  if(hat[1]){var ht=cnv(W,H);hat[1](painter(ht,S.hatColor,M.L,M.T),M);G.hat.drawImage(withOutline(ht,LINE),0,0)}
  if(hat[2])G.hat.drawImage(sprImg(hat[2],S.hatColor),hat[2].x,M.T+hat[2].y);
  if(S.acc===1){G.acc.fillStyle="#b89a58";G.acc.fillRect(14,20+dy,1,1);G.acc.fillRect(17,20+dy,1,1);G.acc.fillStyle="#d8b46a";G.acc.fillRect(15,21+dy,2,4);G.acc.fillRect(14,22+dy,4,1)}
  if(S.acc===6){G.acc.fillStyle="#1c1220";G.acc.fillRect(13,18+dy,6,1);G.acc.fillStyle="#a3263b";G.acc.fillRect(15,18+dy,2,1)}
  var ac=ACC[S.acc][1];if(ac)ac(painter(L.acc,"#888888",M.L,M.T),M);
  PORDER.forEach(function(p){if(p==="hair"&&hood)return;var P=PARTS[p];applyOv(G[P.layer],ovOf(p),dy,P.back?G[P.back]:null)});
  /* (2027-01-02) 표정 직접 수정 — 표정마다 따로 (face:<표정 번호>:f). 채팅 감정으로 표정이 바뀌면 그 표정에 고친 칸이 쓰인다 */
  var fov=S.ov&&S.ov["face:"+(faceIdx==null?S.face:faceIdx)+":f"];if(fov)applyOv(G.body,fov,dy);
  var out=cnv(W,H),g=out.getContext("2d");
  ORDER.forEach(function(n){if(hood&&OWNER[n]==="hair")return;var o=lofs(n);g.drawImage(L[n],o[0],o[1])});
  return {c:out,L:L};
}
var PROF=[4,0,24,24],THUMB=[7,3,18,18];
function crop(c,r){var o=cnv(r[2],r[3]);o.getContext("2d").drawImage(c,r[0],r[1],r[2],r[3],0,0,r[2],r[3]);return o}

/* ---------- 그림 주소 (같은 값이면 다시 그리지 않음) ---------- */
var CACHE={},CN=0,FACE_OF={};
function cached(k,fn){if(CACHE[k])return CACHE[k];if(++CN>500){CACHE={};FACE_OF={};CN=0}return CACHE[k]=fn()}
function url(v){
  var c=v&&v.v===2&&v.pixel?v:clean(v,1);
  if(c.mode==="png"&&c.png)return c.png;
  var k=JSON.stringify(c.pixel);
  return cached("b"+k,function(){var u=frame(c.pixel,0).c.toDataURL("image/png");FACE_OF[u]=k;return u});
}
function faceUrl(v){
  var c=v&&v.v===2&&v.pixel?v:clean(v,1);
  if(c.mode==="png"&&c.png)return c.png;
  var k=JSON.stringify(c.pixel);
  return cached("f"+k,function(){return crop(frame(c.pixel,0).c,PROF).toDataURL("image/png")});
}
function frames(v){var c=clean(v,1);if(c.mode==="png"&&c.png)return null;return [0,1,2,3].map(function(f){return frame(c.pixel,f).c})}

/* ---------- 꾸미기 창 ---------- */
var CSS=".lav [hidden]{display:none!important}.lav{--lb:#150f1c;--lp:#1c1424;--ll:#493044;--lg:#d9b86a;--lt:#eee5d8;--ld:#a99aa8;--la:#7a1f33;text-align:left;color:var(--lt);font-size:13px;line-height:1.5;display:grid;gap:12px}"+
".lav canvas{image-rendering:pixelated;display:block}.lav button{font:inherit;color:var(--lt);background:#211723;border:1px solid var(--ll);border-radius:4px;padding:6px 11px;cursor:pointer}.lav button:hover{border-color:var(--lg)}.lav button:focus-visible,.lav input:focus-visible{outline:2px solid var(--lg);outline-offset:2px}"+
".lav-tabs{display:inline-flex;border:1px solid var(--ll);border-radius:5px;overflow:hidden;justify-self:start}.lav-tabs button{border:0;border-radius:0;padding:8px 16px}.lav [aria-pressed=true]{background:var(--la);border-color:#b8566c}"+
".lav-pix{display:grid;grid-template-columns:minmax(0,250px) minmax(0,1fr);gap:14px;align-items:start}@media(max-width:720px){.lav-pix{grid-template-columns:minmax(0,1fr)}}"+
".lav-stage{display:grid;gap:10px;background:var(--lp);border:1px solid var(--ll);border-radius:6px;padding:12px;position:sticky;top:0}@media(max-width:720px){.lav-stage{position:static;grid-template-columns:1fr 1fr}.lav-stage .lav-acts{grid-column:1/-1}}"+
".lav-view{display:grid;gap:4px;justify-items:center}.lav-view span{font-size:11px;color:var(--ld);text-align:center}"+
".lav-big{width:100%;max-width:220px;aspect-ratio:1;height:auto;background:#0d0911;border:1px solid var(--ll)}.lav-face{width:96px;height:96px;border:2px solid #8a5a86;background:#2a1630}"+
".lav-acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}"+
".lav-parts{display:grid;gap:8px}.lav-part{background:var(--lp);border:1px solid var(--ll);border-radius:6px;padding:9px 11px;display:grid;gap:7px}.lav-part.on{border-color:var(--lg)}"+
".lav-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.lav-part h4{margin:0;min-width:48px;font-size:14px;color:var(--lg)}"+
".lav-pick{display:flex;align-items:center;gap:6px;flex:1;min-width:0}.lav-pick button{padding:4px 9px;line-height:1}.lav-name{flex:1;min-width:0;text-align:center;background:#0d0911;border:1px solid var(--ll);border-radius:4px;padding:4px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lav-num{font-size:11px;color:var(--ld)}"+
".lav-sw{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.lav-sw button.c{width:22px;height:22px;padding:0;border-radius:3px;border:2px solid #0006}.lav-sw button.c[aria-pressed=true]{border-color:var(--lg);box-shadow:0 0 0 1px #000;background-image:none}"+
".lav-sw label{display:flex;align-items:center;gap:4px;font-size:11px;color:var(--ld);cursor:pointer}.lav input[type=color]{width:26px;height:24px;padding:0;border:1px solid var(--ll);background:none;cursor:pointer}"+
".lav-sw button.ed{margin-left:auto;padding:4px 10px;font-size:12px;color:var(--lg);border-color:var(--lg)}.lav-sw button.ed small{color:var(--ld);margin-left:4px}"+
".lav-faces{display:grid;grid-template-columns:repeat(auto-fill,minmax(58px,1fr));gap:5px}.lav-faces button{display:grid;justify-items:center;gap:2px;padding:4px 2px;font-size:11px}.lav-faces canvas{width:40px;height:40px}"+
".lav-draw{background:var(--lp);border:1px solid var(--lg);border-radius:6px;padding:12px;display:grid;gap:10px}.lav-draw[hidden],.lav-parts[hidden],.lav-pix[hidden],.lav-png[hidden]{display:none}"+
".lav-dhead{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between}.lav-seg{display:flex;flex-wrap:wrap;gap:3px}.lav-seg button{padding:4px 9px;font-size:12px}"+
".lav-what{margin:0;font-size:13px}.lav-what b{color:var(--lg)}"+
".lav-dbody{display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:start}@media(max-width:860px){.lav-dbody{grid-template-columns:minmax(0,1fr)}}"+
".lav-ed{width:min(100%,384px);height:auto;aspect-ratio:1;cursor:crosshair;touch-action:none;border:1px solid var(--ll);background:#0d0911}"+
".lav-tools{display:grid;gap:8px;align-content:start}.lav-tools .g{display:flex;flex-wrap:wrap;gap:5px;align-items:center}.lav-tools .t{font-size:11px;color:var(--ld);width:100%}"+
".lav-cur{width:28px;height:28px;border:2px solid var(--lg);border-radius:4px}.lav-pal button{width:20px;height:20px;padding:0;border:2px solid #0006;border-radius:3px}"+
".lav-hint{font-size:11px;color:var(--ld);margin:0}"+
".lav-pos{display:flex;flex-wrap:wrap;gap:4px;align-items:center;font-size:12px}.lav-pos .t{color:var(--ld);margin-right:2px}.lav-pos button{padding:3px 8px;line-height:1}.lav-pos .v{color:var(--lg);margin:0 4px;font-size:11px}"+
".lav-png{display:grid;gap:12px;background:var(--lp);border:1px solid var(--ll);border-radius:6px;padding:14px}.lav-pngv{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-end}"+
".lav-pngv figure{margin:0;display:grid;gap:4px;justify-items:center}.lav-pngv figcaption{font-size:11px;color:var(--ld)}.lav-pngv img{display:block;image-rendering:pixelated;object-fit:contain;background:#0d0911;border:1px solid var(--ll)}"+
".lav-pngv .b{width:160px;height:160px}.lav-pngv .f{width:96px;height:96px;object-fit:cover;border:2px solid #8a5a86;background:#2a1630}"+
".lav-msg{min-height:1.4em;font-size:12px;color:#e7a1a9;margin:0}"+
".lav-ov{position:fixed;inset:0;z-index:100000;background:#050409ee;overflow:auto;padding:max(12px,env(safe-area-inset-top)) 12px 24px;display:flex;justify-content:center;align-items:flex-start}"+
".lav-box{width:min(1040px,100%);background:#150f1c;border:1px solid #a8823c;box-shadow:0 12px 40px #000;padding:16px;display:grid;gap:12px;color:#eee5d8}.lav-box h2{margin:0;color:#d9b86a;font-size:20px}.lav-box .sub{margin:0;color:#b9aab7;font-size:12px}"+
".lav-foot{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;align-items:center}.lav-foot .lav-msg{flex:1}.lav-foot button{padding:9px 18px;font:inherit;color:#eee5d8;background:#211723;border:1px solid #493044;border-radius:4px;cursor:pointer}.lav-foot .go{background:#7a1f33;border-color:#b8566c}"+
".first-avatar{width:min(1040px,96vw)!important}.first-avatar .lav{margin:14px 0}"+
"#avatarEditor{display:none!important}"+
"#profile img{object-fit:cover!important}.room-avatar{width:96px!important;height:96px!important;object-fit:contain}"+
".lav-nick{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 2px;font-size:12px;color:#a99aa8}.lav-nick button,.lav-look button{font:inherit;padding:5px 10px;color:#eee5d8;background:#211723;border:1px solid #8a6a40;border-radius:4px;cursor:pointer}"+
".lav-look{display:flex;justify-content:center;margin:6px 0 10px}.lav-look button{color:#d9b86a;border-color:#d9b86a;padding:7px 16px}#pv img{cursor:pointer}"+
".lav-dlg{width:min(380px,100%);background:#150f1c;border:1px solid #a8823c;padding:18px;display:grid;gap:10px;color:#eee5d8;margin-top:12vh}.lav-dlg h3{margin:0;color:#d9b86a}.lav-dlg p{margin:0;font-size:13px;color:#b9aab7}.lav-dlg input{font:inherit;padding:8px;background:#0d0911;color:#eee5d8;border:1px solid #493044}.lav-dlg .lav-foot button{padding:7px 14px}";
function css(){if(document.getElementById("lav-css"))return;var s=document.createElement("style");s.id="lav-css";s.textContent=CSS;(document.head||document.documentElement).appendChild(s)}
css();

var CATS=[
 {k:"skin",label:"피부",colors:SKIN,ck:"skin",edit:"body",editLabel:"몸·얼굴 직접 수정"},
 {k:"face",label:"표정",faces:true,edit:"face",editLabel:"표정 직접 수정"},
 {k:"eyes",label:"눈 색",colors:EYEC,ck:"eyesColor"},
 {k:"hair",label:"머리",list:HAIR,ck:"hairColor",colors:HAIRC,edit:"hair"},
 {k:"top",label:"상의",list:TOPS,ck:"topColor",colors:CLOTH,edit:"top",pos:"top"},
 {k:"bottom",label:"하의",list:BOTTOMS,ck:"bottomColor",colors:CLOTH,edit:"bottom"},
 {k:"shoes",label:"신발",list:SHOES,ck:"shoesColor",colors:SHOEC,edit:"shoes"},
 {k:"hat",label:"모자",list:HATS,ck:"hatColor",colors:CLOTH,edit:"hat",pos:"hat"},
 {k:"acc",label:"장신구",list:ACC,edit:"acc"}
];
function el(t,cls,txt){var e=document.createElement(t);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function btn(txt,cls){var b=el("button",cls,txt);b.type="button";return b}

function UI(root,V){
  var P=V.pixel,ED={part:"body",tool:"pen",color:"#d6b36a",down:false,undo:[],last:""},base=null,fr=[],fi=0;
  root.innerHTML="";
  var tabs=el("div","lav-tabs");tabs.setAttribute("role","group");tabs.setAttribute("aria-label","외형 방식");
  var tPix=btn("도트로 꾸미기"),tPng=btn("PNG 이미지 쓰기");tabs.append(tPix,tPng);
  /* 도트 */
  var pix=el("div","lav-pix"),stage=el("div","lav-stage");
  var vb=el("div","lav-view"),big=cnv(32,32);big.className="lav-big";vb.append(big,el("span",null,"게임 속 몸"));
  var vf=el("div","lav-view"),fc=cnv(24,24);fc.className="lav-face";vf.append(fc,el("span",null,"프로필 사진 (몸을 그대로 잘라 확대)"));
  var acts=el("div","lav-acts"),bRand=btn("무작위로"),bReset=btn("처음 모습으로");acts.append(bRand,bReset);
  stage.append(vb,vf,acts);
  var side=el("div"),parts=el("div","lav-parts"),draw=el("div","lav-draw");draw.hidden=true;side.append(parts,draw);pix.append(stage,side);
  /* PNG */
  var png=el("div","lav-png");png.hidden=true;
  var pv=el("div","lav-pngv"),f1=el("figure"),f2=el("figure"),ib=el("img","b"),ifc=el("img","f");ib.alt="게임 속 모습";ifc.alt="프로필 사진";
  f1.append(ib,el("figcaption",null,"게임 속 모습"));f2.append(ifc,el("figcaption",null,"프로필 사진"));pv.append(f1,f2);
  var prow=el("div","lav-row"),bPick=btn("이미지 고르기"),bDrop=btn("이미지 지우기"),file=el("input");file.type="file";file.accept="image/png,image/jpeg,image/webp,image/gif";file.hidden=true;prow.append(bPick,bDrop,file);
  var pmsg=el("p","lav-msg");
  png.append(el("p","lav-hint","직접 그린 그림을 쓰고 싶은 분을 위한 방식이에요. 정사각형에 가까운 그림이 좋고, 큰 그림은 128칸 크기로 줄여서 저장해요. 배경이 투명한 PNG를 쓰면 마이룸에서도 자연스러워요. 도트 꾸미기 내용은 지워지지 않아서 언제든 다시 바꿀 수 있어요."),pv,prow,pmsg);
  root.append(tabs,pix,png);

  function setMode(m){V.mode=m;tPix.setAttribute("aria-pressed",String(m==="pixel"));tPng.setAttribute("aria-pressed",String(m==="png"));pix.hidden=m!=="pixel";png.hidden=m!=="png";showPng()}
  tPix.onclick=function(){setMode("pixel")};tPng.onclick=function(){setMode("png")};
  function showPng(){var has=!!V.png;ib.hidden=ifc.hidden=!has;f1.querySelector("figcaption").textContent=has?"게임 속 모습":"아직 고른 이미지가 없어요";f2.hidden=!has;bDrop.hidden=!has;if(has){ib.src=V.png;ifc.src=V.png}}
  bPick.onclick=function(){file.click()};
  bDrop.onclick=function(){V.png="";pmsg.textContent="";showPng()};
  file.onchange=function(){var f=file.files[0];file.value="";if(!f)return;pmsg.textContent="이미지를 줄이는 중…";
    readImage(f).then(function(u){V.png=u;pmsg.textContent="";showPng()}).catch(function(e){pmsg.textContent=e.message||"이미지를 읽지 못했어요."})};

  function refreshMain(){
    base=frame(P,0);fr=[base].concat([1,2,3].map(function(f){return frame(P,f)}));
    var g=fc.getContext("2d");g.imageSmoothingEnabled=false;g.clearRect(0,0,24,24);g.drawImage(base.c,PROF[0],PROF[1],24,24,0,0,24,24);
    paintBig();if(!draw.hidden)drawEditor();
  }
  function paintBig(){var g=big.getContext("2d");g.clearRect(0,0,32,32);g.fillStyle="rgba(0,0,0,.35)";g.fillRect(10,31,12,1);g.drawImage(fr[fi].c,0,0)}
  function refresh(){refreshMain();drawFaces();drawPalette();marks();syncUI()}
  var reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if(!reduce){var tm=setInterval(function(){if(!root.isConnected){clearInterval(tm);return}if(!fr.length)return;fi=(fi+1)%4;paintBig()},230)}

  /* 파츠 목록 */
  var faceBtns=[];
  function drawFaces(){faceBtns.forEach(function(b,i){var c=b.querySelector("canvas"),g=c.getContext("2d");g.imageSmoothingEnabled=false;g.clearRect(0,0,18,18);var f=i===P.face?base:frame(P,0,i);g.drawImage(f.c,THUMB[0],THUMB[1],THUMB[2],THUMB[3],0,0,18,18);b.setAttribute("aria-pressed",String(i===P.face))})}
  function ovCount(p){S=P;return Object.keys(ovOf(p)).length}
  function marks(){CATS.forEach(function(c){if(!c.eb)return;var n=ovCount(c.edit);c.eb.querySelector("small").textContent=n?n+"칸 고침":"";c.box.classList.toggle("on",!draw.hidden&&ED.part===c.edit)})}
  CATS.forEach(function(cat){
    var box=el("section","lav-part");cat.box=box;var row=el("div","lav-row");row.append(el("h4",null,cat.label));
    if(cat.list){
      var pk=el("div","lav-pick"),prev=btn("◀"),name=el("div","lav-name"),next=btn("▶"),num=el("span","lav-num");
      prev.setAttribute("aria-label",cat.label+" 이전");next.setAttribute("aria-label",cat.label+" 다음");
      cat.show=function(){var L=cat.list,vis=L.filter(function(e){return !e.hide}).length,at=L.slice(0,P[cat.k]+1).filter(function(e){return !e.hide}).length;name.textContent=L[P[cat.k]][0];num.textContent=(L[P[cat.k]].hide?"-":at)+"/"+vis};
      prev.onclick=function(){var n=cat.list.length;do{P[cat.k]=(P[cat.k]-1+n)%n}while(cat.list[P[cat.k]].hide);refresh()};
      next.onclick=function(){var n=cat.list.length;do{P[cat.k]=(P[cat.k]+1)%n}while(cat.list[P[cat.k]].hide);refresh()};
      pk.append(prev,name,next,num);row.append(pk);
    }
    box.append(row);
    if(cat.faces){var grid=el("div","lav-faces");FACES.forEach(function(f,i){var b=btn("");var c=cnv(18,18);b.append(c,el("span",null,f[0]));b.onclick=function(){P.face=i;refresh()};grid.append(b);faceBtns.push(b)});box.append(grid)}
    if(cat.colors||cat.edit){
      var sw=el("div","lav-sw");
      if(cat.colors){
        cat.colors.forEach(function(col){var b=btn("","c");b.style.background=col;b.dataset.col=col;b.setAttribute("aria-label",cat.label+" 색 "+col);b.onclick=function(){P[cat.ck]=col;refresh()};sw.append(b)});
        var lab=el("label"),inp=el("input");inp.type="color";inp.oninput=function(){P[cat.ck]=inp.value;refresh()};lab.append(inp,document.createTextNode("직접"));sw.append(lab);
        cat.mark=function(){sw.querySelectorAll("button.c").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.col===P[cat.ck]))});inp.value=P[cat.ck]};
      }
      if(cat.edit){var eb=btn("✎ "+(cat.editLabel||"직접 수정"),"ed");eb.append(el("small"));eb.onclick=function(){openDraw(cat.edit)};sw.append(eb);cat.eb=eb}
      box.append(sw);
    }
    if(cat.pos){
      var pr=el("div","lav-pos"),kx=cat.pos+"X",ky=cat.pos+"Y",pv=el("span","v");pr.append(el("span","t","위치"));
      [["◀","왼쪽",-1,0],["▲","위로",0,-1],["▼","아래로",0,1],["▶","오른쪽",1,0]].forEach(function(d){var b=btn(d[0]);b.setAttribute("aria-label",cat.label+" "+d[1]+" 1칸");b.onclick=function(){P[kx]=Math.max(-POSMAX,Math.min(POSMAX,(P[kx]||0)+d[2]));P[ky]=Math.max(-POSMAX,Math.min(POSMAX,(P[ky]||0)+d[3]));refresh()};pr.append(b)});
      var b0=btn("제자리");b0.onclick=function(){P[kx]=0;P[ky]=0;refresh()};pr.append(pv,b0);
      cat.posShow=function(){var x=P[kx]||0,y=P[ky]||0;pv.textContent=(x||y)?"가로 "+(x>0?"+":"")+x+" · 세로 "+(y>0?"+":"")+y:"기본 자리";b0.disabled=!(x||y)};
      box.append(pr);
    }
    parts.append(box);
  });
  function syncUI(){CATS.forEach(function(c){if(c.show)c.show();if(c.mark)c.mark();if(c.posShow)c.posShow()})}
  function rnd(n){return Math.floor(Math.random()*n)}
  bRand.onclick=function(){
    CATS.forEach(function(c){if(c.list){var vis=[];c.list.forEach(function(e,i){if(!e.hide&&!(i===c.list.length-1&&(c.k==="top"||c.k==="bottom"||c.k==="shoes")))vis.push(i)});P[c.k]=vis[rnd(vis.length)]}if(c.colors)P[c.ck]=c.colors[rnd(c.colors.length)]});
    P.face=rnd(FACES.length);if(Math.random()<.6)P.hat=0;if(P.hair===8&&Math.random()<.7)P.hair=2;refresh();
  };
  var rT=null;
  bReset.onclick=function(){
    if(Object.keys(P.ov).length&&!rT){bReset.textContent="고친 칸도 지워져요. 한 번 더";rT=setTimeout(function(){bReset.textContent="처음 모습으로";rT=null},3000);return}
    clearTimeout(rT);rT=null;bReset.textContent="처음 모습으로";Object.keys(PDEF).forEach(function(k){P[k]=PDEF[k]});P.ov={};ED.undo=[];refresh();
  };

  /* 파츠별 직접 수정 */
  var dh=el("div","lav-dhead"),back=btn("← 고르기로 돌아가기"),seg=el("div","lav-seg"),what=el("p","lav-what");
  var edBtns={};PORDER.slice(0,1).concat(["face"],PORDER.slice(1)).forEach(function(p){var b=btn(PARTS[p].label);b.onclick=function(){setPart(p)};seg.append(b);edBtns[p]=b});
  dh.append(back,seg);
  var db=el("div","lav-dbody"),ed=cnv(416,416);ed.className="lav-ed";ed.setAttribute("aria-label","확대한 도트 편집판");
  var tools=el("div","lav-tools"),g1=el("div","g"),g2=el("div","g"),pal=el("div","g lav-pal"),g3=el("div","g");
  g1.append(el("span","t","도구"));
  [["pen","연필"],["erase","지우개"],["restore","원래대로"],["pick","스포이드"]].forEach(function(t){var b=btn(t[1]);b.dataset.tool=t[0];b.onclick=function(){setTool(t[0])};g1.append(b)});
  var cur=el("span","lav-cur"),lc=el("label"),ci=el("input");ci.type="color";lc.className="lav-sw";lc.append(ci,document.createTextNode(" 직접"));
  ci.oninput=function(){setColor(ci.value);setTool("pen")};g2.append(el("span","t","칠할 색"),cur,lc);
  var bUndo=btn("실행 취소"),bClr=btn("이 파츠 고친 칸 지우기");g3.append(bUndo,bClr);
  tools.append(g1,g2,pal,g3,el("p","lav-hint","고르는 파츠만 선명하게, 나머지는 흐리게 보여요. 지우개는 그 파츠만 지워서 아래가 드러나요. 고친 내용은 고른 모양마다 따로 저장돼요. 모자 \"없음\"·\"민머리\"·옷 \"없음\"에서도 직접 그릴 수 있어요. 지금은 앞모습만 고쳐요. Ctrl+Z 실행 취소."));
  db.append(ed,tools);draw.append(dh,what,db);
  var eg=ed.getContext("2d");
  function openDraw(p){parts.hidden=true;draw.hidden=false;setPart(p);draw.scrollIntoView({block:"nearest"})}
  back.onclick=function(){draw.hidden=true;parts.hidden=false;marks()};
  function setPart(p){ED.part=p;Object.keys(edBtns).forEach(function(k){edBtns[k].setAttribute("aria-pressed",String(k===p))});drawEditor();drawPalette();marks()}
  function setTool(t){ED.tool=t;g1.querySelectorAll("[data-tool]").forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.tool===t))})}
  function setColor(c){ED.color=c;cur.style.background=c;ci.value=c}
  function drawEditor(){
    if(!base)return;var n=32,z=13,W=416;eg.imageSmoothingEnabled=false;
    for(var y=0;y<n;y++)for(var x=0;x<n;x++){eg.fillStyle=(x+y)&1?"#1a1320":"#221a29";eg.fillRect(x*z,y*z,z,z)}
    S=P;ORDER.forEach(function(l){if(P.hat===3&&OWNER[l]==="hair")return;eg.globalAlpha=OWNER[l]===(ED.part==="face"?"body":ED.part)?1:.3;var o=lofs(l);eg.drawImage(base.L[l],o[0]*z,o[1]*z,W,W)});eg.globalAlpha=1;
    eg.fillStyle="rgba(255,255,255,.07)";for(var i=0;i<=n;i++){eg.fillRect(i*z,0,1,W);eg.fillRect(0,i*z,W,1)}
    eg.fillStyle="rgba(214,179,106,.25)";for(i=0;i<=n;i+=8){eg.fillRect(i*z,0,1,W);eg.fillRect(0,i*z,W,1)}
    S=P;var ov=ovOf(ED.part),po=pofs(ED.part);Object.keys(ov).forEach(function(k){var p=k.split(",");eg.fillStyle=ov[k]===""?"#ff6b6b":"#d6b36a";eg.fillRect((+p[0]+po[0])*z+z-4,(+p[1]+po[1])*z+1,3,3)});
    var Pt=PARTS[ED.part];what.innerHTML="";var b=el("b",null,Pt.label);what.append(b,document.createTextNode(" · "+(Pt.list?Pt.list[P[ED.part]][0]:"기본 몸")+" · 앞모습"+(ED.part==="face"?" (표정마다 따로 저장돼요. 다른 표정은 [고르기로 돌아가기]에서 골라 고쳐요)":"")+(ED.part==="hair"&&P.hat===3?" (후드를 쓰면 머리가 가려져요)":"")));
  }
  function drawPalette(){
    if(!base)return;var seen={},list=[];
    [base.L[PARTS[ED.part].layer],base.c].forEach(function(c){var d=c.getContext("2d").getImageData(0,0,32,32).data;for(var i=0;i<d.length&&list.length<24;i+=4){if(!d[i+3])continue;var h=toHex(d,i);if(!seen[h]){seen[h]=1;list.push(h)}}});
    pal.innerHTML="";pal.append(el("span","t","이 캐릭터에 쓰인 색"));
    list.forEach(function(c){var b=btn("");b.style.background=c;b.setAttribute("aria-label","색 "+c);b.onclick=function(){setColor(c);setTool("pen")};pal.append(b)});
  }
  function cellAt(e){var r=ed.getBoundingClientRect();return [Math.floor((e.clientX-r.left)/r.width*32),Math.floor((e.clientY-r.top)/r.height*32)]}
  function paintAt(e){
    var p=cellAt(e);if(p[0]<0||p[1]<0||p[0]>=32||p[1]>=32)return;var k=p[0]+","+p[1];
    if(ED.tool==="pick"){var d=base.c.getContext("2d").getImageData(p[0],p[1],1,1).data;if(d[3]){setColor(toHex(d,0));setTool("pen")}return}
    S=P;var po=pofs(ED.part),lx=p[0]-po[0],ly=p[1]-po[1];if(lx<0||ly<0||lx>=32||ly>=32)return;k=lx+","+ly;
    if(k===ED.last)return;ED.last=k;var ok=okey(ED.part),ov=P.ov[ok]||(P.ov[ok]={});
    if(ED.tool==="pen")ov[k]=ED.color;else if(ED.tool==="erase")ov[k]="";else delete ov[k];
    if(!Object.keys(ov).length)delete P.ov[ok];
    refreshMain();
  }
  ed.addEventListener("pointerdown",function(e){e.preventDefault();S=P;var ok=okey(ED.part);ED.undo.push({p:ED.part,k:ok,s:JSON.stringify(P.ov[ok]||{})});if(ED.undo.length>80)ED.undo.shift();ED.down=true;ED.last="";try{ed.setPointerCapture(e.pointerId)}catch(x){}paintAt(e)});
  ed.addEventListener("pointermove",function(e){if(ED.down)paintAt(e)});
  function edEnd(){if(!ED.down)return;ED.down=false;refresh()}
  ed.addEventListener("pointerup",edEnd);ed.addEventListener("pointercancel",edEnd);
  function undo(){var u=ED.undo.pop();if(!u)return;var o=JSON.parse(u.s);if(Object.keys(o).length)P.ov[u.k]=o;else delete P.ov[u.k];if(u.p!==ED.part)setPart(u.p);refresh()}
  bUndo.onclick=undo;
  root.addEventListener("keydown",function(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"&&!/INPUT|TEXTAREA/.test(e.target.tagName)&&!draw.hidden){e.preventDefault();undo()}});
  var cT=null;
  bClr.onclick=function(){
    if(!cT){bClr.textContent="정말 지울까요? 한 번 더";cT=setTimeout(function(){bClr.textContent="이 파츠 고친 칸 지우기";cT=null},3000);return}
    clearTimeout(cT);cT=null;bClr.textContent="이 파츠 고친 칸 지우기";S=P;var ok=okey(ED.part);ED.undo.push({p:ED.part,k:ok,s:JSON.stringify(P.ov[ok]||{})});delete P.ov[ok];refresh();
  };
  setColor(ED.color);setTool("pen");setMode(V.mode);refresh();
}

/* 이미지 파일 → 작은 data 주소 */
function readImage(f){
  return new Promise(function(ok,no){
    if(!/^image\//.test(f.type))return no(new Error("그림 파일(PNG·JPG·WEBP·GIF)만 쓸 수 있어요."));
    if(f.size>8*1024*1024)return no(new Error("8MB보다 작은 그림을 골라 주세요."));
    var r=new FileReader();r.onerror=function(){no(new Error("파일을 읽지 못했어요."))};
    r.onload=function(){var im=new Image();im.onerror=function(){no(new Error("그림을 열지 못했어요."))};im.onload=function(){
      var sizes=[128,112,96,80],out="";
      for(var i=0;i<sizes.length;i++){
        var w=im.naturalWidth,h=im.naturalHeight,s=Math.min(1,sizes[i]/Math.max(w,h)),c=cnv(Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))),g=c.getContext("2d");
        g.imageSmoothingEnabled=s<1;if(s<1)g.imageSmoothingQuality="high";g.drawImage(im,0,0,c.width,c.height);
        out=c.toDataURL("image/png");if(out.length<=PNG_MAX)return ok(out);
        var wb=c.toDataURL("image/webp",.9);if(wb.indexOf("data:image/webp")===0&&wb.length<=PNG_MAX)return ok(wb);
      }
      no(new Error("그림이 너무 복잡해서 저장할 수 없어요. 더 단순한 그림을 골라 주세요."));
    };im.src=r.result};
    r.readAsDataURL(f);
  });
}

/* 예전 방식과 같은 이름: editor()는 화면 글을, bind()는 움직임을 붙이고 값 객체를 돌려준다 */
function editor(id){if(id==="profile")return "";return '<div class="lav" data-lav="'+String(id).replace(/[^a-z0-9_-]/gi,"")+'"></div>'}
function bind(root,initial){var v=initial&&initial.v===2&&initial.pixel?initial:clean(initial);var t=root&&root.querySelector&&root.querySelector("[data-lav]");if(t)UI(t,v);return v}

/* 꾸미기 창을 화면 위에 띄운다 → 저장하면 값, 닫으면 null */
function open(o){
  o=o||{};var v=clean(o.value);var keep=JSON.stringify(v);
  return new Promise(function(done){
    var ov=el("div","lav-ov"),box=el("section","lav-box");box.setAttribute("role","dialog");box.setAttribute("aria-modal","true");box.setAttribute("aria-label",o.title||"외형 꾸미기");
    var h=el("h2",null,o.title||"외형 꾸미기"),sub=el("p","sub",o.sub||"도트로 꾸미거나, 직접 그린 PNG 그림을 쓸 수 있어요. 저장한 뒤에도 프로필 사진이나 마이룸에서 언제든 다시 고칠 수 있어요.");
    var host=el("div","lav");var foot=el("div","lav-foot"),msg=el("p","lav-msg"),bc=btn(o.cancelLabel||"닫기"),bs=btn(o.saveLabel||"저장","go");
    if(o.noCancel)bc.hidden=true;foot.append(msg,bc,bs);box.append(h,sub,host,foot);ov.append(box);document.body.append(ov);
    var prevOverflow=document.body.style.overflow;document.body.style.overflow="hidden";
    UI(host,v);
    function close(r){document.body.style.overflow=prevOverflow;ov.remove();document.removeEventListener("keydown",esc,true);done(r)}
    function esc(e){if(e.key==="Escape"&&!o.noCancel){e.stopPropagation();bc.click()}}
    document.addEventListener("keydown",esc,true);
    var cT=null;
    bc.onclick=function(){if(JSON.stringify(v)!==keep&&!cT){bc.textContent="바꾼 내용이 사라져요. 한 번 더";cT=setTimeout(function(){bc.textContent=o.cancelLabel||"닫기";cT=null},3000);return}close(null)};
    bs.onclick=function(){
      if(v.mode==="png"&&!v.png){msg.textContent="PNG 그림을 먼저 골라 주세요. (또는 [도트로 꾸미기]를 고르세요)";return}
      if(!o.onSave)return close(v);
      bs.disabled=true;msg.textContent="저장하는 중…";
      Promise.resolve(o.onSave(v)).then(function(){close(v)},function(e){bs.disabled=false;msg.textContent=(e&&e.message)||"저장하지 못했어요."});
    };
    setTimeout(function(){bs.focus()},0);
  });
}

/* ---------- 게임 화면과 잇기 ---------- */
function game(){
  var B=function(){return window.__LIBIDO_BOOT},$=function(s){return document.querySelector(s)};
  /* 프로필 칸과 작은 동그라미 사진은 몸 그림 대신 얼굴 부분만 */
  function swap(img){var k=FACE_OF[img.getAttribute("src")];if(!k)return;if(!img.closest("#profile, .av, .pa, .mi"))return;img.src=faceUrl({v:2,mode:"pixel",pixel:JSON.parse(k),png:""})}
  function scan(n){if(!n||n.nodeType!==1)return;if(n.tagName==="IMG")swap(n);else n.querySelectorAll&&n.querySelectorAll("img").forEach(swap)}
  new MutationObserver(function(ms){ms.forEach(function(m){if(m.type==="attributes")swap(m.target);else m.addedNodes.forEach(scan)})}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["src"]});
  scan(document.body);

  function setOwn(val){
    var b=B();if(!b)return;var old=JSON.stringify(clean(b.player.avatar,1)),now=JSON.stringify(val);
    b.player.avatar=now;
    MADE.forEach(function(o){if(JSON.stringify(o)===old){Object.keys(o).forEach(function(k){delete o[k]});Object.assign(o,JSON.parse(now))}});
    var full=url(val);
    document.querySelectorAll("#pv img, .room-avatar, .avatar-confirm img").forEach(function(i){i.src=full});
    document.querySelectorAll("#profile img").forEach(function(i){i.src=full});
  }
  function editLook(){
    var b=B();if(!b)return;
    return open({value:b.player.avatar,title:"외형 꾸미기",saveLabel:"이 모습으로 저장",onSave:function(v){
      return b.naru.mutate("game:look",{token:b.token,avatar:JSON.stringify(v)}).then(function(r){setOwn(r&&r.avatar?clean(r.avatar,1):v)});
    }});
  }
  /* 마이룸의 [프로필 외형 수정] → 바로 꾸미기 창 */
  document.addEventListener("click",function(e){
    var t=e.target.closest&&e.target.closest("[data-room-profile], [data-lav-look], #pv img");
    if(!t)return;e.preventDefault();e.stopPropagation();editLook();
  },true);
  new MutationObserver(function(){var r=document.querySelector("[data-room-profile]");if(r&&r.textContent!=="외형 꾸미기")r.textContent="외형 꾸미기";
    var pe=$("#pedit");if(pe&&pe.textContent.indexOf("외형")>=0)pe.textContent=pe.textContent.replace("외형·상태 수정","상태 수정")}).observe(document.body,{subtree:true,childList:true,characterData:true});

  /* 프로필 창: [외형 꾸미기] + 닉네임 변경권 */
  var pm=$("#pm");if(!pm)return;var card=pm.querySelector(".card")||pm,pv=$("#pv"),pn=$("#pname");
  var look=el("div","lav-look"),lb=btn("✎ 외형 꾸미기 (도트 / PNG)");lb.setAttribute("data-lav-look","");look.append(lb);
  if(pv&&pv.parentNode)pv.parentNode.insertBefore(look,pv.nextSibling);
  var nk=el("div","lav-nick"),nkt=el("span"),nkb=btn("닉네임 바꾸기");nkb.hidden=true;nk.append(nkt,nkb);
  if(pn&&pn.parentNode)pn.parentNode.insertBefore(nk,pn.nextSibling);
  var tickets=0;
  function showTickets(){nkb.hidden=tickets<1;nkt.textContent=tickets>0?"닉네임 변경권 "+tickets+"장이 있어요.":"닉네임은 한 번 정하면 바꿀 수 없어요. 변경권은 관리자가 우편으로 보내 줄 때만 받을 수 있어요."}
  function loadTickets(){var b=B();if(!b)return;b.naru.query("game:me",{token:b.token}).then(function(p){if(p){tickets=Number(p.nick_tickets||0);b.player.nick_tickets=tickets;showTickets()}}).catch(function(){})}
  tickets=Number((B()&&B().player.nick_tickets)||0);showTickets();
  new MutationObserver(function(){if(pm.classList.contains("show"))loadTickets()}).observe(pm,{attributes:true,attributeFilter:["class"]});
  nkb.onclick=function(){
    var b=B();if(!b||tickets<1)return;
    var ov=el("div","lav-ov"),d=el("section","lav-dlg");d.setAttribute("role","dialog");d.setAttribute("aria-modal","true");
    var inp=el("input");inp.maxLength=12;inp.value=b.player.nick||"";inp.setAttribute("aria-label","새 닉네임");
    var m=el("p","lav-msg"),f=el("div","lav-foot"),c=btn("취소"),ok=btn("변경권 1장 쓰고 바꾸기","go");f.append(c,ok);
    d.append(el("h3",null,"닉네임 바꾸기"),el("p",null,"변경권 1장을 써요. 바꾼 뒤에는 다시 변경권이 있어야 바꿀 수 있어요. (1~12자)"),inp,m,f);ov.append(d);document.body.append(ov);inp.focus();inp.select();
    c.onclick=function(){ov.remove()};
    ok.onclick=function(){
      var n=inp.value.trim();if(!n){m.textContent="닉네임을 입력해 주세요.";return}if(n===b.player.nick){m.textContent="지금과 같은 닉네임이에요.";return}
      if(ok.dataset.confirm!==n){ok.dataset.confirm=n;ok.textContent="'"+n+"'(으)로 바꿀까요? 한 번 더 누르기";return}
      ok.disabled=true;m.textContent="바꾸는 중…";
      b.naru.mutate("game:changeNick",{token:b.token,nick:n}).then(function(r){
        b.player.nick=r.nick;tickets=r.tickets;b.player.nick_tickets=r.tickets;try{localStorage.setItem("nick",r.nick)}catch(e){}
        if(pn)pn.value=r.nick;var pk=$("#pnick");if(pk)pk.textContent=r.nick;showTickets();ov.remove();
      },function(e){ok.disabled=false;ok.textContent="변경권 1장 쓰고 바꾸기";delete ok.dataset.confirm;m.textContent=(e&&e.message)||"바꾸지 못했어요."});
    };
  };
}
(function wait(){if(window.__LIBIDO_BOOT&&document.getElementById("pm"))return game();if(window.__LIBIDO_READY&&window.__LIBIDO_READY.then){window.__LIBIDO_READY.then(function(){setTimeout(wait,50)},function(){});return}setTimeout(wait,300)})();

return {defaults:defaults,clean:clean,url:url,face:faceUrl,frames:frames,editor:editor,bind:bind,open:open,FACES:FACES.map(function(f){return f[0]})};
})();
