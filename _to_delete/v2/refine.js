/* ==========================================================================
   ConnectMe — finitions (chargement vidéo, hero, progression)
   ========================================================================== */
(function () {
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Écran de chargement : vidéo d'intro (1 fois par visite) ---------- */
  var intro = document.getElementById("cm-intro");
  if (intro) {
    var video = intro.querySelector("video");
    var closed = false;
    var close = function () {
      if (closed) return;
      closed = true;
      intro.classList.add("hide");
      try { sessionStorage.setItem("cm-intro-seen", "1"); } catch (e) {}
      document.documentElement.classList.add("cm-ready");
      setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 900);
    };
    if (document.documentElement.classList.contains("cm-seen") || reduced) {
      if (intro.parentNode) intro.parentNode.removeChild(intro);
      document.documentElement.classList.add("cm-ready");
    } else {
      document.body.style.overflow = "hidden";
      var release = function () { document.body.style.overflow = ""; };
      var p = video ? video.play() : null;
      intro.classList.add("play");
      if (p && p.catch) p.catch(function () { setTimeout(close, 1200); });
      if (video) {
        video.addEventListener("ended", function () { setTimeout(close, 250); });
        video.addEventListener("error", close);
      }
      setTimeout(close, 7000); // sécurité
      var skip = intro.querySelector(".skip");
      if (skip) skip.addEventListener("click", close);
      intro.addEventListener("transitionend", release);
      setTimeout(release, 7800);
    }
  }

  /* ---------- Hauteur de la barre d'infos (l'en-tête se place juste dessous) ---------- */
  var topbar = document.querySelector(".topbar");
  var setTop = function () {
    var h = topbar ? topbar.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty("--cm-topbar", h + "px");
  };
  setTop();
  window.addEventListener("resize", setTop);

  /* ---------- Barre de progression ---------- */
  var bar = document.createElement("div");
  bar.className = "cm-progress";
  document.body.appendChild(bar);
  var onScroll = function () {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? window.scrollY / max : 0) + ")";
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Hero : titres lettre par lettre ---------- */
  document.querySelectorAll(".hero .carousel-item h2").forEach(function (h) {
    var text = h.textContent.trim();
    h.setAttribute("aria-label", text);
    h.innerHTML = "";
    Array.prototype.forEach.call(text, function (c, i) {
      var s = document.createElement("span");
      s.className = "ch";
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--i", i);
      s.textContent = c === " " ? " " : c;
      h.appendChild(s);
    });
  });

  /* ---------- Hero : réseau de points discret (thème « connexion ») ---------- */
  document.querySelectorAll(".hero canvas.cm-dots").forEach(function (cv) {
    if (reduced) return;
    var ctx = cv.getContext("2d"), w, h, pts = [], run = true;
    var size = function () {
      var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
      w = r.width; h = r.height; cv.width = w * d; cv.height = h * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      var n = Math.round(Math.min(70, (w * h) / 22000));
      pts = [];
      for (var i = 0; i < n; i++) pts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3, r: Math.random() * 1.5 + .6, red: Math.random() < .2 });
    };
    var draw = function () {
      if (!run) return;
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i];
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;
        for (var j = i + 1; j < pts.length; j++) {
          var b = pts[j], dx = a.x - b.x, dy = a.y - b.y, dd = Math.sqrt(dx * dx + dy * dy);
          if (dd < 130) {
            ctx.strokeStyle = "rgba(255,255,255," + (1 - dd / 130) * .22 + ")";
            ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = a.red ? "rgba(255,120,130,.85)" : "rgba(255,255,255,.75)";
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    size();
    window.addEventListener("resize", size);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        var was = run; run = en[0].isIntersecting;
        if (run && !was) requestAnimationFrame(draw);
      }).observe(cv);
    }
    requestAnimationFrame(draw);
  });

  /* ---------- Hero : barre d'indicateur synchronisée ---------- */
  var heroCarousel = document.getElementById("hero-carousel");
  if (heroCarousel) {
    heroCarousel.addEventListener("slid.bs.carousel", function () {
      heroCarousel.querySelectorAll(".carousel-indicators li").forEach(function (li) {
        li.classList.remove("active"); void li.offsetWidth;
      });
      var idx = Array.prototype.indexOf.call(heroCarousel.querySelectorAll(".carousel-item"), heroCarousel.querySelector(".carousel-item.active"));
      var lis = heroCarousel.querySelectorAll(".carousel-indicators li");
      if (lis[idx]) lis[idx].classList.add("active");
    });
  }
})();
