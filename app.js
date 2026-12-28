(function () {
  "use strict";
  var SERIES_LABEL = { travel: "旅行", hotel: "酒店", collection: "Collection" };
  var photos = [];
  var currentFilter = "all"; var currentSub = null; window.__setSub=function(s){currentSub=s;currentFilter="collection";buildGrid();};
  var heroList = [], heroIdx = 0, heroTimer = null;
  var lbList = [], lbIdx = 0;

  var $ = function (id) { return document.getElementById(id); };
  $("year").textContent = new Date().getFullYear();

  /* ---------- menu ---------- */
  var overlay = $("menuOverlay"), burger = $("burgerBtn");
  function setMenu(open) {
    overlay.classList.toggle("open", open);
    overlay.setAttribute("aria-hidden", String(!open));
    burger.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  }
  burger.addEventListener("click", function () { setMenu(true); });
  $("menuCloseBtn").addEventListener("click", function () { setMenu(false); });
  overlay.querySelectorAll("[data-menu-link]").forEach(function (a) {
    a.addEventListener("click", function () { setMenu(false); });
  });

  function captionHTML(p) {
    var t = p.title || "";
    var loc = p.location ? '<span class="loc">' + escapeHTML(p.location) + "</span>" : "";
    return escapeHTML(t) + loc;
  }
  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function src(p) { return "photos/" + p.file; }

  /* ---------- hero slideshow ---------- */
  function buildHero() {
    var stage = $("heroStage");
    var covers = photos.filter(function (p) { return p.cover; });
    heroList = covers.length ? covers : photos.slice(0, 8);
    if (!heroList.length) return; // keep elegant empty state
    $("heroEmpty").remove();
    heroList.forEach(function (p, i) {
      var d = document.createElement("div");
      d.className = "hero-slide" + (i === 0 ? " active" : "");
      var img = document.createElement("img");
      img.src = src(p); img.alt = p.title || "photograph";
      if (i > 0) img.loading = "lazy";
      d.appendChild(img);
      d.addEventListener("click", function () { openLightbox(heroList, heroIdx); });
      stage.appendChild(d);
    });
    if (heroList.length > 1) $("heroControls").hidden = false;
    showHero(0);
    restartHeroTimer();
  }
  function showHero(i) {
    if (!heroList.length) return;
    heroIdx = (i + heroList.length) % heroList.length;
    var slides = $("heroStage").querySelectorAll(".hero-slide");
    slides.forEach(function (s, j) { s.classList.toggle("active", j === heroIdx); });
    $("heroCounter").textContent = (heroIdx + 1) + " / " + heroList.length;
    $("heroCaption").innerHTML = captionHTML(heroList[heroIdx]);
  }
  function restartHeroTimer() {
    clearInterval(heroTimer);
    if (heroList.length > 1) {
      heroTimer = setInterval(function () { showHero(heroIdx + 1); }, 5000);
    }
  }
  $("heroPrev").addEventListener("click", function () { showHero(heroIdx - 1); restartHeroTimer(); });
  $("heroNext").addEventListener("click", function () { showHero(heroIdx + 1); restartHeroTimer(); });

  /* ---------- grid + filters ---------- */
  function visiblePhotos() {
    // Work 只展示精选（series: "work"），暂无精选时为空状态；各系列照片在系列视图里看
    return photos.filter(function (p) { return !p.coverOnly && p.series === "work"; });
  }
  function buildGrid() {
    var grid = $("grid"), list = visiblePhotos();
    grid.classList.toggle("sequence", !!currentSub);
    grid.innerHTML = "";
    $("workEmpty").style.display = list.length ? "none" : "";
    list.forEach(function (p, i) {
      var fig = document.createElement("figure");
      fig.className = "grid-item";
      var frame = document.createElement("div"); frame.className = "frame";
      var img = document.createElement("img");
      img.src = src(p); img.alt = p.title || "photograph"; img.loading = "lazy"; img.onload=function(){ if(img.naturalHeight>img.naturalWidth) fig.classList.add("portrait"); };
      frame.appendChild(img);
      var cap = document.createElement("figcaption");
      cap.innerHTML = captionHTML(p) ||
        ('<span class="loc">' + (SERIES_LABEL[p.series] || "") + "</span>");
      fig.appendChild(frame); fig.appendChild(cap);
      fig.addEventListener("click", function () { openLightbox(list, i); });
      grid.appendChild(fig);
    });
  }
  var _f=$("filters"); if(_f) _f.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-filter]");
    if (!btn) return;
    currentFilter = btn.dataset.filter; currentSub = null;
    $("filters").querySelectorAll("button").forEach(function (b) {
      b.classList.toggle("active", b === btn);
    });
    buildGrid();
  });

  /* ---------- lightbox ---------- */
  var lb = $("lightbox");
  function openLightbox(list, i) {
    lbList = list; lbIdx = i;
    lb.classList.add("open");
    lb.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    var fig=document.querySelector(".lb-figure");
    fig.classList.remove("lb-next-anim","lb-prev-anim","lb-open-anim"); void fig.offsetWidth; fig.classList.add("lb-open-anim");
    showLb(0);
  }
  window.__openLB=openLightbox;
  function closeLightbox() {
    lb.classList.remove("open");
    lb.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  function showLb(dir) {
    var p = lbList[lbIdx];
    if (!p) return;
    var img = $("lbImg");
    img.classList.add("lb-fading");
    var pre = new Image();
    pre.onload = pre.onerror = function () {
      img.src = src(p); img.alt = p.title || "photograph";
      fitLbFigure(pre.naturalWidth, pre.naturalHeight);
      requestAnimationFrame(function(){ img.classList.remove("lb-fading"); });
    };
    pre.src = src(p);
    // preload neighbours so left/right switching never stalls
    [1,-1].forEach(function(d){ var n=lbList[(lbIdx+d+lbList.length)%lbList.length]; if(n&&n!==p){ var im=new Image(); im.src=src(n); } });
    if(dir){ var fig=document.querySelector(".lb-figure"); fig.classList.remove("lb-next-anim","lb-prev-anim","lb-open-anim"); void fig.offsetWidth; fig.classList.add(dir>0?"lb-next-anim":"lb-prev-anim"); }
    var seriesName = {travel:"Travel",hotel:"Hotels",collection:"Collection",work:"Work"}[p.series] || "Work";
    var left = p.sub || p.location || seriesName;
    var right = lbList.length > 1 ? ((lbIdx + 1) + " / " + lbList.length) : (p.location && p.sub ? p.location : "楊頌輝");
    $("lbCaption").innerHTML = '<span class="lb-left">' + escapeHTML(left) + '</span>' +
      '<span class="lb-center">' + escapeHTML(seriesName) + ' \u2197</span>' +
      '<span class="lb-right">' + escapeHTML(right) + '</span>';
    var multi = lbList.length > 1;
    $("lbPrev").style.display = multi ? "" : "none";
    $("lbNext").style.display = multi ? "" : "none";
  }

  function fitLbFigure(nw, nh) {
    var fig = document.querySelector(".lb-figure");
    if (!fig || !nw || !nh) return;
    var ratio = nw / nh;
    var vw = window.innerWidth, vh = window.innerHeight;
    var maxW = vw <= 820 ? vw * 0.92 : Math.min(vw * 0.68, 1120);
    var maxH = vh * (vw <= 820 ? 0.68 : 0.66);
    var w = Math.min(maxW, maxH * ratio);
    fig.style.width = Math.round(w) + "px";
    fig.classList.toggle("lb-portrait", ratio < 1);
  }
  window.addEventListener("resize", function () {
    var img = $("lbImg");
    if (lb.classList.contains("open") && img.naturalWidth) fitLbFigure(img.naturalWidth, img.naturalHeight);
  });
  function stepLb(d) {
    if (!lbList.length) return;
    lbIdx = (lbIdx + d + lbList.length) % lbList.length;
    showLb(d);
  }
  $("lbClose").addEventListener("click", closeLightbox);
  $("lbPrev").addEventListener("click", function () { stepLb(-1); });
  $("lbNext").addEventListener("click", function () { stepLb(1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLightbox(); });
  document.addEventListener("keydown", function (e) {
    if (lb.classList.contains("open")) {
      if (e.key === "Escape") closeLightbox();
      else if (e.key === "ArrowLeft") stepLb(-1);
      else if (e.key === "ArrowRight") stepLb(1);
    } else if (overlay.classList.contains("open") && e.key === "Escape") {
      setMenu(false);
    }
  });
  // touch swipe in lightbox
  var touchX = null;
  lb.addEventListener("touchstart", function (e) { touchX = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 48) stepLb(dx < 0 ? 1 : -1);
    touchX = null;
  }, { passive: true });

  /* ---------- load data ---------- */
  fetch("photos.json")
    .then(function (r) { if (!r.ok) throw new Error("photos.json " + r.status); return r.json(); })
    .then(function (data) {
      photos = window.__photos = Array.isArray(data) ? data.filter(function (p) { return p && p.file; }) : [];
      buildHero();
      buildGrid();
    })
    .catch(function (err) {
      console.error("Failed to load photos.json:", err);
      buildGrid(); // shows empty state
    });
})();

