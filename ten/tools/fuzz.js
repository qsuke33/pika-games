// でたらめな操作で落ちないか。node fuzz.js slug 種 [en]
const {load}=require('./h.js');const [,,slug,sd,lang]=process.argv;let rs=+sd*991+7;const R=()=>{rs=(Math.imul(rs,1103515245)+12345)>>>0;return rs/4294967296};const slow=[];let ends=0,cards=0,mx=0;
const ls={};if(+sd%2)ls['five-'+slug+'-ranOnce']='1';if(+sd%6)ls['five-'+slug+'-guided']='1';const g=load(slug,{seed:+sd,lang:lang||'ja',ls});const K=g.K;g.K.play(+sd%6?+sd%5+1:1);const seen={};let down=false,x=210,y=400,down2=0;const t0=Date.now();let n=0;
while(Date.now()-t0<22000&&n<60*200){n++;const r=R();if(!down&&r<.1){x=R()*420;y=R()*720;g.down(x,y,sd%3?'touch':'mouse');down=true}else if(down&&r<.05){g.up(x,y,sd%3?'touch':'mouse');down=false}else if(down){x=Math.max(0,Math.min(420,x+(R()-.5)*50));y=Math.max(0,Math.min(720,y+(R()-.5)*50));g.move(x,y,sd%3?'touch':'mouse')}
 if(r>.995)g.key(['x','c','1','2',' ','ArrowLeft','Enter'][Math.floor(R()*7)]);if(r>.99&&r<.993)g.keyup('ArrowLeft');
 if(K.state==='choose'&&K.card.t>.4){cards++;if(down){g.up(x,y);down=false}if(K.card)g.press('opt'+Math.floor(R()*K.card.opts.length))}if(K.state==='end'&&K.res.t>.9){ends++;if(down){g.up(x,y);down=false}g.press(R()<.7?'again':'alt2')}
 if(K.state==='intro'&&K.it>.5&&r<.3){if(down){g.up(x,y);down=false}g.press('go')}if(K.state==='title'&&r<.02){if(down){g.up(x,y);down=false}g.press(r<.01?'start':'st'+(1+Math.floor(R()*5)))}if(r>.9985){if(down){g.up(x,y);down=false}K.openHelp()}seen[K.state+(K.gd?'手本':'')]=1;
 const a=Date.now();g.nodraw=n%7!==0;g.tick();{const q=Date.now()-a;if(q>120)slow.push(n+':'+q)}mx=Math.max(mx,Date.now()-a);const h=g.G.hero||g.G.th||g.G.b;if(h&&(isNaN(h.x)||isNaN(h.y)))throw new Error('NaN')}
console.log(slug,sd,lang||'ja','コマ',n,'終わり',ends,'札',cards,'遅いコマ',slow.join(' '),K.state,'面'+K.sg,Object.keys(seen).join(','))
