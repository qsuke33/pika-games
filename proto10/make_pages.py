# 試作10本のページと見比べページを作る
import json
G=[
("fold","地図おり紙","地図の帯を折りこんで消し、切れた道をつなぐ","どの帯を消すと、どの道がつながるか","じっくり"),
("lava","溶岩と村","溶岩を水で固めて、堤防と橋を同時に作る","少ない水を、守りと橋のどちらに使うか","ゆったり実時間"),
("balloon","気球ゆうびん","動かせるのは高さだけ。風に乗って4軒に配達","ガスを使わずに回れる順番","ゆったり実時間"),
("demo","ビル解体屋","爆薬の場所と順番だけでビルをたたむ","まっすぐ、低く、鐘を割らずに落とすには","じっくり"),
("rewind","まきもどし工房","1つの時間をもどすと、ほかの物は未来へ進む","動かしたい物ではなく、別の物をもどす","じっくり"),
("thief","怪盗と肖像画","額に入って肖像画のふり。2回目は見やぶられる","どの額を、だれの前で使うか","少しドキドキ"),
("fire","森の消防隊","風の予報を読んで、火の先回りをする","木を切る場所と、水をまく向きとタイミング","じっくり（ターン制）"),
("salvage","深海サルベージ","自分の空気で宝を浮かせて引き上げる","どの宝をあきらめ、どこで浮かせるか","ゆったり実時間"),
("ants","アリの司令官","においの道を描いてアリを動かす","クモが動く前に、道をどう引き直すか","少しいそがしい"),
("magnet","磁石クレーン","切れない磁石を切り替えて、くっつけて飛ばす","左右の重さをつり合わせる順番","手の動きも大事"),
]
SHIM="""<script>try{localStorage.getItem('t')}catch(e){try{var m={};Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)}}})}catch(_){}}if(/[?&]en/.test(location.search))document.documentElement.lang='en'</script>"""
for s,n,*_ in G:
    open(f"{s}.html","w").write(f"""<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{n}（試作）</title>
<meta name="claude:search" content="{n}。見比べページから開く、1面だけのゲーム試作。">
<link rel="stylesheet" href="css/style.css">
{SHIM}
</head>
<body>
<div class="stage"><canvas id="cv" aria-label="{n}"></canvas><div id="ov" hidden></div></div>
<script src="js/engine.js"></script>
<script src="js/art.js"></script>
<script src="js/games/{s}.js"></script>
</body>
</html>
""")
data=json.dumps([dict(s=s,n=n,d=d,k=k,p=p) for s,n,d,k,p in G],ensure_ascii=False)
cards="".join(f'<li><a href="#{s}" class="c"><img src="img/{s}.jpg" alt="{n}の画面" width="360" height="450"><span class="t"><b>{i+1}. {n}</b><span>{d}</span><small>考えどころ：{k}</small><em>{p}</em></span></a></li>' for i,(s,n,d,k,p) in enumerate(G))
open("index.html","w").write(f"""<!DOCTYPE html>
<html lang="ja"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>新作ゲーム試作10本</title>
<meta name="claude:search" content="1面だけ遊べるブラウザゲームの試作10本を、画面写真つきの一覧から選んで遊び比べるページ。地図を折る、溶岩を固める、気球、ビル解体、時間の巻き戻し、怪盗、森の消防、サルベージ、アリ、磁石クレーン。明るい空色の画面。">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=M+PLUS+Rounded+1c:wght@500;800&display=swap" rel="stylesheet">
<style>
:root{{color-scheme:light}}*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:#bfe3f2;color:#16303f;font:16px/1.6 "M PLUS Rounded 1c","Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;font-weight:500}}
header{{background:#1c7fa6;color:#fff;padding:22px 18px 20px}}header div,main{{max-width:1180px;margin:0 auto}}
h1{{margin:0;font-size:clamp(28px,7vw,44px);line-height:1.1;font-weight:800}}header p{{margin:8px 0 0;max-width:34em}}
main{{padding:16px 12px 40px}}ul{{list-style:none;margin:0;padding:0;display:grid;gap:12px;grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(min-width:760px){{ul{{grid-template-columns:repeat(5,minmax(0,1fr));gap:16px}}main{{padding:24px 20px 48px}}}}
.c{{display:flex;flex-direction:column;height:100%;background:#fff;border-radius:16px;overflow:hidden;color:inherit;text-decoration:none;box-shadow:0 3px 0 #8fc3d9}}
.c:hover,.c:focus-visible{{box-shadow:0 0 0 4px #ff8a3d}}.c:focus-visible{{outline:none}}
.c img{{display:block;width:100%;height:auto;aspect-ratio:4/5;object-fit:cover}}.t{{display:flex;flex-direction:column;gap:4px;padding:10px 12px 12px;flex:1}}
.t b{{font-size:17px;line-height:1.3;font-weight:800}}.t span{{font-size:14px;line-height:1.5}}.t small{{font-size:13px;line-height:1.5;color:#46606e}}.t em{{margin-top:auto;padding-top:4px;font-style:normal;font-size:13px;font-weight:800;color:#c2501a}}
#play{{position:fixed;inset:0;display:flex;flex-direction:column;background:#dfe8ee;height:100vh;height:100dvh}}#play[hidden]{{display:none}}
nav{{display:flex;align-items:center;gap:6px;padding:4px 6px;background:#1c7fa6;flex:none}}nav b{{flex:1;text-align:center;color:#fff;font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
nav button{{font:inherit;font-weight:800;font-size:14px;min-height:40px;min-width:44px;padding:0 12px;border:0;border-radius:10px;background:#fff;color:#16506a;cursor:pointer}}nav button:focus-visible{{outline:3px solid #ff8a3d}}
iframe{{flex:1;width:100%;min-height:0;border:0;display:block;background:#dfe8ee}}
</style></head><body>
<div id="list"><header><div><h1>新作ゲーム試作10本</h1><p>どれも1面だけ遊べます。写真をタップすると始まります。</p></div></header>
<main><ul>{cards}</ul></main></div>
<div id="play" hidden><nav><button id="back" type="button">一覧</button><b id="nm"></b><button id="pv" type="button" aria-label="前のゲーム">◀</button><button id="nx" type="button" aria-label="次のゲーム">▶</button></nav><iframe id="f" title="ゲーム"></iframe></div>
<script>
{{const G={data};const $=i=>document.getElementById(i);let cur=-1,y=0;
function show(){{open1(G.findIndex(g=>'#'+g.s===location.hash))}}
function open1(k){{if(k===cur)return;if(cur<0)y=scrollY;cur=k;$('play').hidden=k<0;$('list').hidden=k>=0;if(k<0){{$('f').removeAttribute('src');$('f').src='about:blank';scrollTo(0,y);return}}$('nm').textContent=(k+1)+'. '+G[k].n;$('f').src=G[k].s+'.html'}}
function go(k){{k=(k+G.length)%G.length;open1(k);try{{location.hash=G[k].s}}catch(e){{}}}}
document.querySelectorAll('.c').forEach((a,i)=>a.addEventListener('click',e=>{{e.preventDefault();go(i)}}));
$('back').onclick=()=>{{open1(-1);try{{location.hash='list'}}catch(e){{}}}};$('pv').onclick=()=>go(cur-1);$('nx').onclick=()=>go(cur+1);addEventListener('hashchange',show);show();}}
</script></body></html>
""")
print("ok")