// series index: counts + click to filter
(function(){
  document.querySelectorAll('[data-series-link]').forEach(function(btn){
    btn.addEventListener('click',function(){
      var f=btn.getAttribute('data-series-link');
      var target=document.querySelector('.filters button[data-filter="'+f+'"]');
      if(target) target.click();
    });
  });
})();

(function(){
  var t=document.getElementById('heroOverlayTitle');
  function sync(){ if(t) t.hidden=!document.querySelector('.hero-slide img'); }
  sync(); setInterval(sync,800);
})();

(function(){
  function syncControls(){
    var c=document.getElementById('heroControls');
    if(c && document.querySelectorAll('.hero-slide').length<=1) c.hidden=true;
  }
  syncControls(); setInterval(syncControls,800);
})();

// 侧边栏 Work 展开/收起系列副标题
(function(){
  var t=document.getElementById('sideWorkToggle'), box=document.getElementById('sideSeries');
  if(t&&box){ t.addEventListener('click',function(){
    var open=box.hidden; t.setAttribute('aria-expanded',String(open));
    if(open){
      box.hidden=false; box.style.height='0px'; box.style.opacity='0';
      requestAnimationFrame(function(){ box.style.height=box.scrollHeight+'px'; box.style.opacity='1'; });
      setTimeout(function(){ box.style.height=''; box.style.opacity=''; },700);
    }else{
      box.style.height=box.scrollHeight+'px'; box.style.opacity='1';
      requestAnimationFrame(function(){ box.style.height='0px'; box.style.opacity='0'; });
      setTimeout(function(){ box.hidden=true; box.style.height=''; box.style.opacity=''; },700);
    }
  });}
  document.querySelectorAll('.side-series-item > button').forEach(function(b){
    b.addEventListener('click',function(){
      var sub=b.parentElement.querySelector('.side-sub');
      if(sub) sub.classList.toggle('open');
    });
  });
})();

