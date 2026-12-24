# 残した7本（各10面）の試遊ページを作る：python3 make_pages.py 出力先 写真の場所 [public 版番号]
# public を付けると普通に公開する用（検索に出さない・画面を広く使う・読みこみに版番号）
import os,re,sys,shutil
OUT,SHOT=sys.argv[1:3]; PUB=sys.argv[3:4]==['public']; VER=sys.argv[4] if PUB else ''; HERE=os.path.dirname(os.path.abspath(__file__))
G=[
("trap","地下の罠師","敵を罠から罠へ飛ばして、空中でつなぐ。つなぐほど、威力も金も倍になる。",["罠は自分の指で動かす。敵が乗った瞬間に押す","落とし戸、井戸、油と火。面ごとに使える仕掛けが増える","盾持ちや術師が来て、10面はよろいの王"],"#3a3552","#fff1d6","#e0483e"),
("flood","水攻め","湖の土手を切って溝を掘り、ためた水で敵の陣を押し流す。",["水は、ためるほど強くなる。その間も敵は進む","高台、水門、橋、砂。面ごとに水の通り道が変わる","味方の村に水を入れないこと。10面は城攻め"],"#cfe3a4","#1f3315","#1f78b8"),
("charge","騎馬突撃","描いた線のとおりに騎馬隊が走る。長くまっすぐ走って、敵の列をなぎ倒す。",["白い線になるほど勢いが強い。急に曲がると落ちる","川、弓兵の丘、火の道。地形で走り方が変わる","味方を救い出し、10面は王の軍勢とぶつかる"],"#dcd3a0","#33290f","#c23a24"),
("iai","居合","指を置いて構え、離せば一太刀。だましに耐えて、本物の瞬間だけ斬る。",["本物のしるしは、相手ごとに変わる","槍、二刀、忍び、鎖がま。9種の敵が、違う手で来る","引きつけるほど高得点。10面は月下の剣聖"],"#e9dcc0","#1b181d","#b3261e"),
("sub","闇の潜水艦","音を出すと敵が見える。でも、自分の場所もばれる。暗い海で、先を読んで魚雷を撃つ。",["音を出してすぐ離れると、敵がそこへ集まる","島かげ、機雷、氷、海流を使って近づく","敵の潜水艦とも戦い、10面は空母の艦隊"],"#0f3440","#dffaf4","#d9722a"),
("maw","砂漠の大口","砂の中の怪物になって飛び出し、車も飛行艇も次々に丸のみにする。",["深くもぐるほど、高く飛び出せる","空中でのむと、もう一度はねて連続になる","列車、銛、別の大口。10面は歩く要塞"],"#ecc78a","#3a2208","#4a4fb0"),
("lasso","投げ縄","牛や馬を指でぐるっと囲み、引いて走る向きを曲げ、柵の中へ放りこむ。",["まとめて捕まえるほど倍々。でも重くて縄が切れやすい","まっすぐ引っぱり合わず、横へ引く","羊、どろ豚、牛どろぼう。10面は野牛の王"],"#cfd79a","#2c3014","#b5601c"),
]
for d in ("js","img"): os.makedirs(f"{OUT}/{d}",exist_ok=True)
for f in ["core.js","art.js"]+[g[0]+".js" for g in G]: shutil.copy(f"{HERE}/js/{f}",f"{OUT}/js/")
for g in G:
    for i in (1,2): shutil.copy(f"{SHOT}/{g[0]}-{i}.jpg",f"{OUT}/img/")
def game(s,n):
    return f"""<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<title>{n}</title>
<meta name="claude:search" content="ブラウザで遊べる試作ゲーム「{n}」。スマホは指、パソコンはマウスで遊ぶ。遊び比べページから開く。">
<script>if(location.hash==='#en')document.documentElement.lang='en'</script>
<style>
html,body{{margin:0;height:100%;background:#0e1420;color:#fff;overflow:hidden;overscroll-behavior:none;font-family:system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif;-webkit-text-size-adjust:100%}}
body{{height:100dvh;display:flex;flex-direction:column}}
header{{flex:none;display:flex;align-items:center;gap:8px;padding:3px 8px;font-size:14px;font-weight:700}}
header a,header button{{color:#fff;background:#26324a;border:0;border-radius:9px;font:inherit;padding:0 13px;height:36px;line-height:36px;text-decoration:none;cursor:pointer}}
header span{{flex:1;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
main{{flex:1;min-height:0;display:flex;align-items:center;justify-content:center}}
canvas{{display:block;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}}
</style>
</head>
<body>
<header><a href="index.html">◀ 一覧</a><span>{n}</span><button id="help" type="button">やり方</button><button id="mute" type="button">音 入</button></header>
<main><canvas id="cv" aria-label="{n}"></canvas></main>
<script src="js/core.js"></script>
<script src="js/art.js"></script>
<script src="js/{s}.js"></script>
</body>
</html>
"""
def put(f,t):
    if PUB:
        t=re.sub(r'<meta name="claude:search"[^>]*>','<meta name="robots" content="noindex, nofollow">',t)
        t=re.sub(r'(src="js/[a-z]+\.js)"',rf'\1?v={VER}"',t)
        # 上の帯を細くし、横長の画面では帯を左右のすみに浮かせて、ゲームを上下いっぱいに出す
        t=t.replace("</style>\n</head>\n<body>\n<header><a","""header{padding:0 6px;font-size:13px}header a,header button{height:28px;line-height:28px;border-radius:0 0 8px 8px}
html{height:100dvh;touch-action:none}body{position:fixed;left:0;top:0;right:0}header,header *,main{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}
@media(min-aspect-ratio:1/1){header{position:fixed;inset:0 0 auto 0;padding:8px;pointer-events:none;justify-content:flex-end}header span{display:none}header a{margin-right:auto}header a,header button{pointer-events:auto;height:40px;line-height:40px;border-radius:10px}}
</style>
</head>
<body>
<header><a""")
        t=t.replace("</body>","""<script>(function(){var m=document.querySelector('main');if(m&&document.getElementById('cv')&&window.ResizeObserver)new ResizeObserver(function(){window.dispatchEvent(new Event('resize'))}).observe(m)})()</script>
<script>(function(){ // どこをなぞってもページを動かさない（iPhone）。一覧へのリンクと音のボタンは、押すだけなら効く
var o={passive:false};function no(e){if(e.cancelable)e.preventDefault()}
document.addEventListener('touchmove',no,o);
document.addEventListener('touchstart',function(e){if(!(e.target.closest&&e.target.closest('a,button')))no(e)},o);
document.addEventListener('gesturestart',no,o);
window.addEventListener('scroll',function(){if(window.scrollX||window.scrollY)window.scrollTo(0,0)});
})()</script>
</body>""") if 'id="cv"' in t else t
    open(f"{OUT}/{f}","w").write(t)
