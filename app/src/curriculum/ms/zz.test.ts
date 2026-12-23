import { it } from "vitest"; import { engine } from "./engine";
it("x",()=>{ const M:any=engine.InsightLab.models["g6f-living-systems"]; const Z=(...a:any[])=>console.log("Z "+a.join(" "));
 for(const warm of [0,.5,1,2,3,4,5]) for(const rock of [0,2]) {const R=M.mountain({warm,by:2100,climb:60,rock});Z("mt",warm,rock,R[0].N.map(Math.round),"->",R[150].N.map(Math.round),"tree",R[0].tree|0,R[150].tree|0,"line",R[0].line|0,R[150].line|0);}
 for(const c of ["wheat","maize"]) Z(c,[10,12,14,16,18,19,20,22,24,26,28,30,34,40].map(T=>T+":"+Math.round(M.grow({crop:c,T,co2:420,water:1}).yield)+"/"+M.grow({crop:c,T,co2:420,water:1}).ripe).join(" "));
 for(const w of [0,1,2,3,4]) {const Q=M.spring({w,tcue:0}),q=M.spring({w,tcue:.8});Z("sp",w,M.cal(Q.bud),M.cal(Q.cat),Q.gap,Q.chicks.toFixed(1),"warm",q.chicks.toFixed(1),"half",M.spring({w,tcue:.5}).chicks.toFixed(1));}
 for(const sh of [0,.05,.2,.4,.8]) Z("lz",sh,[0,1,2,3,4,6].map(w=>{const d=M.lizardDay({w,shade:sh});return w+":"+d.act.toFixed(1)+"/"+d.hide.toFixed(1)+"/"+d.eggs.toFixed(1)+(d.lost?"L":"")}).join(" "));
 for(const k of ["staghorn","brain"]) for(const weeks of [1,2,3,4,6,10]) {const o=M.reef({w:1,peak:1,weeks,kind:k,adapt:0});Z("rf",k,weeks,o.dmax.toFixed(1),"min",Math.min(...o.rows.map((r:any)=>r.alg)).toFixed(2),"live",o.live.toFixed(2),o.years.toFixed(1));}
 const o=M.reef({w:1,peak:1,weeks:6,kind:"staghorn",adapt:0}); Z("pale",o.rows.find((r:any)=>r.alg<.75).d,"white",o.rows.find((r:any)=>r.alg<.35).d,"half dead",o.rows.find((r:any)=>r.live<.6)?.d);
 for(const who of ["butterfly","beetle","oak","tern"]) for(const rate of [.05,.2,.4]) Z("rg",who,rate,["none","stones","corridor"].map(link=>{const c=M.chase({who,rate,link,carry:false}).rows;return link+":"+(c[100].tot/c[0].tot).toFixed(2)+" lag"+Math.round(c[100].c-c[100].mid)}).join(" "), "at20", (()=>{const c=M.chase({who,rate,link:"none",carry:false}).rows;return Math.round(c[20].c-c[20].mid)+"/"+Math.round(c[20].c-c[0].c)})());
});