// 主页系列索引点击展开小标题
document.querySelectorAll('.series-item > button').forEach(function(b){
  b.addEventListener('click',function(){
    var sub=b.parentElement.querySelector('.series-sub');
    if(sub) sub.classList.toggle('open');
  });
});

document.querySelectorAll('[data-sub]').forEach(function(el){
  el.addEventListener('click',function(){
    if(window.__setSub) window.__setSub(el.getAttribute('data-sub'));
    document.getElementById('work').scrollIntoView({behavior:'smooth'});
  });
});

// 系列專屬視圖（仿 Chelsea Sun 排版）
var SERIES_SUBS={
  travel:{title:'Travel',sub:'酒店决定我去哪里，路决定我看见什么。',items:['Cape Town','Japan','上海','香格里拉/麗江','江蘇']},
  hotel:{title:'Hotels',sub:'先选好住处，再从那里出发看一座城。',items:['蘇州柏悅酒店','香格里拉仁安悅榕莊','松贊塔城山居','松贊綠谷山居香格里拉','珠海瑞吉酒店','南京麗思卡爾頓','成都麗思卡爾頓','大阪ステーションホテル','ザ・プリンス 京都宝ヶ池'],intro:{'蘇州柏悅酒店':'姑蘇城外寒山寺','松贊塔城山居':'大山的褶皺裡','松贊綠谷山居香格里拉':'回到遠方的家','香格里拉仁安悅榕莊':'酒店度假村❌恐怖鬼屋密室✅','珠海瑞吉酒店':'Some sense of...','成都麗思卡爾頓':'一些瞬息','大阪ステーションホテル':'心目中的最佳Autograph Collection','ザ・プリンス 京都宝ヶ池':'北山的城堡'}},
  collection:{title:'Collection',sub:'擦肩而过的人，和来不及停留的日常。',items:['飛馳','明天'],intro:{'明天':'除了明天，我還能去哪裡？\n\n城市總是在向前，電車一班接著一班，人群在街道與站台之間來來往往。霓虹燈照亮夜晚，雨水模糊街景，高樓與招牌記錄著城市日復一日的變化。我試著用鏡頭留住那些稍縱即逝的瞬間：匆忙的行人、擦肩而過的列車、陌生的街道，以及那些看似平凡卻再也無法重現的日常。或許我們都在尋找某個尚未抵達的地方，在不斷變化的城市裡，尋找一個可以稍作停留的位置。列車仍舊往返，人群依然匆忙。站在月台上，遠處又傳來熟悉的聲響。\n\n至於明天，列車還會經過。','飛馳':'擦肩而過的人群，疾馳而過的電車。我們這一生，究竟要與多少人相遇，又要與多少人分開？或許大多數相逢都沒有名字，大多數離別也不曾留下痕跡。城市裡的時間彷彿被調快了，街燈亮起又熄滅，列車進站又離站，每個人都在奔赴某個目的地，卻很少有人知道自己究竟錯過了什麼。生活被切割成一個又一個需要趕上的時刻，連偶然的相遇，也漸漸成了來不及停留的過場。於是，人潮依舊洶湧，我們卻越來越難記住彼此。'}}
};
function openSeriesView(series,sub){
  var cfg=SERIES_SUBS[series]; if(!cfg) return;
  document.getElementById('hero').hidden=true;
  var _idx=document.querySelector('.series-index'); if(_idx) _idx.hidden=true;
  document.getElementById('work').hidden=true;
  var ab=document.getElementById('about'); if(ab) ab.hidden=true;
  var ct=document.getElementById('contact'); if(ct) ct.hidden=true;
  var v=document.getElementById('seriesView'); v.hidden=false;
  document.body.classList.add('series-mode');
  v.classList.remove('view-enter'); void v.offsetWidth; v.classList.add('view-enter');
  var _m=document.querySelector('main'); if(_m) _m.classList.remove('home-enter');
  document.getElementById('seriesViewTitle').textContent=sub;
  var _intro=(cfg.intro&&cfg.intro[sub])||cfg.sub||''; var _subEl=document.getElementById('seriesViewSub'); _subEl.innerHTML=''; _intro.split(/\n\n+/).forEach(function(para){ var p=document.createElement('p'); p.textContent=para; _subEl.appendChild(p); });
  var list=document.getElementById('seriesViewList'); list.innerHTML='';
  cfg.items.forEach(function(name){
    var sp=document.createElement('span'); sp.textContent=name;
    if(name===sub) sp.className='active';
    sp.addEventListener('click',function(){ openSeriesView(series,name); });
    list.appendChild(sp);
  });
  var grid=document.getElementById('seriesViewGrid'); grid.innerHTML='';
  var pool=(window.__photos||[]).filter(function(p){return !p.coverOnly && p.series===series && p.sub===sub;});
  pool.forEach(function(p,i){
    var fig=document.createElement('figure');
    var img=document.createElement('img'); img.src='photos/'+p.file; img.alt=p.title||'photograph'; img.loading='lazy';
    fig.appendChild(img);
    if(p.title||p.location){var cap=document.createElement('figcaption');cap.textContent=[p.title,p.location].filter(Boolean).join(', ');fig.appendChild(cap);}
    fig.style.animationDelay=Math.min(i*55,550)+'ms';
    fig.addEventListener('click',function(){ if(window.__openLB) window.__openLB(pool,i); });
    grid.appendChild(fig);
  });
  window.scrollTo({top:0});
}
document.getElementById('backLink').addEventListener('click',function(){
  document.getElementById('seriesView').hidden=true; document.body.classList.remove('series-mode');
  var _m2=document.querySelector('main'); if(_m2){_m2.classList.remove('home-enter'); void _m2.offsetWidth; _m2.classList.add('home-enter');}
  document.getElementById('hero').hidden=false;
  var _idx=document.querySelector('.series-index'); if(_idx) _idx.hidden=false;
  document.getElementById('work').hidden=false;
  var ab=document.getElementById('about'); if(ab) ab.hidden=false;
  var ct=document.getElementById('contact'); if(ct) ct.hidden=false;
  window.scrollTo({top:0});
});
// 小標題點擊改走系列視圖
document.querySelectorAll('[data-sub]').forEach(function(el){
  el.addEventListener('click',function(){ openSeriesView('collection',el.getAttribute('data-sub')); });
});

