+++
type = "post"
title = "Temple of Stone: Photos of Climbing in the Gunks"
description = "Flip through my photography book about trad climbing."
category = ["Photography"]
tag = ["gunks", "climbing"]
draft = true
enable_lightbox = true
thumbnail = "cover-front.jpg"
+++

This fall, I took at class on documentary photography from the superb [Nadia Sablin](https://www.nadiasablin.com/) at SUNY New Paltz. For my final project, I made a book of my Gunks climbing photos. I sewed and bound it inexpertly by hand.

You can flip through the online version here. I recommend clicking the "fullscreen" button.

<style>
.tos-root { margin: 1.5em 0 2em; outline: none; user-select: none; -webkit-user-select: none; }
.tos-book { position: relative; width: 100%; aspect-ratio: 17 / 11; perspective: 3500px; cursor: pointer; touch-action: pan-y; }
.tos-stage { position: absolute; inset: 0; transition: transform 0.8s ease; }
.tos-leaf { position: absolute; top: 0; left: 50%; width: 50%; height: 100%; transform-origin: left center; transform-style: preserve-3d; transition: transform 0.8s ease; }
.tos-face { position: absolute; inset: 0; background-color: #faf9f6; background-repeat: no-repeat; -webkit-backface-visibility: hidden; backface-visibility: hidden; }
.tos-leaf.tos-shadow .tos-face { box-shadow: 0 2px 10px rgba(0, 0, 0, 0.22); }
.tos-face.tos-back { transform: rotateY(180deg); }
.tos-face.tos-half { background-size: 200% 100%; }
.tos-face.tos-whole { background-size: 100% 100%; }
.tos-face.tos-gutter::after { content: ""; position: absolute; inset: 0; pointer-events: none; }
.tos-front.tos-gutter::after { background: linear-gradient(to right, rgba(0, 0, 0, 0.22), rgba(0, 0, 0, 0) 5%); }
.tos-back.tos-gutter::after { background: linear-gradient(to left, rgba(0, 0, 0, 0.22), rgba(0, 0, 0, 0) 5%); }
.tos-controls { position: relative; display: flex; align-items: center; justify-content: center; gap: 1em; margin: 0.8em auto 0; font-size: 0.9em; }
.tos-controls button { background: none; border: 1px solid currentColor; border-radius: 4px; color: inherit; font: inherit; line-height: 1; padding: 0.35em 0.7em; cursor: pointer; opacity: 0.75; }
.tos-controls button:hover { opacity: 1; }
.tos-controls button:disabled { opacity: 0.25; cursor: default; }
.tos-label { min-width: 8em; text-align: center; font-variant-numeric: tabular-nums; }
.tos-fs { position: absolute; right: 0; }
.tos-root:fullscreen { margin: 0; background: #151515; color: #ddd; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.tos-root:-webkit-full-screen { margin: 0; background: #151515; color: #ddd; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.tos-root.tos-pseudo-fs { position: fixed; inset: 0; z-index: 10000; margin: 0; background: #151515; color: #ddd; display: flex; flex-direction: column; align-items: center; justify-content: center; }
.tos-root:fullscreen .tos-book, .tos-root:fullscreen .tos-controls { width: min(96vw, calc((100vh - 4.5em) * 17 / 11)); }
.tos-root:-webkit-full-screen .tos-book, .tos-root:-webkit-full-screen .tos-controls { width: min(96vw, calc((100vh - 4.5em) * 17 / 11)); }
.tos-root.tos-pseudo-fs .tos-book, .tos-root.tos-pseudo-fs .tos-controls { width: min(96vw, calc((100vh - 4.5em) * 17 / 11)); }
@media (prefers-reduced-motion: reduce) { .tos-stage, .tos-leaf { transition: none; } }
</style>
<div class="tos-root" id="tos-book" tabindex="0" data-base="/blog/gunks-book/" data-images="cover-front.jpg spread-00.jpg spread-01.jpg spread-02.jpg spread-03.jpg spread-04.jpg spread-05.jpg spread-06.jpg spread-07.jpg spread-08.jpg spread-09.jpg spread-10.jpg spread-11.jpg spread-12.jpg spread-13.jpg spread-14.jpg spread-15.jpg spread-16.jpg spread-17.jpg spread-18.jpg spread-19.jpg spread-20.jpg spread-21.jpg spread-22.jpg spread-23.jpg spread-24.jpg spread-25.jpg spread-26.jpg spread-27.jpg spread-28.jpg cover-back.jpg">
<div class="tos-book" aria-label="Temple of Stone, a photo book. Use the arrow keys to turn pages."><div class="tos-stage"></div></div>
<div class="tos-controls"><button type="button" class="tos-prev" aria-label="Previous page">&#8249;</button><span class="tos-label" aria-live="polite">Cover</span><button type="button" class="tos-next" aria-label="Next page">&#8250;</button><button type="button" class="tos-fs">fullscreen</button></div>
</div>
<script>
(function () {
  var root = document.getElementById("tos-book");
  if (!root) return;
  var base = root.getAttribute("data-base");
  var files = root.getAttribute("data-images").split(" ");
  var cover = files[0], backCover = files[files.length - 1];
  var spreads = files.slice(1, -1);            // spread-00 .. spread-28
  var book = root.querySelector(".tos-book");
  var stage = root.querySelector(".tos-stage");
  var label = root.querySelector(".tos-label");
  var prevBtn = root.querySelector(".tos-prev");
  var nextBtn = root.querySelector(".tos-next");
  var fsBtn = root.querySelector(".tos-fs");
  // Each leaf has a front (a right-hand page) and a back (the next left-hand page).
  var faces = [[{ f: cover }, { f: spreads[0], h: "left" }]];
  for (var j = 1; j < spreads.length; j++) {
    faces.push([{ f: spreads[j - 1], h: "right" }, { f: spreads[j], h: "left" }]);
  }
  faces.push([{ f: spreads[spreads.length - 1], h: "right" }, { f: backCover }]);
  var N = faces.length, pos = 0, leaves = [], timers = [];
  faces.forEach(function (pair) {
    var leaf = document.createElement("div");
    leaf.className = "tos-leaf";
    pair.forEach(function (spec, side) {
      var face = document.createElement("div");
      face.className = "tos-face " + (side ? "tos-back" : "tos-front") +
        (spec.h ? " tos-half tos-gutter" : " tos-whole");
      if (spec.h) face.style.backgroundPosition = spec.h === "left" ? "left center" : "right center";
      face.setAttribute("data-src", base + spec.f);
      leaf.appendChild(face);
    });
    stage.appendChild(leaf);
    leaves.push(leaf);
  });
  function load(i) {
    if (i < 0 || i >= N) return;
    Array.prototype.forEach.call(leaves[i].children, function (face) {
      if (!face.style.backgroundImage) {
        face.style.backgroundImage = 'url("' + face.getAttribute("data-src") + '")';
      }
    });
  }
  function z(i) { return i < pos ? i + 1 : N - i; }
  function render(moved) {
    for (var i = 0; i < N; i++) {
      leaves[i].style.transform = i < pos ? "rotateY(-180deg)" : "rotateY(0deg)";
      if (i !== moved) leaves[i].style.zIndex = z(i);
      leaves[i].classList.toggle("tos-shadow", i === pos - 1 || i === pos || i === moved);
    }
    if (moved !== undefined) {
      var leaf = leaves[moved];
      leaf.style.zIndex = N + 1;
      clearTimeout(timers[moved]);
      timers[moved] = setTimeout(function () { leaf.style.zIndex = z(moved); }, 800);
    }
    stage.style.transform = pos === 0 ? "translateX(-25%)" : pos === N ? "translateX(25%)" : "none";
    for (var k = pos - 2; k <= pos + 2; k++) load(k);
    prevBtn.disabled = pos === 0;
    nextBtn.disabled = pos === N;
    if (pos === 0) label.textContent = "Cover";
    else if (pos === N) label.textContent = "Back cover";
    else if (pos === 1) label.textContent = "p. 1";
    else if (pos === N - 1) label.textContent = "p. " + (2 * (pos - 1));
    else label.textContent = "pp. " + (2 * (pos - 1)) + "–" + (2 * pos - 1);
  }
  function next() { if (pos < N) { pos++; render(pos - 1); } }
  function prev() { if (pos > 0) { pos--; render(pos); } }
  prevBtn.addEventListener("click", prev);
  nextBtn.addEventListener("click", next);
  var swiped = false;
  book.addEventListener("click", function (e) {
    if (swiped) { swiped = false; return; }
    if (pos === 0) return next();
    if (pos === N) return prev();
    var r = book.getBoundingClientRect();
    (e.clientX < r.left + r.width / 2 ? prev : next)();
  });
  var startX = null, startY = null;
  book.addEventListener("touchstart", function (e) {
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
  }, { passive: true });
  book.addEventListener("touchend", function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
    startX = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      swiped = true;
      setTimeout(function () { swiped = false; }, 400);
      (dx < 0 ? next : prev)();
    }
  });
  function isFull() {
    return document.fullscreenElement === root || document.webkitFullscreenElement === root ||
      root.classList.contains("tos-pseudo-fs");
  }
  function toggleFull() {
    if (isFull()) {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.webkitFullscreenElement) document.webkitExitFullscreen();
      else { root.classList.remove("tos-pseudo-fs"); document.body.style.overflow = ""; }
    } else if (root.requestFullscreen) {
      root.requestFullscreen();
    } else if (root.webkitRequestFullscreen) {
      root.webkitRequestFullscreen();
    } else {
      // e.g. iPhone Safari, which has no element fullscreen API
      root.classList.add("tos-pseudo-fs");
      document.body.style.overflow = "hidden";
    }
    root.focus();
  }
  root.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight" || e.key === " ") { e.preventDefault(); next(); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); prev(); }
    else if (e.key === "Escape" && root.classList.contains("tos-pseudo-fs")) toggleFull();
  });
  fsBtn.addEventListener("click", toggleFull);
  function syncFs() { fsBtn.textContent = isFull() ? "exit fullscreen" : "fullscreen"; }
  document.addEventListener("fullscreenchange", syncFs);
  document.addEventListener("webkitfullscreenchange", syncFs);
  fsBtn.addEventListener("click", function () { setTimeout(syncFs, 0); });
  render();
})();
</script>

The book's afterward reads:

Like most climbers now, I started in a gym, pulling on plastic holds in New York City. I took one trip upstate to the Gunks, on a freezing day in November, and swore I'd never climb outside again. But when gyms closed for Covid, I had no choice. I began visiting the Gunks regularly, in better weather, and I fell in love. Real rock is impassive and demanding, godlike. Plastic holds are molded for humans, but humans must mold themselves to rock.

Hard rock climbing in the Northeast came of age in the Gunks, with bold ascents dating to the 1930s. In the 1970s, [the Gunks were a center of the "clean climbing" revolution](https://www.scribd.com/document/216647917/Eastern-Trade-Vol-0-No-0), when climbers renounced pitons in favor of gear that leaves the rock unharmed. Climbers in most other regions now install permanent bolts in the rock. But in the Gunks, the clean climbing tradition continues, despite the intricacy and risk of injury.

A few of the men and women who pioneered clean climbing still live in the region and climb these cliffs. They keep their craft alive and mentor the next generation, a dwindling minority of climbers like me, who know how to ascend the rock as it is, and leave it as we found it.

<span style="color: gray">Images &copy; A. Jesse Jiryu Davis</span>
