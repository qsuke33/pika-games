/* 品物・力・伝説・技・敵・階の表。ここに足せば、ゲームに出るようになる（文字は L('日本語','English')）。
   階を 4 階より下へのばす時：FLOORS に1行足す（敵の強さは階の数から自動で決まる）。 */
(function () {
  'use strict';
  var D = window.D = {};
  D.RC = ['#8d95a3', '#3f8cff', '#e0a800', '#ff6a1a']; D.RN = [L('ふつう', 'Common'), L('魔法', 'Magic'), L('希少', 'Rare'), L('伝説', 'Legendary')];
  D.RM = [1, 1.2, 1.42, 1.7]; D.CAP = [5, 4, 4, 4]; // 力の穴の数。ふつうの品は弱いが穴が多く、育てる土台になる
  D.SLOTS = ['w', 's', 'h', 'a', 'g', 'b', 'n', 'r1', 'r2'];
  D.SN = { w: L('武器', 'Weapon'), s: L('盾', 'Shield'), h: L('兜', 'Helm'), a: L('鎧', 'Armor'), g: L('手袋', 'Gloves'), b: L('靴', 'Boots'), n: L('首飾り', 'Amulet'), r: L('指輪', 'Ring'), r1: L('指輪', 'Ring'), r2: L('指輪', 'Ring') };

  /* ---- 武器 12種。d=1発の重さ cd=間 r=とどく距離 fam=系統（m 近く / b 飛び道具 / s 魔法） ---- */
  D.WT = {
    sword: { n: L('剣', 'Sword'), fam: 'm', d: 12, cd: 0.42, r: 62, arc: 2.3, kb: 110, t: L('前を大きくなぎ払う', 'Wide sweep in front') },
    hammer: { n: L('大槌', 'Hammer'), fam: 'm', d: 33, cd: 0.98, r: 64, aoe: 50, kb: 330, t: L('重い一撃。まわりも吹き飛ぶ', 'Slow, heavy, knocks all back') },
    dagger: { n: L('短剣', 'Dagger'), fam: 'm', d: 6.6, cd: 0.17, r: 50, arc: 1.3, kb: 30, crit: 0.18, t: L('とても速い。会心が出やすい', 'Very fast, crits often') },
    spear: { n: L('槍', 'Spear'), fam: 'm', d: 15, cd: 0.5, r: 102, line: 15, kb: 90, t: L('遠くまで一直線に貫く', 'Pierces a long line') },
    scythe: { n: L('大鎌', 'Scythe'), fam: 'm', d: 20, cd: 0.76, r: 80, arc: 3.7, kb: -95, t: L('まわりをぐるりと刈り、引き寄せる', 'Reaps all around, pulls foes in') },
    whip: { n: L('鞭', 'Whip'), fam: 'm', d: 13, cd: 0.56, r: 124, line: 13, tip: 1, kb: 60, t: L('先っぽで当てると2倍、よろける', 'Double damage and stun at the tip') },
    flail: { n: L('鎖玉', 'Flail'), fam: 'm', d: 13, cd: 0.3, r: 60, orb: 1, kb: 150, t: L('体のまわりを回り続ける', 'Keeps circling you') },
    bow: { n: L('弓', 'Bow'), fam: 'b', d: 13, cd: 0.62, r: 260, shot: 1, kb: 60, t: L('遠くを射る。止まると2倍速い', 'Long range. Twice as fast standing still') },
    disc: { n: L('戻り輪', 'Ring Blade'), fam: 'b', d: 10, cd: 0.3, r: 185, disc: 1, kb: 40, t: L('飛んで戻る。行きも帰りも切る', 'Flies out and back, cutting both ways') },
    gun: { n: L('火筒', 'Blunderbuss'), fam: 'b', d: 7.2, cd: 1.1, r: 128, pel: 6, kb: 130, t: L('近くへ散弾。近いほど全部当たる', 'Close blast. Closer hits harder') },
    staff: { n: L('長杖', 'Staff'), fam: 's', d: 17, cd: 0.84, r: 205, shot: 2, aoe: 40, kb: 120, t: L('火の玉がはじけて巻きこむ', 'Fireballs burst on impact') },
    rod: { n: L('雷の棒', 'Storm Rod'), fam: 's', d: 10.5, cd: 0.66, r: 150, chain: 3, kb: 20, t: L('雷が敵から敵へ3回とびうつる', 'Lightning leaps to 3 foes') }
  };
  D.FAM = { m: L('剣の道', 'Blade'), b: L('弓の道', 'Hunt'), s: L('魔の道', 'Spell') };
  // 身につける物の土台の守り
  D.AT = { s: { df: 6, blk: 0.1 }, h: { df: 4 }, a: { df: 10 }, g: { df: 3 }, b: { df: 3 }, n: { df: 0 }, r: { df: 0 } };
  D.AN = { s: [L('木の盾', 'Wooden Shield'), L('鉄の盾', 'Iron Shield'), L('騎士の盾', 'Knight Shield')], h: [L('革の帽子', 'Leather Cap'), L('鉄の兜', 'Iron Helm'), L('角の兜', 'Horned Helm')], a: [L('革の服', 'Leather Coat'), L('鎖の鎧', 'Chainmail'), L('騎士の鎧', 'Knight Plate')], g: [L('布の手袋', 'Cloth Gloves'), L('革の手袋', 'Leather Gloves'), L('鉄の手袋', 'Iron Gauntlets')], b: [L('わらの靴', 'Straw Shoes'), L('革の靴', 'Leather Boots'), L('鉄の靴', 'Iron Boots')], n: [L('木の首飾り', 'Wooden Amulet'), L('銀の首飾り', 'Silver Amulet'), L('金の首飾り', 'Gold Amulet')], r: [L('銅の指輪', 'Copper Ring'), L('銀の指輪', 'Silver Ring'), L('金の指輪', 'Gold Ring')] };
  // 希少な品の二つ名
  D.EPI = [['夜鳴き', 'Nightcry'], ['霜柱', 'Frostpillar'], ['火の粉', 'Emberfall'], ['百舌', 'Shrike'], ['うろこ雲', 'Scalecloud'], ['朝もや', 'Dawnmist'], ['石ころ', 'Pebble'], ['大樹', 'Oldtree'], ['逆さ月', 'Turned Moon'], ['千里', 'Farstride'], ['まよい子', 'Stray'], ['雪どけ', 'Thaw'], ['からくり', 'Clockwork'], ['夕立', 'Downpour'], ['ひび割れ', 'Cracked'], ['旅がらす', 'Wayfarer'], ['深井戸', 'Deepwell'], ['こがらし', 'Bitterwind']];

  /* ---- 力（合成で移せる）。s=付く場所 v=[低い,高い] % 付きで表す。d(v)=説明 ---- */
  D.AF = {
    heavy: { s: 'wgr', c: '#ff8a5a', v: [8, 18], n: L('豪腕', 'Might'), d: function (v) { return L('攻撃 +', 'Damage +') + v + '%'; } },
    quick: { s: 'wgr', c: '#8fe3c8', v: [8, 18], n: L('疾風', 'Swift'), d: function (v) { return L('攻撃の速さ +', 'Attack speed +') + v + '%'; } },
    crit: { s: 'whnr', c: '#ffd84a', v: [6, 13], n: L('会心', 'Keen'), d: function (v) { return L('3倍の一撃が出る確率 +', 'Triple-hit chance +') + v + '%'; } },
    big: { s: 'w', c: '#7bd66a', v: [14, 28], n: L('大ぶり', 'Vast'), d: function (v) { return L('とどく範囲 +', 'Reach +') + v + '%'; } },
    burn: { s: 'wn', c: '#ff7a2f', v: [30, 60], n: L('炎', 'Fire'), d: function (v) { return L('当てた敵が燃える（傷の', 'Hits burn for ') + v + L('%）', '% more'); } },
    ice: { s: 'wn', c: '#58c7f3', v: [28, 48], n: L('氷', 'Frost'), d: function (v) { return L('当てた敵が', 'Hits slow by ') + v + L('%のろくなる', '%'); } },
    bolt: { s: 'wn', c: '#c9a2ff', v: [22, 40], n: L('雷', 'Storm'), d: function (v) { return v + L('%で、となりの敵にも雷が走る', '% chance to arc to another foe'); } },
    leech: { s: 'wr', c: '#e0355a', v: [1, 3], n: L('吸血', 'Leech'), u: 1, d: function (v) { return L('敵を倒すと体力 +', 'Heal ') + v + L('', ' per kill'); } },
    boom: { s: 'w', c: '#ff9d2e', v: [60, 110], n: L('爆発', 'Blast'), d: function (v) { return L('倒した敵がはじける（威力', 'Slain foes explode (') + v + L('%）', '%)'); } },
    exec: { s: 'wg', c: '#d8443a', v: [35, 70], n: L('とどめ', 'Finisher'), d: function (v) { return L('弱った敵への攻撃 +', 'vs weak foes +') + v + '%'; } },
    first: { s: 'wh', c: '#f0b429', v: [40, 80], n: L('先手', 'Opener'), d: function (v) { return L('無傷の敵への攻撃 +', 'vs unhurt foes +') + v + '%'; } },
    crowd: { s: 'wa', c: '#e07bff', v: [5, 9], n: L('乱戦', 'Brawler'), d: function (v) { return L('近くの敵1体ごとに攻撃 +', 'Damage per nearby foe +') + v + '%'; } },
    undead: { s: 'wn', c: '#e9e2cf', v: [35, 65], n: L('骨くだき', 'Bonebreaker'), d: function (v) { return L('骨と霊への攻撃 +', 'vs bones and ghosts +') + v + '%'; } },
    wall: { s: 'wgs', c: '#b9a58f', v: [60, 120], n: L('壁打ち', 'Wallbang'), d: function (v) { return L('敵が壁にぶつかると大きな傷（', 'Foes hitting walls take ') + v + L('%）', '%'); } },
    hp: { s: 'shabnr', c: '#ff6b7c', v: [10, 20], n: L('体力', 'Vigor'), u: 1, il: 0.18, d: function (v) { return L('体力の上限 +', 'Max HP +') + v; } },
    def: { s: 'shagb', c: '#a9b4c2', v: [15, 35], n: L('固い', 'Sturdy'), d: function (v) { return L('この品の守り +', 'This item\'s armor +') + v + '%'; } },
    thorn: { s: 'sag', c: '#7bd66a', v: [70, 130], n: L('とげ', 'Thorns'), d: function (v) { return L('ぶつかった敵に傷を返す（', 'Hurts foes that touch you (') + v + L('%）', '%)'); } },
    regen: { s: 'anr', c: '#5fe08a', v: [50, 110], n: L('いやし', 'Mending'), d: function (v) { return L('ひとりでに治る速さ +', 'Natural healing +') + v + '%'; } },
    light: { s: 'bar', c: '#8fe3c8', v: [5, 10], n: L('身軽', 'Nimble'), d: function (v) { return L('足の速さ +', 'Move speed +') + v + '%'; } },
    ward: { s: 'shan', c: '#58c7f3', v: [4, 9], n: L('守り', 'Ward'), d: function (v) { return L('受ける傷 -', 'Damage taken -') + v + '%'; } },
    dodge: { s: 'b', c: '#bfe4ff', v: [15, 28], n: L('とびのき', 'Dodge'), d: function (v) { return L('とびのきの間 -', 'Dodge wait -') + v + '%'; } },
    oil: { s: 'hbr', c: '#ffc94a', v: [15, 30], n: L('灯り上手', 'Lamplight'), d: function (v) { return L('灯りの減り -', 'Lamp oil use -') + v + '%'; } },
    pot: { s: 'gan', c: '#ff9ad0', v: [25, 50], n: L('薬上手', 'Alchemy'), d: function (v) { return L('薬の効き目 +', 'Potion power +') + v + '%'; } },
    gold: { s: 'gnr', c: '#ffd84a', v: [30, 60], n: L('金運', 'Greed'), d: function (v) { return L('拾う金貨 +', 'Gold found +') + v + '%'; } },
    luck: { s: 'hnr', c: '#e0a800', v: [12, 25], n: L('幸運', 'Luck'), d: function (v) { return L('良い品の出やすさ +', 'Better drops +') + v + '%'; } },
    cd: { s: 'hnr', c: '#6fb4ff', v: [6, 12], n: L('冴え', 'Focus'), d: function (v) { return L('技の待ち時間 -', 'Skill wait -') + v + '%'; } },
    skill: { s: 'hgnr', c: '#b98cff', v: [12, 25], n: L('技の力', 'Arcana'), d: function (v) { return L('技の威力 +', 'Skill power +') + v + '%'; } },
    blk: { s: 's', c: '#cfd8e2', v: [5, 10], n: L('受け', 'Parry'), d: function (v) { return L('盾で防ぐ確率 +', 'Block chance +') + v + '%'; } },
    proj: { s: 'shb', c: '#d9c08a', v: [25, 45], n: L('矢よけ', 'Deflect'), d: function (v) { return L('飛んでくる物の傷 -', 'Projectile damage -') + v + '%'; } },
    xp: { s: 'hn', c: '#9fe8ff', v: [12, 25], n: L('学び', 'Insight'), d: function (v) { return L('もらえる経験 +', 'Experience +') + v + '%'; } }
  };
  // いわくつき：とても強いが、困ったことが起きる。鍛冶屋か「清めの巻」で消せる
  D.TN = {
    oil: { n: L('油食い', 'Oil-hungry'), d: L('灯りが早く減る', 'Lamp burns faster') }, frail: { n: L('もろい', 'Frail'), d: L('受ける傷 +30%', 'You take +30% damage') },
    loud: { n: L('さわがしい', 'Noisy'), d: L('寝ている敵がすぐ起きる', 'Sleeping foes wake at once') }, lead: { n: L('おもい', 'Leaden'), d: L('足の速さ -12%', 'Move speed -12%') }, thirst: { n: L('血を好む', 'Bloodthirsty'), d: L('ひとりでに治らなくなる', 'No natural healing') }
  };

  /* ---- 伝説 46種。s=場所 ty=武器の種類。動きは combat.js / run.js の P.L.<名前> ---- */
  D.LG = {
    moon: { s: 'w', ty: 'sword', n: L('月影の剣', 'Moonshade'), d: L('ふるたびに、刃の波が飛ぶ', 'Every swing throws a blade wave') },
    fifth: { s: 'w', ty: 'sword', n: L('五つ数え', 'Count of Five'), d: L('5回に1回、まわり全部を2倍で斬る', 'Every 5th swing hits all around for double') },
    quake: { s: 'w', ty: 'hammer', n: L('大地鳴らし', 'Earthcaller'), d: L('一撃のあと、大きな地割れが広がる', 'A second, larger shockwave follows') },
    anvil: { s: 'w', ty: 'hammer', n: L('落雷の槌', 'Thunderhead'), d: L('たたいた所に、雷が3回落ちる', 'Lightning strikes the spot 3 times') },
    thou: { s: 'w', ty: 'dagger', n: L('千鳥', 'Thousand Birds'), d: L('近くの敵3体も同時に刺す', 'Also stabs 3 nearby foes') },
    shade: { s: 'w', ty: 'dagger', n: L('影ぬい', 'Shadowstitch'), d: L('とびのくと敵の後ろに出る。次の3回は必ず会心', 'Dodge appears behind a foe. Next 3 hits crit') },
    fang: { s: 'w', ty: 'spear', n: L('竜の牙', 'Dragon Fang'), d: L('突いた敵から、雷が走る', 'Lightning leaps from every foe you pierce') },
    gale: { s: 'w', ty: 'spear', n: L('風穴', 'Windhole'), d: L('突きが風になり、部屋の端まで貫く', 'Thrusts fly on as wind across the room') },
    reap: { s: 'w', ty: 'scythe', n: L('刈り入れ時', 'Harvest'), d: L('倒すたびに鎌が大きくなる。傷を受けると戻る', 'Grows with each kill, resets when you are hurt') },
    soul: { s: 'w', ty: 'scythe', n: L('魂送り', 'Soulsender'), d: L('倒した敵の魂が、ほかの敵へ飛んでいく', 'Souls of the slain hunt other foes') },
    brier: { s: 'w', ty: 'whip', n: L('いばらの尾', 'Briartail'), d: L('先っぽで当てると、はじけて巻きこむ', 'Tip hits burst in an explosion') },
    snake: { s: 'w', ty: 'whip', n: L('へび使い', 'Snakecharmer'), d: L('当てた敵を引き寄せて、動けなくする', 'Yanks foes to you and stuns them') },
    twin: { s: 'w', ty: 'flail', n: L('双子星', 'Twin Stars'), d: L('玉が2つになり、近くと遠くを回る', 'Two balls: one circles close, one wide') },
    comet: { s: 'w', ty: 'flail', n: L('ほうき星', 'Comet'), d: L('玉の通った所が燃える', 'The ball leaves a burning trail') },
    swallow: { s: 'w', ty: 'bow', n: L('雨つばめ', 'Rainswallow'), d: L('3本の矢が、敵を貫く', 'Three piercing arrows') },
    bank: { s: 'w', ty: 'bow', n: L('返し矢', 'Ricochet'), d: L('矢が、敵と壁で3回はね返る', 'Arrows bounce 3 times off foes and walls') },
    moons: { s: 'w', ty: 'disc', n: L('重ね三日月', 'Double Crescent'), d: L('輪を2枚投げる', 'Throws two rings') },
    linger: { s: 'w', ty: 'disc', n: L('居すわり輪', 'Lingering Ring'), d: L('敵に当たるとその場にとどまり、けずり続ける', 'Hovers on the first foe it hits, grinding away') },
    breath: { s: 'w', ty: 'gun', n: L('竜の息', 'Dragon Breath'), d: L('撃った先の床が燃える', 'Sets the ground ahead on fire') },
    recoil: { s: 'w', ty: 'gun', n: L('反動砲', 'Recoil'), d: L('撃つと後ろへ飛び、元の場所に爆弾を残す', 'Kicks you back, leaving a bomb behind') },
    volcano: { s: 'w', ty: 'staff', n: L('火の山', 'Volcano'), d: L('はじけた火の玉が、4つに散る', 'Bursts split into four') },
    glacier: { s: 'w', ty: 'staff', n: L('氷の河', 'Glacier'), d: L('氷の玉になり、3回当てると凍りつく', 'Ice balls. Three hits freeze solid') },
    cloud: { s: 'w', ty: 'rod', n: L('雷雲よび', 'Cloudcaller'), d: L('6回ごとに、敵を追う雷雲を呼ぶ', 'Every 6th zap calls a hunting storm cloud') },
    magnet: { s: 'w', ty: 'rod', n: L('磁石の棒', 'Lodestone'), d: L('雷が当たった敵どうしが、引き合う', 'Zapped foes are pulled together') },
    mirror: { s: 's', n: L('鏡の盾', 'Mirror Shield'), d: L('盾で防いだ矢や毒を、はね返す', 'Blocked projectiles fly back') },
    bite: { s: 's', n: L('かみつき盾', 'Biting Shield'), d: L('盾で防ぐと、まわりの敵を吹き飛ばす', 'Blocking blasts foes away') },
    seer: { s: 'h', n: L('見通しの兜', 'Seer Helm'), d: L('降りた時、階の地図が全部見える', 'Reveals the whole floor on arrival') },
    fury: { s: 'h', n: L('怒りの角', 'Horns of Fury'), d: L('体力が減るほど、攻撃が速い（最大+70%）', 'Attack faster as HP drops (up to +70%)') },
    phoenix: { s: 'a', n: L('火の鳥の衣', 'Firebird Coat'), d: L('1つの階で1回だけ、倒れても炎とともに立ち上がる', 'Once per floor, rise again in flames') },
    spikes: { s: 'a', n: L('はりねずみ', 'Hedgehog'), d: L('傷を受けると、8方向へ針が飛ぶ', 'Spines fly out when you are hurt') },
    still: { s: 'a', n: L('岩かくれ', 'Stoneveil'), d: L('1秒止まると姿が消え、次の一撃が4倍', 'Stand still 1s to vanish. Next hit ×4') },
    haste: { s: 'g', n: L('早業', 'Quickhands'), d: L('続けて当てるほど速くなる（最大+60%）', 'Speeds up with each hit (up to +60%)') },
    pitch: { s: 'g', n: L('投げ名人', 'Pitcher'), d: L('投げた物の威力2倍。半分の確率で、なくならない', 'Throws hit twice as hard, half are not used up') },
    stones: { s: 'g', n: L('石投げ', 'Stone Thrower'), d: L('勝手に、近くの敵へ石を投げ続ける', 'Keeps tossing stones at nearby foes') },
    trail: { s: 'b', n: L('火走り', 'Firewalker'), d: L('歩いた跡が燃える', 'Your footsteps burn') },
    twice: { s: 'b', n: L('二段とび', 'Doublestep'), d: L('とびのきを、続けて2回できる', 'Dodge twice in a row') },
    gust: { s: 'b', n: L('つむじ風', 'Whirlwind'), d: L('とびのきでぶつかった敵を、吹き飛ばす', 'Dodging through foes sends them flying') },
    sand: { s: 'n', n: L('砂時計', 'Hourglass'), d: L('体力が3割を切ると、まわりの時間が3秒止まる（20秒に1回）', 'Below 30% HP, foes freeze 3s (every 20s)') },
    gulp: { s: 'n', n: L('大食い', 'Glutton'), d: L('どんな薬を飲んでも、体力が3割戻る', 'Any potion also heals 30%') },
    heart: { s: 'n', n: L('水晶の心臓', 'Crystal Heart'), d: L('敵を倒すと、技の待ち時間が1秒へる', 'Kills cut skill waits by 1s') },
    greed: { s: 'r', n: L('欲ばり', 'Miser\'s Ring'), d: L('持っている金貨100枚ごとに、攻撃+4%（最大+60%）', '+4% damage per 100 gold carried (max +60%)') },
    echo: { s: 'r', n: L('こだま', 'Echo'), d: L('技が、3回に1回もう一度出る', 'One in three skills repeats') },
    vamp: { s: 'r', n: L('夜の客', 'Night Guest'), d: L('与えた傷の4%を吸う。ひとりでには治らない', 'Drain 4% of damage. No natural healing') },
    sixth: { s: 'r', n: L('六人目', 'The Sixth'), d: L('6体倒すごとに、大爆発が起きる', 'Every 6th kill is a huge explosion') },
    buddy: { s: 'r', n: L('相棒', 'Companion'), d: L('光る小さな相棒が、いっしょに戦う', 'A little glowing friend fights beside you') },
    dew: { s: 'r', n: L('朝つゆ', 'Morning Dew'), d: L('はじめて入る部屋ごとに、体力が8%戻る', 'Heal 8% on entering each new room') }
  };

  /* ---- 使う物。w=出やすさ p=値段 u=飲む・読む・ふる時 t=投げた時 ---- */
  D.CT = {
    potion: { n: L('薬', 'Potion'), use: L('飲む', 'Drink') }, scroll: { n: L('巻物', 'Scroll'), use: L('読む', 'Read') }, wand: { n: L('まじない杖', 'Wand'), use: L('ふる', 'Wave') }, jar: { n: L('壺', 'Jar'), use: L('入れる', 'Put in') }
  };
  D.CI = {
    heal: { k: 'potion', w: 26, p: 60, n: L('命の薬', 'Life Potion'), d: L('体力が大きく戻る', 'Restores much HP'), t: L('骨と霊には大ダメージ', 'Burns bones and ghosts') },
    vigor: { k: 'potion', w: 5, p: 160, n: L('大樹の薬', 'Oldtree Potion'), d: L('体力が全部戻り、この探索の間、上限 +15', 'Full heal, max HP +15 for this trip'), t: L('骨と霊には大ダメージ', 'Burns bones and ghosts') },
    rage: { k: 'potion', w: 8, p: 80, n: L('鬼力の薬', 'Ogre Potion'), d: L('30秒、攻撃が1.7倍', 'Damage ×1.7 for 30s'), t: L('敵が強くなってしまう', 'Makes foes stronger!') },
    swift: { k: 'potion', w: 8, p: 70, n: L('つばめの薬', 'Swallow Potion'), d: L('25秒、足も攻撃も速い', 'Move and attack faster for 25s'), t: L('敵が速くなってしまう', 'Makes foes faster!') },
    flame: { k: 'potion', w: 9, p: 80, n: L('火吹きの薬', 'Firebreath Potion'), d: L('口から大きな炎を3回吹く', 'Breathe three great cones of fire'), t: L('大爆発', 'Big explosion') },
    numb: { k: 'potion', w: 8, p: 50, bad: 1, n: L('しびれ薬', 'Numbing Potion'), d: L('飲むと2秒動けない', 'Drinking it stuns you 2s'), t: L('まとめて5秒しびれさせる', 'Stuns a group for 5s') },
    drunk: { k: 'potion', w: 7, p: 50, bad: 1, n: L('千鳥足の薬', 'Stagger Potion'), d: L('飲むと8秒まっすぐ歩けない', 'Drinking makes you stagger 8s'), t: L('敵どうしで戦い始める', 'Foes fight each other') },
    mist: { k: 'potion', w: 7, p: 90, n: L('かすみの薬', 'Mist Potion'), d: L('12秒、敵から見えなくなる', 'Foes cannot see you for 12s'), t: L('敵があなたを見失う', 'Foes lose track of you') },
    lamp: { k: 'potion', w: 12, p: 40, n: L('灯り油', 'Lamp Oil'), d: L('灯りが半分ふえる', 'Refills half the lamp'), t: L('床が大きく燃え上がる', 'Sets a wide fire') },
    ident: { k: 'scroll', w: 14, p: 40, n: L('見きわめの巻', 'Scroll of Insight'), d: L('持っている物の正体が全部わかる', 'Identifies everything you carry') },
    map: { k: 'scroll', w: 12, p: 60, n: L('道しるべの巻', 'Scroll of Paths'), d: L('階の地図と、落ちている物が見える', 'Reveals the floor and its items') },
    home: { k: 'scroll', w: 9, p: 90, n: L('家路の巻', 'Homeward Scroll'), d: L('3秒で町へ帰る。持ち物はそのまま', 'Return to town in 3s with everything') },
    hone: { k: 'scroll', w: 9, p: 110, n: L('研ぎの巻', 'Honing Scroll'), d: L('着けている武器が +1', 'Equipped weapon +1') },
    harden: { k: 'scroll', w: 9, p: 90, n: L('固めの巻', 'Hardening Scroll'), d: L('着けている防具の1つが +1', 'One worn armor piece +1') },
    blaze: { k: 'scroll', w: 8, p: 90, n: L('業火の巻', 'Blaze Scroll'), d: L('見えている敵が全部燃える', 'Burns every foe in sight') },
    bind: { k: 'scroll', w: 8, p: 80, n: L('金しばりの巻', 'Binding Scroll'), d: L('見えている敵が6秒動けない', 'Freezes every foe in sight 6s') },
    clean: { k: 'scroll', w: 6, p: 70, n: L('清めの巻', 'Cleansing Scroll'), d: L('持ち物の「いわく」が全部消える', 'Removes every flaw on your gear') },
    call: { k: 'scroll', w: 6, p: 40, bad: 1, n: L('呼び声の巻', 'Calling Scroll'), d: L('敵が6体あらわれる。その分、品も落とす', 'Summons 6 foes. They drop more') },
    gather: { k: 'scroll', w: 6, p: 60, n: L('かき集めの巻', 'Gathering Scroll'), d: L('階に落ちている物が、全部足もとへ飛んでくる', 'All items on the floor fly to you') },
    copy: { k: 'scroll', w: 4, p: 150, n: L('写しの巻', 'Copying Scroll'), d: L('使う物を1つ選んで、2つにふやす', 'Duplicate one usable item') },
    gustw: { k: 'wand', w: 9, p: 90, n: L('突風の杖', 'Wand of Gale'), d: L('敵を遠くへ吹き飛ばす。壁に当たると大きな傷', 'Hurls a foe. Walls hurt') },
    swapw: { k: 'wand', w: 8, p: 80, n: L('すりかえの杖', 'Wand of Switching'), d: L('敵と自分の場所が入れかわる', 'Trade places with a foe') },
    mudw: { k: 'wand', w: 9, p: 80, n: L('ぬかるみの杖', 'Wand of Mire'), d: L('敵がずっとのろくなる', 'Slows a foe for good') },
    crow: { k: 'wand', w: 8, p: 100, n: L('かかしの杖', 'Scarecrow Wand'), d: L('かかしを立てる。敵はそちらをねらう', 'Plants a scarecrow that foes attack') },
    twinw: { k: 'wand', w: 5, p: 60, bad: 1, n: L('こだまの杖', 'Echoing Wand'), d: L('敵が2体にふえる。落とし物も2体ぶん', 'Splits a foe into two, loot and all') },
    thunw: { k: 'wand', w: 9, p: 100, n: L('いかづちの杖', 'Thunder Wand'), d: L('敵に太い雷を落とす', 'Calls a mighty bolt') },
    mole: { k: 'wand', w: 8, p: 70, n: L('もぐらの杖', 'Mole Wand'), d: L('前の壁を掘りぬいて、道を作る', 'Digs a tunnel ahead') },
    morph: { k: 'wand', w: 6, p: 70, n: L('気まぐれの杖', 'Fickle Wand'), d: L('敵が、ほかの敵に変わる', 'Turns a foe into another kind') },
    keep: { k: 'jar', w: 9, p: 120, n: L('しまい壺', 'Holding Jar'), d: L('物を入れて持ち歩ける。いつでも出せる', 'Carry extra items inside') },
    send: { k: 'jar', w: 8, p: 160, n: L('とどけ壺', 'Sending Jar'), d: L('入れた物が、すぐ町の倉庫へとどく', 'Items go straight to your storehouse') },
    merge: { k: 'jar', w: 7, p: 180, n: L('かさね壺', 'Merging Jar'), d: L('同じ場所の装備を2つ入れると、1つに合わさる', 'Two of a kind become one') },
    goldj: { k: 'jar', w: 7, p: 80, n: L('こがね壺', 'Gilding Jar'), d: L('入れた物が、値打ちの2倍の金貨になる', 'Turns items into double their gold') },
    morphj: { k: 'jar', w: 6, p: 80, n: L('気まぐれ壺', 'Fickle Jar'), d: L('入れた物が、同じ仲間のほかの物に変わる', 'Changes items into others of their kind') }
  };
  D.LOOK = {
    potion: [['赤い', 'Red', '#e0423c'], ['青い', 'Blue', '#3f7be0'], ['みどりの', 'Green', '#46b04a'], ['黄色い', 'Yellow', '#e8c22e'], ['むらさきの', 'Purple', '#9a4fd0'], ['白い', 'White', '#e9edf2'], ['黒い', 'Black', '#3c3a48'], ['だいだいの', 'Orange', '#f08a2c'], ['もも色の', 'Pink', '#f08ab8']],
    scroll: [['月の印の', 'Moon-sealed', '#5b7bd8'], ['花の印の', 'Flower-sealed', '#d8609a'], ['魚の印の', 'Fish-sealed', '#3aa0a8'], ['鳥の印の', 'Bird-sealed', '#4a9a4a'], ['目の印の', 'Eye-sealed', '#8a55c8'], ['星の印の', 'Star-sealed', '#e0a020'], ['手の印の', 'Hand-sealed', '#c0563a'], ['山の印の', 'Peak-sealed', '#6a7a8a'], ['波の印の', 'Wave-sealed', '#2f80c8'], ['角の印の', 'Horn-sealed', '#8a5a2c'], ['鍵の印の', 'Key-sealed', '#b03a4a']],
    wand: [['かしの', 'Oak', '#a0703a'], ['すぎの', 'Cedar', '#b85a34'], ['竹の', 'Bamboo', '#8aa83c'], ['黒木の', 'Ebony', '#4a4250'], ['骨の', 'Bone', '#e6dcc0'], ['銅の', 'Copper', '#cf7a48'], ['柳の', 'Willow', '#7d9a78'], ['石の', 'Stone', '#8a93a0']],
    jar: [['しま模様の', 'Striped', '#4f8fc0'], ['うずまきの', 'Swirled', '#b0607a'], ['ひびの入った', 'Cracked', '#a08a70'], ['ふた付きの', 'Lidded', '#7a9a5a'], ['太った', 'Round', '#c08a40']]
  };

  /* ---- 技 15種。tr=道 cd=待ち時間 co=段ごとの費用 ---- */
  D.SK = {
    whirl: { tr: 'm', cd: 6, n: L('回し斬り', 'Whirl'), d: [L('まわりの敵を2回斬る', 'Slash all around twice'), L('3回斬る', '3 slashes'), L('4回斬り、まわりを引き寄せる', '4 slashes that pull foes in')] },
    lunge: { tr: 'm', cd: 5, n: L('踏みこみ', 'Lunge'), d: [L('敵へ飛びこんで強く斬る', 'Leap at a foe and strike hard'), L('倒すと待ち時間なしで、もう一度', 'A kill resets it at once'), L('着いた所で、まわりも斬る', 'Also cuts all around on landing')] },
    roar: { tr: 'm', cd: 13, n: L('雄たけび', 'Warcry'), d: [L('まわりを吹き飛ばし、6秒、受ける傷が半分', 'Blast foes back, take half damage 6s'), L('6秒、攻撃も +30%', 'Also +30% damage'), L('近くの敵が2秒動けない', 'Also stuns foes 2s')] },
    crack: { tr: 'm', cd: 8, n: L('地割れ', 'Groundcrack'), d: [L('まっすぐ地割れが走り、よろけさせる', 'A crack runs ahead and stuns'), L('3本に広がる', 'Spreads into three'), L('割れ目から炎が出る', 'Flames rise from the cracks')] },
    oath: { tr: 'm', cd: 16, n: L('血のちかい', 'Blood Oath'), d: [L('体力を1割使い、6秒、当てるたびに体力が戻る', 'Spend 10% HP. Hits heal you for 6s'), L('攻撃も25%速くなる', 'Also attack 25% faster'), L('長さが10秒になる', 'Lasts 10s')] },
    rain: { tr: 'b', cd: 9, n: L('矢の雨', 'Arrow Rain'), d: [L('敵のいる所へ、3秒矢がふる', 'Arrows rain on foes for 3s'), L('範囲が広くなる', 'Wider area'), L('雨が敵を追いかける', 'The rain follows foes')] },
    spikes: { tr: 'b', cd: 7, n: L('まきびし', 'Caltrops'), d: [L('まわりにまく。踏んだ敵は傷つき、のろくなる', 'Scatter spikes that cut and slow'), L('長く残り、数もふえる', 'More spikes, longer'), L('踏んだ敵が毒になる', 'Spikes are poisoned')] },
    decoy: { tr: 'b', cd: 11, n: L('空せみ', 'Slip Away'), d: [L('後ろへ飛び、身がわりを残す。身がわりは爆発する', 'Leap back, leaving an exploding dummy'), L('3秒、姿が消える', 'Also vanish for 3s'), L('身がわりが2つになる', 'Leaves two dummies')] },
    snipe: { tr: 'b', cd: 8, n: L('ねらい撃ち', 'Deadeye'), d: [L('壁も敵も貫く、太い一撃', 'A huge shot through foes and walls'), L('遠いほど強い（最大2倍）', 'Stronger with distance (up to ×2)'), L('倒した数だけ待ち時間が2秒へる', 'Each kill cuts the wait by 2s')] },
    turret: { tr: 'b', cd: 15, n: L('からくり弓', 'Clockwork Bow'), d: [L('10秒、勝手に撃つ弓を置く', 'Place a self-firing bow for 10s'), L('2つまで置ける', 'Up to two at once'), L('矢が3本ずつになる', 'Fires three at a time')] },
    nova: { tr: 's', cd: 9, n: L('氷の輪', 'Frost Ring'), d: [L('まわりの敵を2秒凍らせる', 'Freeze foes around you 2s'), L('輪が大きく、3秒凍る', 'Larger, 3s freeze'), L('凍った敵が倒れると、氷がはじける', 'Frozen foes shatter on death')] },
    meteor: { tr: 's', cd: 10, n: L('星落とし', 'Starfall'), d: [L('少し遅れて、大きな星が落ちる', 'A great star falls after a moment'), L('落ちた所が燃え続ける', 'Leaves burning ground'), L('続けて3つ落ちる', 'Three stars fall')] },
    arc: { tr: 's', cd: 6, n: L('雷わたり', 'Arc'), d: [L('雷が6体までとびうつる', 'Lightning leaps to 6 foes'), L('10体まで', 'Up to 10 foes'), L('当たった敵が1秒しびれる', 'Stuns each for 1s')] },
    vortex: { tr: 's', cd: 12, n: L('渦', 'Vortex'), d: [L('敵を1か所に吸い寄せる', 'Pulls foes into one spot'), L('吸われた敵が傷つく', 'Also damages them'), L('消える時に爆発する', 'Explodes at the end')] },
    ghosts: { tr: 's', cd: 16, n: L('お供の霊', 'Spirits'), d: [L('12秒、2体の霊が敵を追って戦う', 'Two spirits fight for 12s'), L('3体になる', 'Three spirits'), L('霊が倒すと、体力が戻る', 'Their kills heal you')] }
  };
  D.SKC = [2, 3, 5];

  /* ---- 敵。hp 体力 sp 速さ r 大きさ dmg 痛さ xp 経験 co 階に置く時の重さ ---- */
  D.ET = {
    rat: { n: L('穴ねずみ', 'Cave Rat'), hp: 13, sp: 92, r: 10, dmg: 6, xp: 1, co: 1 }, bone: { n: L('骨兵', 'Bonesoldier'), hp: 34, sp: 52, r: 13, dmg: 12, reach: 34, xp: 3, co: 2, un: 1 },
    toad: { n: L('毒ガマ', 'Venom Toad'), hp: 25, sp: 36, r: 13, dmg: 8, xp: 3, co: 2 }, bat: { n: L('火薬コウモリ', 'Powder Bat'), hp: 15, sp: 76, r: 11, dmg: 20, fly: 1, xp: 2, co: 1.6 },
    archer: { n: L('骨の射手', 'Bone Archer'), hp: 24, sp: 48, r: 12, dmg: 10, xp: 3, co: 2.2, un: 1 }, thief: { n: L('すり小僧', 'Pickpocket'), hp: 30, sp: 118, r: 12, dmg: 3, xp: 5, co: 2.4 },
    wisp: { n: L('壁ぬけ火', 'Wallwisp'), hp: 20, sp: 58, r: 11, dmg: 9, fly: 2, xp: 3, co: 2, un: 1 }, horn: { n: L('角とかげ', 'Hornback'), hp: 58, sp: 42, r: 16, dmg: 18, xp: 6, co: 3.2 },
    shield: { n: L('盾兵', 'Shieldbearer'), hp: 56, sp: 44, r: 14, dmg: 14, reach: 34, xp: 6, co: 3 }, shaman: { n: L('呪術師', 'Hexer'), hp: 32, sp: 46, r: 13, dmg: 9, xp: 6, co: 3 },
    mimic: { n: L('大口箱', 'Gulpbox'), hp: 70, sp: 88, r: 16, dmg: 17, xp: 9, co: 4 }, keeper: { n: L('怒った行商人', 'Furious Peddler'), hp: 420, sp: 128, r: 14, dmg: 34, reach: 36, xp: 40, co: 99 },
    boss: { n: L('鐘つき番ゴーン', 'Gorn the Bellringer'), hp: 11000, sp: 50, r: 30, dmg: 64, xp: 40, co: 99, un: 1 }
  };
  D.EL = { fast: [L('韋駄天', 'Fleet'), '#2f9ad8'], split: [L('分かれ身', 'Splitting'), '#5aa82a'], fire: [L('火の足', 'Fiery'), '#e8541a'], tough: [L('岩肌', 'Stoneskin'), '#8a7a66'], drain: [L('灯り食い', 'Lamp-eater'), '#a040d0'] };

  /* ---- 階。bud=敵の量 pool=[種類, 重さ] w/f=壁と床の色 ---- */
  D.FLOORS = [
    { n: L('石の酒蔵', 'Stone Cellars'), f: '#b8aa94', f2: '#a39683', w: '#6b5947', rows: 2, cells: [6, 6], bud: 8, pool: [['rat', 5], ['bone', 4], ['toad', 2], ['bat', 1]] },
    { n: L('こけの水路', 'Mossy Waterways'), f: '#a5af96', f2: '#929d85', w: '#4c5a44', rows: 3, cells: [7, 8], bud: 11, water: 1, nest: 1, pool: [['bone', 4], ['toad', 4], ['bat', 3], ['archer', 3], ['thief', 1.4], ['shield', 1.5]] },
    { n: L('鐘の墓所', 'Tomb of the Bell'), f: '#a9adc0', f2: '#969aae', w: '#464d6b', rows: 3, cells: [8, 9], bud: 13, nest: 1, boss: 1, pool: [['bone', 3], ['archer', 3], ['wisp', 3], ['horn', 2.4], ['shield', 2], ['shaman', 1.8], ['thief', 1]] }
  ];
  D.LAST = D.FLOORS.length;
  D.NICK = [['名なし', 'Nameless'], ['片目', 'One-eye'], ['大ぐち', 'Bigmouth'], ['ねぼけ', 'Drowsy'], ['赤ひげ', 'Redbeard'], ['泣き虫', 'Weeper'], ['石あたま', 'Rockhead'], ['左きき', 'Lefty'], ['百年', 'Century'], ['のっぽ', 'Beanpole'], ['かみなり', 'Thunder'], ['さびしんぼ', 'Lonely']];
})();
