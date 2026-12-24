// でたらめな操作を流して、エラー・NaN・遅いコマがないか。node fuzz.js slug 種 [en]
const {load}=require('./h.js');const [,,slug,sd,lang]=process.argv;let rs=+sd*991+7;const R=()=>{rs=(Math.imul(rs,1103515245)+12345)>>>0;return rs/4294967296};
const ls={};if(+sd%3)ls['ten-'+slug+'-guided']='1';const g=load(slug,{seed:+sd,lang:lang||'ja',ls}),K=g.K;const ty=sd%2?'touch':'mouse';let down=false,x=210,y=400,n=0,ends=0,slow=0,mx=0;const seen={};const t0=Date.now();
const nan=(o,d)=>{if(d>3||!o||typeof o!=='object')return null;for(const k in o){const v=o[k];if(typeof v==='number'&&v!==v)return k;if(v&&typeof v==='object'&&!v.getContext&&(!Array.isArray(v)||v.length<400)&&!ArrayBuffer.isView(v)){const r=nan(v,d+1);if(r)return k+'.'+r}}return null};
g.start();while(Date.now()-t0<25000&&n<60*400){n++;const r=R();if(!down&&r<.12){x=R()*420;y=R()*720;g.down(x,y,ty);down=true}else if(down&&r<.05){g.up(x,y,ty);down=false}else if(down){x=Math.max(0,Math.min(420,x+(R()-.5)*60));y=Math.max(0,Math.min(720,y+(R()-.5)*60));g.move(x,y,ty)}
if(K.state==='end'&&K.res.t>.8){ends++;if(down){g.up(x,y,ty);down=false}g.press('again')}if(K.state==='title'&&!down)g.press('start');if(r>.9992){if(down){g.up(x,y,ty);down=false}K.openHelp()}
seen[K.state+(K.gd?'手本':'')]=1;g.nodraw=n%8!==0;const a=Date.now();g.tick();const q=Date.now()-a;if(q>150)slow++;mx=Math.max(mx,q);if(n%120===0){const z=nan(g.G,0);if(z)throw new Error('NaN '+z)}}
console.log(slug,sd,lang||'ja','コマ',n,'終わり',ends,'150ms超',slow,'最大',mx,Object.keys(seen).join(','))
