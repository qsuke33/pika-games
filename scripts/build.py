#!/usr/bin/env python3
"""日本語版と英語版のページをまとめて生成する。ゲームを足すときは GAMES に1件追加して実行する。
   python3 scripts/build.py"""
import os, html, time
V = str(int(time.time()))  # キャッシュ対策：更新のたびに変わる

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://qsuke33.github.io/pika-games/"
SITE = {"ja": "PIKA GAMES｜爽快ブラウザゲーム", "en": "PIKA GAMES | Satisfying Browser Games"}
LEAD = {
    "ja": "インストール不要、すぐ遊べる無料のミニゲーム集。ルールはシンプル、遊ぶと気持ちいい。スマホでもパソコンでも遊べます。",
    "en": "Free mini games you can play instantly — no install needed. Simple rules, very satisfying. Works on phones and computers.",
}
GAMES = [
    ("chain", "💥", {"ja": "連鎖バースト", "en": "Chain Burst"},
     {"ja": "3回のタップで連鎖スタート。十字はビーム、星は星形、輪は大きく広がる！ 形ごとに爆発が変わる。", "en": "Three taps to start chains. Crosses fire beams, stars burst into stars, rings spread wide — every shape blasts differently!"}),
    ("dash", "🏃", {"ja": "タップダッシュ", "en": "Tap Dash"},
     {"ja": "タップでジャンプ。草原から宇宙まで、景色も障害物も変わる！ アイテムを使ってゴールへ。", "en": "Tap to jump. From meadows to outer space, scenery and obstacles keep changing! Grab items and reach the goal."}),
    ("brick", "🧱", {"ja": "ブロッククラッシュ", "en": "Brick Crush"},
     {"ja": "玉が3倍、貫通ファイア、レーザーなどのアイテムでブロックを一気に砕く。ステージごとに形が変わる！", "en": "Triple balls, fireballs, lasers and more — smash bricks by the dozen. New shapes every stage!"}),
    ("slash", "⚔️", {"ja": "図形スラッシュ", "en": "Shape Slash"},
     {"ja": "なぞって切る！ まとめて切るとコンボ。雷やスローなど光るアイテムも切ってパワーアップ！", "en": "Swipe to slice! Cut many at once for combos. Slice glowing items for lightning, slow-mo and more!"}),
    ("coin", "🪙", {"ja": "コインラッシュ", "en": "Coin Rush"},
     {"ja": "財布でお金をキャッチ。お札も降ってくる！ コンボ25でフィーバー。請求書や氷に注意。", "en": "Catch money with your wallet — bills too! A 25 combo starts FEVER. Watch out for invoices and ice."}),
    ("stack", "🏗️", {"ja": "タワースタック", "en": "Tower Stack"},
     {"ja": "動くブロックをタップで落として積み上げる。ぴったり重ねて PERFECT！ 空の上まで積み上げよう。", "en": "Tap to drop sliding blocks and build a tower. Line them up for PERFECT — stack all the way to space!"}),
    ("beat", "🥁", {"ja": "ビートタップ", "en": "Beat Tap"},
     {"ja": "流れてくるノーツを線の上でタップして、クラシックの名曲を演奏しよう！ 長押しや同時押しも登場。", "en": "Tap the notes as they cross the line and play famous classical pieces! Hold and double notes join in later."}),
    ("shooter", "🚀", {"ja": "スターブラスター", "en": "Star Blaster"},
     {"ja": "自動で撃ちまくる宇宙シューティング。敵を倒してボスに挑め！ 指で機体が隠れない操作。", "en": "An auto-firing space shooter. Blast the waves and take on the boss! Controls that never hide your ship."}),
    ("hole", "🕳️", {"ja": "すいこみホール", "en": "Gulp Hole"},
     {"ja": "穴を動かして、ものの上で少し止まると吸いこめる。大きくなれば車も家もお城も丸のみ！ 町・海辺・遊園地・空港…大都会まで10ステージ。コンボでパワーアップ、爆弾に注意。", "en": "Move the hole and pause over things to swallow them. Grow big enough to gulp cars, houses, even a castle! Town, beach, theme park, airport… 10 stages up to the big city. Combos power you up — watch out for bombs."}),
    ("crowd", "🧟", {"ja": "ぞろぞろゾンビ", "en": "Zombie Horde"},
     {"ja": "こっちがゾンビ、敵は人間のタワーディフェンス。墓穴にゾンビを置いて、巣へ攻めてくる討伐隊を迎え撃て！ 力・速・酸の三すくみでゾンビを使い分け、かみ殺した人間を仲間に。住宅街から軍の検問所まで5ステージ。", "en": "A tower defense where you are the zombies. Place zombies in graves and ambush the human squads marching on your nest! Use the STR, SPD and ACID matchups, and turn the fallen into your horde. 5 stages, from the suburbs to an army checkpoint."}),
    ("press", "🔨", {"ja": "ペシャンコ工場", "en": "Scrap Squash"},
     {"ja": "流れてくるスクラップをタップでプレス！ つぶした材料のブロックで、ロボットから要塞ロボまで10ステージ。逆走ベルトや？箱にも注意。", "en": "Tap to crush the scrap on the belt! Build 10 machines, from a robot to a fortress bot. Watch for bombs and reversing belts."}),
    ("loop", "🔁", {"ja": "ジブンリレー", "en": "Self Relay"},
     {"ja": "数秒のループをくり返し、前の回の「過去の自分」と協力するパズル。過去の自分にスイッチを踏ませて、今の自分が宝石へ。レーザーやワープも登場する全15ステージ。", "en": "A puzzle where you team up with your past selves. Each loop replays your earlier moves — let a past you hold the switch while the present you grabs the gem. Lasers and warps join in over 15 stages."}),
    ("season", "🍂", {"ja": "きせつスイッチ", "en": "Season Switch"},
     {"ja": "ハリネズミのコロは自分で歩く。季節を切りかえて池を凍らせ、つたを伸ばし、落ち葉やキノコで道を作って巣穴まで導こう。全15ステージ。", "en": "Koro the hedgehog walks on its own. Switch the seasons to freeze ponds, grow vines and pile up leaves and mushrooms to guide it home. 15 stages."}),
    ("fort", "🏰", {"ja": "砦くずし", "en": "Fort Breaker"},
     {"ja": "たいまつや火薬を外から落とし、連鎖で砦を丸ごと崩す。木は燃え、油は流れ、雷は鉄と水を伝う。沼のガスや結界石も出てくる全5ステージ。砦は毎回ちがう形。", "en": "Drop torches and powder from above and let the chain bring the whole fort down. Wood burns, oil runs, lightning travels through iron and water. 5 stages, with swamp gas and ward stones, and a new fort every time."}),
    ("loot", "🗝️", {"ja": "地下の拾い屋", "en": "Cellar Scavenger"},
     {"ja": "なぞって歩けば、攻撃は自動。落ちた武器で強くなり、いちばん下の大物を倒そう。途中で帰れば品は残り、倒れたら全部なくなる。全5ステージ。", "en": "Drag to walk and you attack on your own. Grow stronger with the weapons you find and beat the boss at the bottom. Go home early to keep your loot, or fall and lose it all. 5 stages."}),
    ("night", "🌙", {"ja": "夜の盗賊", "en": "Night Raiders"},
     {"ja": "馬車から盗むほど袋が重くなり、足が遅くなる。しげみに隠れ、衛兵はうしろからゴツン。番犬や見張り塔をかわし、最後は王冠をねらう全5ステージ。", "en": "The more you steal from the coaches, the slower you run. Hide in bushes and bonk guards from behind. Slip past watchdogs and towers, then go for the crown. 5 stages."}),
    ("nest", "🐜", {"ja": "虫の巣戦争", "en": "Nest Wars"},
     {"ja": "線を引けば、虫の大群がそのとおりに進む。敵の巣を全部うばえば勝ち。アリ・カブト・ハチの三すくみ、クモの巣や砲台も出てくる全5ステージ。", "en": "Draw a line and the swarm follows it. Take every enemy nest to win. Ants, beetles and wasps beat one another in turn, and webs and turrets get in the way. 5 stages."}),
    ("bounce", "🎯", {"ja": "跳ねる弾丸", "en": "Bouncing Bullet"},
     {"ja": "壁や岩に跳ね返して、1発で何人も倒す。跳ねる線は撃つ前に見えるので、じっくりねらえる。火薬樽、盾の男、弾が分かれる水晶も出てくる全5ステージ。", "en": "Bank one bullet off walls and rocks to take down as many as you can. You see the bounces before you fire, so take your time. 5 stages, with powder kegs, shieldmen and crystals that split the bullet."}),
    ("trap", "🪤", {"ja": "地下の罠師", "en": "Trap Master"},
     {"ja": "敵を罠から罠へ飛ばして、空中でつなぐアクション。敵が乗った瞬間にバネ床や斧の罠を押して、宝を守ろう。つなぐほど、威力も金も倍になる。落とし戸、井戸、油と火などのしかけがふえて、最後は鋼のよろい王が来る全10面。", "en": "Launch raiders from trap to trap and keep them in the air. Trigger spring floors and swinging axes the moment an enemy steps on them, and guard the treasure. Every link doubles your damage and gold. Trapdoors, a deep well, oil and fire join in before the Iron King arrives. 10 stages."}),
    ("flood", "🌊", {"ja": "水攻め", "en": "Flood Siege"},
     {"ja": "湖の土手を切って溝を掘り、ためた水で敵の陣を押し流すパズル。水はためるほど強くなるけれど、その間も敵は進む。味方の村はぬらさないように。水門、橋、かわいた砂、大雨も出てくる全10面。", "en": "Cut the lake bank, dig a channel and wash the enemy camps away. The longer you hold the water back, the harder it hits, but the enemy keeps marching. Keep your own village dry. Stone gates, bridges, dry sand and a rainstorm change the way over 10 stages."}),
    ("charge", "🐎", {"ja": "騎馬突撃", "en": "Cavalry Charge"},
     {"ja": "描いた線のとおりに騎馬隊が走るアクション。長くまっすぐ走って勢いをつけ、敵の列をなぎ倒そう。森、川と橋、丘の弓兵、火と風。地形で走り方が変わる。味方の救出もある全10面。", "en": "Your riders follow the line you draw. Run long and straight to build speed, then smash through the enemy ranks. Forests, a river, archers on a hill, and fire and wind change how you ride, and one stage is a rescue in the snow. 10 stages."}),
    ("iai", "🗡️", {"ja": "居合", "en": "Iai"},
     {"ja": "指を置いて構え、離せば一太刀。だましの動きに耐えて、本物の瞬間だけ斬る、墨絵のタイミングゲーム。引きつけるほど高得点。二刀、槍、左右の忍び、鎖がまと、相手ごとに手が変わる全10面。", "en": "Hold to get ready, release to strike. Ignore the tricks and cut only at the real moment in this ink-painting timing game. The closer you let him come, the higher the score. Twin swords, a spear, paired shadows and a chain and sickle: every foe fights differently. 10 stages."}),
    ("sub", "⚓", {"ja": "闇の潜水艦", "en": "Silent Depths"},
     {"ja": "音を出すと敵の船が見える。でも、自分の場所もばれる。暗い海で先を読み、魚雷を撃つゲーム。島かげ、機雷、海流、氷山を使って近づこう。最後は空母のいる大艦隊が相手の全10面。", "en": "A ping shows the enemy ships, and gives you away too. Read the dark sea ahead and fire your torpedoes. Use islands, mines, currents and icebergs to get close. The last stage is an armada with a carrier. 10 stages."}),
    ("maw", "🐛", {"ja": "砂漠の大口", "en": "Desert Maw"},
     {"ja": "砂の中の怪物になって飛び出し、車も飛行艇も丸のみにする爽快アクション。深くもぐるほど高く飛び出せて、空中でのむと連続になる。長い列車、銛の車、もう1匹の大口、最後は歩く要塞。全10面。", "en": "Be the monster under the sand: burst out and swallow trucks and airships whole. The deeper you dive, the higher you leap, and eating in midair keeps the chain going. Long trains, harpoon trucks, a rival maw and a walking fortress wait over 10 stages."}),
    ("lasso", "🐂", {"ja": "投げ縄", "en": "Lasso"},
     {"ja": "牛や馬を指でぐるっと囲み、引いて走る向きを曲げ、柵の中へ放りこむアクション。まとめて捕まえるほど高得点。羊の群れ、暴れ牛、どろんこ豚、牛どろぼうも出てくる全10面。", "en": "Circle cattle and horses with your finger, pull to turn them, and fling them into the pen. The more you catch at once, the higher the score. Sheep, wild bulls, muddy pigs and moonlight rustlers turn up over 10 stages."}),
]
# js/core.js で動くゲーム（得点・面・ベストはゲームの画面の中に出る）。ほかは js/engine.js
CORE = {"fort", "loot", "night", "nest", "bounce"}
# js/core10.js で動くゲーム（全10ステージ。面えらびと、新しい物の動く絵の札つき）
CORE10 = {"trap", "flood", "charge", "iai", "sub", "maw", "lasso"}
BEACON = '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token": "5acc8ae70fee4fbda4fb04f641d2e52f"}\'></script>'
e = html.escape

