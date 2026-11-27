/* ==========================================================================
   ConnectMe — interactions & animations
   ========================================================================== */
(function () {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const root = document.documentElement;
  const body = document.body;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Thème clair / sombre ---------- */
  $$(".theme-toggle").forEach((btn) =>
    btn.addEventListener("click", () => {
      const next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("cm-theme", next); } catch (e) {}
      const meta = $('meta[name="theme-color"]');
      if (meta) meta.setAttribute("content", next === "light" ? "#F7F6F2" : "#07090F");
    })
  );

  /* ---------- Chargement : vidéo d'intro ConnectMe (une fois par visite) ---------- */
  const loader = $("#cm-loader");
  if (loader) {
    const video = $("video", loader);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      loader.classList.add("done");
      body.classList.add("loaded");
      body.style.overflow = "";
      try { sessionStorage.setItem("cm-intro", "1"); } catch (e) {}
      if (video) video.pause();
      setTimeout(() => loader.remove(), 1300);
      startReveals();
    };
    if (root.classList.contains("cm-seen") || reduced) {
      loader.remove();
      body.classList.add("loaded");
      requestAnimationFrame(startReveals);
    } else {
      body.style.overflow = "hidden";
      loader.classList.add("play");
      if (video) {
        const p = video.play();
        if (p && p.catch) p.catch(() => setTimeout(finish, 1500));
        video.addEventListener("ended", () => setTimeout(finish, 300));
        video.addEventListener("error", finish);
      }
      setTimeout(finish, 7000); // sécurité
      const skip = $(".skip", loader);
      if (skip) skip.addEventListener("click", finish, { once: true });
    }
  } else {
    body.classList.add("loaded");
    requestAnimationFrame(startReveals);
  }

  /* ---------- Hero : légère parallaxe des images ---------- */
  const visual = $(".hero-visual");
  if (visual && finePointer && !reduced) {
    const layers = $$(".hv, .chip", visual);
    window.addEventListener("mousemove", (e) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      layers.forEach((l, i) => {
        const d = (i % 3 + 1) * 8;
        l.style.translate = `${-x * d}px ${-y * d}px`;
      });
    });
  }

  /* ---------- En-tête ---------- */
  const header = $(".cm-header");
  let lastY = 0;
  const progress = $(".scroll-progress");
  const toTop = $(".to-top");
  const ringCircle = toTop ? $("circle", toTop) : null;
  function onScroll() {
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? y / max : 0;
    body.classList.toggle("topbar-hidden", y > 40);
    if (header) {
      header.classList.toggle("scrolled", y > 40);
      header.classList.toggle("hide", y > 400 && y > lastY && !body.classList.contains("menu-open"));
    }
    if (progress) progress.style.transform = `scaleX(${p})`;
    if (toTop) {
      toTop.classList.toggle("show", y > 600);
      if (ringCircle) ringCircle.style.strokeDashoffset = 160 - 160 * p;
    }
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); });

  /* ---------- Menu mobile ---------- */
  const burger = $(".burger");
  if (burger) {
    burger.addEventListener("click", () => {
      body.classList.toggle("menu-open");
      burger.setAttribute("aria-expanded", body.classList.contains("menu-open"));
      $$(".mobile-menu a").forEach((a, i) => (a.style.transitionDelay = body.classList.contains("menu-open") ? 0.25 + i * 0.06 + "s" : "0s"));
    });
    $$(".mobile-menu a").forEach((a) => a.addEventListener("click", () => body.classList.remove("menu-open")));
  }

  /* ---------- Curseur personnalisé ---------- */
  if (finePointer && !reduced) {
    const dot = document.createElement("div");
    const ring = document.createElement("div");
    dot.className = "cursor-dot";
    ring.className = "cursor-ring";
    body.append(dot, ring);
    let mx = 0, my = 0, rx = 0, ry = 0;
    window.addEventListener("mousemove", (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.transform = `translate(${mx}px, ${my}px) translate(-50%, -50%)`;
      body.classList.add("has-cursor");
    });
    document.addEventListener("mouseleave", () => body.classList.remove("has-cursor"));
    (function loop() {
      rx += (mx - rx) * 0.16; ry += (my - ry) * 0.16;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    })();
    document.addEventListener("mouseover", (e) => {
      if (e.target.closest("a, button, .filters li, [data-cursor]")) ring.classList.add("hover");
    });
    document.addEventListener("mouseout", (e) => {
      if (e.target.closest("a, button, .filters li, [data-cursor]")) ring.classList.remove("hover");
    });
  }

  /* ---------- Boutons magnétiques ---------- */
  if (finePointer && !reduced) {
    $$(".magnetic").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const x = e.clientX - r.left - r.width / 2;
        const y = e.clientY - r.top - r.height / 2;
        el.style.transform = `translate(${x * 0.25}px, ${y * 0.35}px)`;
      });
      el.addEventListener("mouseleave", () => (el.style.transform = ""));
    });
  }

  /* ---------- Découpage des titres en mots ---------- */
  $$("[data-split]").forEach((el) => {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/([ \t\n\r]+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^[ \t\n\r]+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span");
            w.className = "w";
            const inner = document.createElement("span");
            inner.style.setProperty("--i", i++);
            inner.textContent = part;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== "BR") {
          if (child.tagName === "EM") {
            const w = document.createElement("span");
            w.className = "w";
            const inner = document.createElement("span");
            inner.style.setProperty("--i", i++);
            child.replaceWith(w);
            inner.appendChild(child);
            w.appendChild(inner);
          } else {
            walk(child);
          }
        }
      });
    };
    walk(el);
    el.classList.add("split");
  });

  /* ---------- Apparition au défilement ---------- */
  var revealsStarted = false;
  function startReveals() {
    if (revealsStarted) return;
    revealsStarted = true;
    const targets = $$("[data-reveal], .split, .img-reveal, .bar-fill, .wordmark");
    if (!("IntersectionObserver" in window) || reduced) {
      targets.forEach((t) => { t.classList.add("in"); if (t.classList.contains("bar-fill")) t.style.transform = `scaleX(${t.dataset.value / 100})`; });
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          const t = en.target;
          t.classList.add("in");
          if (t.classList.contains("bar-fill")) t.style.transform = `scaleX(${(t.dataset.value || 0) / 100})`;
          io.unobserve(t);
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -6% 0px" }
    );
    targets.forEach((t) => io.observe(t));
  }

  /* ---------- Mots rotatifs ---------- */
  $$(".rotator").forEach((rot) => {
    const items = $$("span", rot);
    if (items.length < 2) return;
    let k = 0;
    items[0].classList.add("on");
    setInterval(() => {
      const cur = items[k];
      cur.classList.remove("on"); cur.classList.add("off");
      setTimeout(() => cur.classList.remove("off"), 800);
      k = (k + 1) % items.length;
      items[k].classList.add("on");
    }, 2400);
  });

  /* ---------- Projecteur sur les cartes ---------- */
  $$(".svc").forEach((card) =>
    card.addEventListener("mousemove", (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
    })
  );

  /* ---------- Liste expertise : image flottante ---------- */
  const float = $(".exp-float");
  if (float && finePointer) {
    const imgs = $$("img", float);
    let fx = 0, fy = 0, cx = 0, cy = 0;
    window.addEventListener("mousemove", (e) => { fx = e.clientX; fy = e.clientY; });
    (function loop() {
      cx += (fx - cx) * 0.12; cy += (fy - cy) * 0.12;
      float.style.left = cx + "px"; float.style.top = cy + "px";
      requestAnimationFrame(loop);
    })();
    $$(".exp-row").forEach((row, i) => {
      row.addEventListener("mouseenter", () => {
        float.classList.add("show");
        imgs.forEach((im, j) => im.classList.toggle("on", j === i));
      });
      row.addEventListener("mouseleave", () => float.classList.remove("show"));
    });
  }

  /* ---------- Marquees (duplication pour boucle parfaite) ---------- */
  $$(".marquee-text .track, .logos .track, .photo-strip .track").forEach((track) => {
    track.innerHTML += track.innerHTML;
  });

  /* ---------- Vidéo : lecture quand visible ---------- */
  $$("video[data-autoplay]").forEach((v) => {
    if (!("IntersectionObserver" in window)) return;
    new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { v.play().catch(() => {}); } else { v.pause(); }
      });
    }, { threshold: 0.25 }).observe(v);
  });

  /* ---------- Réseau animé (connexions) ---------- */
  $$("canvas.cm-network").forEach((canvas) => {
    const ctx = canvas.getContext("2d");
    const density = parseFloat(canvas.dataset.density || "1");
    let w, h, dpr, nodes = [], running = true, mouse = { x: -9999, y: -9999 };
    const palette = () => {
      const cs = getComputedStyle(root);
      return { blue: cs.getPropertyValue("--blue").trim() || "#2F86F0", red: cs.getPropertyValue("--red").trim() || "#E0263A", light: root.getAttribute("data-theme") === "light" };
    };
    let pal = palette();
    new MutationObserver(() => (pal = palette())).observe(root, { attributes: true, attributeFilter: ["data-theme"] });

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(90, (w * h) / 16000) * density);
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.28, vy: (Math.random() - 0.5) * 0.28,
        r: Math.random() * 1.6 + 0.6,
        c: Math.random() < 0.72 ? "b" : "r",
      }));
    }
    function hexA(hex, a) {
      const m = hex.replace("#", "");
      const n = parseInt(m.length === 3 ? m.split("").map((c) => c + c).join("") : m, 16);
      return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
    }
    const LINK = 140;
    function frame() {
      if (!running) return;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        a.x += a.vx; a.y += a.vy;
        if (a.x < 0 || a.x > w) a.vx *= -1;
        if (a.y < 0 || a.y > h) a.vy *= -1;
        const dxm = a.x - mouse.x, dym = a.y - mouse.y, dm = Math.hypot(dxm, dym);
        if (dm < 180) { a.x += (dxm / dm) * 0.6; a.y += (dym / dm) * 0.6; }
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < LINK) {
            const alpha = (1 - d / LINK) * (pal.light ? 0.22 : 0.3);
            ctx.strokeStyle = a.c === "r" && b.c === "r" ? hexA(pal.red, alpha) : hexA(pal.blue, alpha);
            ctx.lineWidth = 0.7;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        ctx.fillStyle = hexA(a.c === "r" ? pal.red : pal.blue, pal.light ? 0.6 : 0.85);
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    resize();
    window.addEventListener("resize", resize);
    const host = canvas.parentElement;
    host.addEventListener("mousemove", (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    });
    host.addEventListener("mouseleave", () => (mouse.x = mouse.y = -9999));
    if (reduced) { running = true; frame(); running = false; return; }
    new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        const was = running;
        running = en.isIntersecting;
        if (running && !was) requestAnimationFrame(frame);
      });
    }).observe(canvas);
    requestAnimationFrame(frame);
  });

  /* ---------- Demande de devis : envoi sans recharger la page ---------- */
  $$(".devis-form").forEach((form) => {
    const status = $(".devis-status", form);
    const show = (ok, msg) => {
      status.className = "devis-status " + (ok ? "ok" : "err");
      status.innerHTML = `<i class="bi ${ok ? "bi-check-circle" : "bi-exclamation-circle"}"></i> ${msg}`;
    };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const req = ["nom", "telephone", "message"].filter((n) => !form.elements[n].value.trim());
      if (req.length) { show(false, "Merci de renseigner votre nom, votre téléphone et votre besoin."); form.elements[req[0]].focus(); return; }
      form.classList.add("sending");
      try {
        const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { "X-Requested-With": "XMLHttpRequest" } });
        let data = {};
        try { data = await res.json(); } catch (_) {}
        if (res.ok && data.ok) { show(true, data.message); form.reset(); }
        else show(false, data.message || "L'envoi a échoué. Appelez-nous au +243 977 252 655.");
      } catch (_) {
        show(false, "Connexion impossible. Réessayez ou appelez-nous au +243 977 252 655.");
      } finally {
        form.classList.remove("sending");
      }
    });
  });

  /* ---------- Bibliothèques existantes ---------- */
  window.addEventListener("load", () => {
    if (window.GLightbox) GLightbox({ selector: ".glightbox" });
    if (window.PureCounter) new PureCounter();

    if (window.Swiper) {
      $$(".init-swiper").forEach((el) => {
        const cfgEl = $(".swiper-config", el);
        const cfg = cfgEl ? JSON.parse(cfgEl.innerHTML.trim()) : {};
        new Swiper(el, cfg);
      });
    }

    $$(".isotope-layout").forEach((wrap) => {
      const container = $(".isotope-container", wrap);
      if (!container || !window.Isotope) return;
      let iso;
      const go = () => {
        iso = new Isotope(container, {
          itemSelector: ".isotope-item",
          layoutMode: wrap.dataset.layout || "masonry",
          filter: wrap.dataset.defaultFilter || "*",
          sortBy: wrap.dataset.sort || "original-order",
        });
        $$("img", container).forEach((im) => im.addEventListener("load", () => iso && iso.layout()));
        const f = new URLSearchParams(location.search).get("filter");
        if (f) {
          const li = $(`.isotope-filters li[data-filter=".filter-${f}"]`, wrap);
          if (li) li.click();
        }
      };
      window.imagesLoaded ? imagesLoaded(container, go) : go();
      $$(".isotope-filters li", wrap).forEach((li) =>
        li.addEventListener("click", function () {
          const act = $(".isotope-filters .filter-active", wrap);
          if (act) act.classList.remove("filter-active");
          this.classList.add("filter-active");
          if (iso) iso.arrange({ filter: this.dataset.filter });
        })
      );
    });
  });
})();
