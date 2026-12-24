# 新作10本の試作（ten/）
- 公開用のページは `page/`（検索に出さない）。作り直し：`python3 make_pages.py page shots public 版番号`
- 土台は `js/core.js`（1面だけの試作用。five・正式公開の core.js とは別物）。各ゲームは `js/<名前>.js` の1ファイル。
- 画面なしで動かす道具は `tools/h.js`（@napi-rs/canvas が要る）、でたらめ操作は `tools/fuzz.js`。
