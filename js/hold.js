/* 新しい5本のページ用：ゲームの枠の大きさに合わせる／どこをなぞってもページを動かさない（iPhone） */
(function () {
  'use strict';
  var st = document.querySelector('.stage'), o = { passive: false };
  if (st && window.ResizeObserver) new ResizeObserver(function () { window.dispatchEvent(new Event('resize')); }).observe(st);
  function no(e) { if (e.cancelable) e.preventDefault(); }
  document.addEventListener('touchmove', no, o);
  // リンクとボタンは、押すだけなら効く
  document.addEventListener('touchstart', function (e) { if (!(e.target.closest && e.target.closest('a,button'))) no(e); }, o);
  document.addEventListener('gesturestart', no, o);
  window.addEventListener('scroll', function () { if (window.scrollX || window.scrollY) window.scrollTo(0, 0); });
})();