// 側邊欄所有小標題可點進系列視圖
document.querySelectorAll('.side-series-item').forEach(function(item){
  var btn=item.querySelector('button[data-series-link]');
  if(!btn) return;
  var series=btn.getAttribute('data-series-link');
  item.querySelectorAll('.side-sub .sub-inner > span').forEach(function(sp){
    if(sp.hasAttribute('data-sub')) return;
    sp.classList.add('sub-link');
    sp.addEventListener('click',function(){
      var name=sp.childNodes[0].textContent.trim();
      openSeriesView(series,name);
    });
  });
});

// 索引小標題：懸停預覽窗，點擊進系列頁
document.querySelectorAll('[data-open-series]').forEach(function(el){
  el.addEventListener('click',function(){ openSeriesView(el.getAttribute('data-open-series'),el.getAttribute('data-open-sub')); });
});
// 返回時回索引頁（封面+索引），Work 不再直接展示
document.getElementById('backLink').addEventListener('click',function(){
  });

// 手機菜單小標題點擊進系列視圖
document.querySelectorAll('.menu-series .sub-inner > span').forEach(function(sp){
  sp.classList.add('sub-link');
  sp.addEventListener('click',function(){
    var name=sp.childNodes[0].textContent.trim();
    for(var k in SERIES_SUBS){ if(SERIES_SUBS[k].items.indexOf(name)>-1){
      document.getElementById('menuOverlay').classList.remove('open');
      document.body.style.overflow='';
      openSeriesView(k,name); return; } }
  });
});