def url(lang, slug=""):
    return BASE + ("en/" if lang == "en" else "") + (slug + "/" if slug else "")

def head(lang, title, desc, slug, prefix):
    alts = "".join(f'<link rel="alternate" hreflang="{l}" href="{url(l, slug)}">' for l in ("ja", "en"))
    return f"""<!DOCTYPE html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url(lang, slug)}">{alts}<link rel="alternate" hreflang="x-default" href="{url('ja', slug)}">
<meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="{url(lang, slug)}">
<meta name="twitter:card" content="summary">
<meta name="theme-color" content="#0e0b1f">
<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>💥</text></svg>">
<link rel="stylesheet" href="{prefix}css/style.css?v={V}">
</head>
"""

def langsw(lang, slug, prefix):
    # prefix = サイトのルートへの相対パス
    ja = prefix + (slug + "/" if slug else "")
    en = prefix + "en/" + (slug + "/" if slug else "")
    a = '<strong>日本語</strong>' if lang == "ja" else f'<a href="{ja}" hreflang="ja">日本語</a>'
    b = '<strong>English</strong>' if lang == "en" else f'<a href="{en}" hreflang="en">English</a>'
    return f'<span class="lang">{a}{b}</span>'

def write(path, s):
    full = os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w", encoding="utf-8") as f:
        f.write(s)

