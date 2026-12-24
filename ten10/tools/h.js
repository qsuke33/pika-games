// 画面なしで試作を動かす。load(slug,{seed}) → g
const fs=require('fs'),C=require('/home/user/h10/node_modules/@napi-rs/canvas'),ROOT=process.env.ROOT||'/home/user/pika-games/ten10';exports.C=C;
exports.load=function(slug,opt={}){let seed=opt.seed||1,dseed=9,inDraw=false;const M=Object.create(Math);Object.getOwnPropertyNames(Math).forEach(k=>M[k]=Math[k]);
 M.random=()=>{if(inDraw){dseed=(Math.imul(dseed,1664525)+1013904223)>>>0;return dseed/4294967296}seed=(seed+0x6D2B79F5)>>>0;let t=seed;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296};
 const mk=(w,h)=>{const c=C.createCanvas(w||1,h||1);c.style={};return c};const main=mk(840,1440);main.parentNode={getBoundingClientRect:()=>({left:0,top:0,width:420,height:720})};main.getBoundingClientRect=()=>({left:0,top:0,width:420,height:720});const h={};main.addEventListener=(k,f)=>h[k]=f;main.setPointerCapture=()=>{};
 const el=()=>({textContent:'',addEventListener(){},style:{}}),els={cv:main,mute:el()},dh={};
 const doc={documentElement:{lang:opt.lang||'ja'},getElementById:i=>els[i]||(els[i]=el()),createElement:()=>mk(1,1),addEventListener:(k,f)=>dh[k]=f};
 const ls=Object.assign({},opt.ls),store={getItem:k=>k in ls?ls[k]:null,setItem:(k,v)=>ls[k]=String(v)};let raf=null,now=0;const win={devicePixelRatio:2,addEventListener(){}};win.window=win;
 const src=['core.js','art.js',slug+'.js'].map(f=>fs.readFileSync(ROOT+'/js/'+f,'utf8'));
 new Function('window','document','localStorage','Math','requestAnimationFrame','performance','ImageData',`var K,E,A,L;${src[0]}\n;K=window.K;E=window.E;L=window.L;${src[1]}\n;A=window.A;${src[2]}`)(win,doc,store,M,f=>raf=f,{now:()=>now},C.ImageData);
 const K=win.K,G=K.G;const od=G.draw,oh=G.hud;G.draw=c=>{if(g.nodraw&&G.mode!=='home')return;inDraw=true;try{od.call(G,c)}finally{inDraw=false}};if(oh)G.hud=c=>{if(g.nodraw&&!g.hudOn)return;inDraw=true;try{oh.call(G,c)}finally{inDraw=false}};
 const ev=(x,y,t,id)=>({clientX:x,clientY:y,pointerId:id||1,pointerType:t||'touch',preventDefault(){},type:'x'});
 const g={K,G,ls,main,nodraw:false,tick(dt=1/60){now+=dt*1000;const f=raf;raf=null;f(now)},step(s,cb){const n=Math.round(s*60);for(let i=0;i<n;i++){g.tick();if(cb&&cb(i/60)===false)return false}},
  down(x,y,t){h.pointerdown(ev(x,y,t))},move(x,y,t){h.pointermove(ev(x,y,t))},up(x,y,t){h.pointerup(ev(x,y,t))},tap(x,y){g.down(x,y);g.tick();g.up(x,y);g.tick()},key(k){dh.keydown({key:k,preventDefault(){}})},keyup(k){dh.keyup({key:k})},
  press(id){for(let i=0;i<40&&K.guard>0;i++)g.tick();const b=K.hits.find(b=>b.id===id);if(!b)return false;g.tap(b.x+b.w/2,b.y+b.h/2);return true},
  // 向きで動かす（キーの代わりにスティックを直接）
  steer(x,y){const d=Math.hypot(x,y),s=K.stick;K.down=true;K.mouse=false;K.press=null;s.on=true;if(d<1e-3){s.m=0;return}s.x=x/d;s.y=y/d;s.m=1},
  // n 面を始める（札は自動でとじる）。新登場の札や手本を見たい時は intro:true
  start(n,o){g.tick();if(n){K.sel=n;g.tick()}g.press('start');if(K.state==='intro'&&!(o&&o.intro)){g.step(.5);g.press('go')}},shot(f){const c=C.createCanvas(420,720),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(main,0,0,420,720);fs.writeFileSync(f,c.toBuffer('image/png'));return c},snap(){const c=C.createCanvas(420,720),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(main,0,0,420,720);return c},
  perf(n=60){const t=process.hrtime.bigint();for(let i=0;i<n;i++)g.tick();main.getContext('2d').getImageData(0,0,1,1);return Number(process.hrtime.bigint()-t)/1e6/n}};g.tick();return g};
exports.sheet=function(imgs,f,cols=4){const r=Math.ceil(imgs.length/cols),c=C.createCanvas(420*cols,720*r),x=c.getContext('2d');imgs.forEach((im,i)=>x.drawImage(im,420*(i%cols),720*Math.floor(i/cols)));fs.writeFileSync(f,c.toBuffer('image/png'))};