// 顶部/灯箱导航：用 Hansen 自己的栏目
document.querySelectorAll('[data-nav-series]').forEach(function(a){
  a.addEventListener('click',function(e){
    e.preventDefault();
    var lb=document.getElementById('lightbox');
    if(lb.classList.contains('open')){ lb.classList.remove('open'); lb.setAttribute('aria-hidden','true'); document.body.style.overflow=''; }
    var s=a.getAttribute('data-nav-series');
    openSeriesView(s, SERIES_SUBS[s].items[0]);
  });
});
document.querySelectorAll('.lb-top-nav a[href^="#"]').forEach(function(a){
  a.addEventListener('click',function(){
    var lb=document.getElementById('lightbox');
    lb.classList.remove('open'); lb.setAttribute('aria-hidden','true'); document.body.style.overflow='';
  });
});


// 深色模式切换（记住选择）
(function(){
  document.querySelectorAll('.year-copy').forEach(function(e){e.textContent=new Date().getFullYear();});
  var svg='<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/></svg>';
  document.querySelectorAll('.social-circles,.side-social').forEach(function(row){
    var b=document.createElement('button'); b.className='theme-toggle'; b.type='button';
    b.setAttribute('aria-label','切换深色模式'); b.title='深色 / 浅色'; b.innerHTML=svg; row.appendChild(b);
  });
  document.querySelectorAll('.theme-toggle').forEach(function(btn){ btn.addEventListener('click',function(){
    var dark=document.documentElement.getAttribute('data-theme')==='dark';
    if(dark){document.documentElement.removeAttribute('data-theme');}
    else{document.documentElement.setAttribute('data-theme','dark');}
    try{localStorage.setItem('hansen-theme',dark?'light':'dark');}catch(e){}
  }); });
})();
// 系列页点 Work/About/站名：先退回首页再跳转
(function(){
  function exitSeries(){
    if(!document.body.classList.contains('series-mode')) return;
    document.getElementById('backLink').click();
  }
  document.querySelectorAll('.top-nav a[href^="#"]:not([data-nav-series]), .wordmark').forEach(function(a){
    a.addEventListener('click',exitSeries);
  });
})();

// mobile series list expand toggle
(function(){
  var btn=document.getElementById('svListToggle'), list=document.getElementById('seriesViewList');
  if(!btn||!list) return;
  btn.addEventListener('click',function(){
    var open=btn.getAttribute('aria-expanded')!=='true';
    btn.setAttribute('aria-expanded',String(open));
    btn.setAttribute('aria-label',open?'收起系列':'展开全部系列');
    list.style.height=list.getBoundingClientRect().height+'px';
    requestAnimationFrame(function(){
      list.style.height=(open?list.scrollHeight:58)+'px';
    });
    setTimeout(function(){ if(open) list.style.height='auto'; else list.style.height=''; },600);
  });
})();