for lang in ("ja", "en"):
    lp = "" if lang == "ja" else "en/"
    prefix = "" if lang == "ja" else "../"
    cards = "".join(
        f'<li><a href="{slug}/"><span class="em">{em}</span><strong>{e(n[lang])}</strong><span class="d">{e(d[lang])}</span><span class="play">{"あそぶ" if lang == "ja" else "PLAY"}</span></a></li>'
        for slug, em, n, d in GAMES)
    foot = ("ベスト記録と音の設定はこの端末の中だけに保存され、どこにも送信しません。" if lang == "ja"
            else "Best scores and sound settings are saved only on this device and never sent anywhere.")
    write(lp + "index.html", head(lang, SITE[lang], LEAD[lang], "", prefix) + f"""<body>
<main class="top">
  <div class="top-head"><h1 class="logo">PIKA GAMES</h1>{langsw(lang, "", prefix)}</div>
  <p class="lead">{e(LEAD[lang])}</p>
  <ul class="games">{cards}</ul>
  <p class="foot">{foot}<br>&copy; PIKA GAMES</p>
</main>
{BEACON}
</body>
</html>
""")
    for slug, em, n, d in GAMES:
        gp = "../" + prefix
        title = f"{n[lang]}｜PIKA GAMES" if lang == "ja" else f"{n[lang]} | PIKA GAMES"
        desc = d[lang] + (" 無料・登録不要、ブラウザですぐ遊べます。" if lang == "ja" else " Free, no sign-up — play right in your browser.")
        if slug in CORE or slug in CORE10:
            write(lp + slug + "/index.html", head(lang, title, desc, slug, gp) + f"""<body class="game-body fix">
<header class="bar">
  <a class="home" href="../" aria-label="{'ゲーム一覧へ' if lang == 'ja' else 'All games'}">◀ PIKA</a>
  <span class="ttl">{em} {e(n[lang])}</span>
  <button id="help" type="button">{'？ やり方' if lang == 'ja' else '? Help'}</button>
  <button id="mute" type="button">{'音 入' if lang == 'ja' else 'Sound on'}</button>
  {langsw(lang, slug, gp)}
</header>
<div class="stage"><canvas id="cv" aria-label="{e(n[lang])}"></canvas></div>
<script src="{gp}js/{'core10' if slug in CORE10 else 'core'}.js?v={V}"></script>
<script src="{gp}js/art.js?v={V}"></script>
<script src="{gp}js/games/{slug}.js?v={V}"></script>
<script src="{gp}js/hold.js?v={V}"></script>
{BEACON}
</body>
</html>
""")
            continue
        write(lp + slug + "/index.html", head(lang, title, desc, slug, gp) + f"""<body class="game-body">
<header class="bar">
  <a class="home" href="../" aria-label="{'ゲーム一覧へ' if lang == 'ja' else 'All games'}">◀ PIKA</a>
  <span class="ttl">{em} {e(n[lang])}</span>
  <span class="sc"><small>{'スコア' if lang == 'ja' else 'SCORE'}</small><span id="score">0</span></span>
  <span class="sc"><small>{'ベスト' if lang == 'ja' else 'BEST'}</small><span id="best">0</span></span>
  <button id="mute" type="button">🔊</button>
  {langsw(lang, slug, gp)}
</header>
<div class="stage"><canvas id="cv" aria-label="{e(n[lang])}"></canvas><div id="ov" hidden></div></div>
<script src="{gp}js/engine.js?v={V}"></script>
<script src="{gp}js/art.js?v={V}"></script>
<script src="{gp}js/games/{slug}.js?v={V}"></script>
{BEACON}
</body>
</html>
""")

urls = [url(l, s) for l in ("ja", "en") for s in [""] + [g[0] for g in GAMES]]
write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
      + "".join(f"  <url><loc>{u}</loc></url>\n" for u in urls) + "</urlset>\n")
print("built", len(urls), "pages")