for g in G: put(f"{g[0]}.html",game(g[0],g[1]))
sec="".join(f"""<section id="{s}" style="--b:{b};--f:{f};--a:{a}"><div class="in">
<div class="pics"><img src="img/{s}-1.jpg" width="420" height="720" alt="{n}の遊んでいる画面"><img src="img/{s}-2.jpg" width="420" height="720" alt="{n}のもう1つの場面"></div>
<div class="tx"><h2><b>{i}</b>{n}</h2><p class="pitch">{p}</p><ul>{''.join(f'<li>{x}</li>' for x in pts)}</ul><a class="play" href="{s}.html">{n}を遊ぶ</a></div>
</div></section>
""" for i,(s,n,p,pts,b,f,a) in enumerate(G,1))
put("index.html",f"""<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>試作7本・10面版の試遊</title>
<meta name="claude:search" content="ブラウザゲームの試作7本（各10面）のページ。それぞれ写真と短い説明と、遊ぶボタンがある。スマホとパソコンで遊べる。">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Zen+Kaku+Gothic+New:wght@500;700;900&display=swap">
<style>
:root{{color-scheme:light}}*{{box-sizing:border-box;min-width:0}}html{{scroll-behavior:smooth}}
body{{margin:0;background:#101a2c;color:#fff;font:500 16px/1.65 "Zen Kaku Gothic New","Hiragino Sans","Noto Sans JP",system-ui,sans-serif;overflow-x:clip}}
h1,h2{{font-family:"Dela Gothic One","Zen Kaku Gothic New",sans-serif;font-weight:400;line-height:1.15;margin:0}}
.top{{padding:26px 16px 20px;max-width:1120px;margin:0 auto}}h1{{font-size:clamp(30px,7vw,48px)}}.top p{{margin:8px 0 14px;max-width:40em}}
nav{{display:flex;flex-wrap:wrap;gap:8px}}nav a{{color:#101a2c;background:#ffd84a;border-radius:10px;padding:9px 14px;text-decoration:none;font-weight:900;min-height:44px;display:flex;align-items:center}}
section{{background:var(--b);color:var(--f)}}.in{{max-width:1120px;margin:0 auto;padding:28px 16px 32px;display:grid;gap:20px;grid-template-columns:minmax(0,1fr)}}
.pics{{display:flex;gap:12px;justify-content:center}}.pics img{{width:calc(50% - 6px);max-width:290px;height:auto;border-radius:14px;box-shadow:0 10px 26px rgba(0,0,0,.35);display:block}}
h2{{font-size:clamp(30px,8vw,46px);display:flex;align-items:center;gap:12px}}h2 b{{flex:none;width:1.35em;height:1.35em;border-radius:50%;background:var(--a);color:#fff;display:grid;place-items:center;font-weight:400;font-size:.62em}}
.pitch{{font-size:19px;font-weight:700;line-height:1.55;margin:12px 0 10px}}ul{{margin:0 0 20px;padding-left:1.2em}}li{{margin:4px 0}}
.play{{display:flex;align-items:center;justify-content:center;min-height:58px;border-radius:15px;background:var(--a);color:#fff;font-weight:900;font-size:21px;text-decoration:none;box-shadow:0 5px 0 rgba(0,0,0,.28)}}.play:active{{transform:translateY(3px);box-shadow:0 2px 0 rgba(0,0,0,.28)}}a:focus-visible{{outline:3px solid #fff;outline-offset:3px}}
@media(min-width:820px){{.in{{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:44px;align-items:center;padding:48px 24px}}section:nth-of-type(even) .pics{{order:2}}.play{{max-width:360px}}}}
@media(prefers-reduced-motion:reduce){{html{{scroll-behavior:auto}}}}
</style>
</head>
<body>
<header class="top"><h1>試作7本・10面版</h1><p>どれも10面まであります。どの面からでも始められて、新しい物が出る面では、先に動く絵で説明します。スマホは指で、パソコンはマウスで。</p><nav>{''.join(f'<a href="#{g[0]}">{i} {g[1]}</a>' for i,g in enumerate(G,1))}</nav></header>
{sec}</body>
</html>
""")
print("ok",OUT)
