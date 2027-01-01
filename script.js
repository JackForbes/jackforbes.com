/* jackforbes.com. No dependencies. Sections: helpers, hero, trail, meadow. */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- Helpers ---------- */

  // Repeatable "random" numbers, so the landscape looks the same on every visit.
  const seeded = (salt) => (i) => {
    const s = Math.sin(i * 127.1 + salt) * 43758.5453;
    return s - Math.floor(s);
  };
  const rnd = seeded(4.3);

  // Runs step() once per frame until it returns false.
  const loop = (step) => {
    let id = 0;
    const tick = () => {
      id = step() ? requestAnimationFrame(tick) : 0;
    };
    return () => {
      if (!id && !calm.matches) id = requestAnimationFrame(tick);
    };
  };

  // Restarts a CSS animation that is driven by a class.
  const replay = (el, ...classes) => {
    el.classList.remove("is-walking", "is-returning", "is-drawing");
    void el.getBoundingClientRect();
    el.classList.add(...classes);
  };

  const pointer = { x: -9999, y: -9999 };

  // A filled silhouette: y = f(x) across the width, closed along the bottom.
  const land = (f, width, bottom) => {
    let d = `M0 ${bottom}`;
    for (let x = 0; x < width + 20; x += 20) d += `L${x} ${f(x).toFixed(1)}`;
    return `${d}V${bottom}Z`;
  };

  // One conifer standing at (x, y).
  const fir = (x, y, h) => {
    const tiers = 6;
    const p = (px, py) => `L${px.toFixed(1)} ${py.toFixed(1)}`;
    let right = "";
    let left = "";
    for (let i = 1; i <= tiers; i++) {
      const ty = y - h + (h * 0.94 * i) / tiers;
      const w = h * 0.2 * (0.12 + (0.88 * i) / tiers);
      right += p(x + w, ty) + p(x + w * 0.52, ty - h * 0.025);
      left = p(x - w * 0.52, ty - h * 0.025) + p(x - w, ty) + left;
    }
    return `M${x.toFixed(1)} ${(y - h).toFixed(1)}${right}${p(x + h * 0.02, y + 14)}${p(x - h * 0.02, y + 14)}${left}Z`;
  };

  /* ---------- Hero ---------- */

  const hero = $(".hero");
  const layers = $$("[data-scroll]", hero);

  // [x, y] of alternating valleys and peaks. Repeats every 1440px on wide windows.
  const RANGE = [
    [-10, 610],
    [70, 520],
    [128, 566],
    [236, 440],
    [300, 528],
    [352, 496],
    [470, 590],
    [566, 548],
    [640, 604],
    [742, 560],
    [838, 610],
    [930, 512],
    [986, 548],
    [1096, 424],
    [1176, 520],
    [1240, 482],
    [1330, 572],
    [1392, 530],
  ];

  // Big framing trees: [distance from the edge, height].
  const FRAME_LEFT = [
    [20, 290],
    [70, 470],
    [168, 340],
    [262, 236],
    [336, 150],
  ];
  const FRAME_RIGHT = [
    [8, 320],
    [62, 500],
    [160, 372],
    [246, 262],
    [322, 160],
  ];
  const FRAME_WIDE = [
    [410, 210],
    [500, 130],
  ];

  const heroLand = (W) => {
    const mid = W / 2;
    const off = (W - 1440) / 2;

    const range = [];
    for (let k = -1; k <= 1; k++) {
      RANGE.forEach(([x, y]) => {
        const px = x + k * 1440 + off;
        if (px > -400 && px < W + 400) range.push([px, y]);
      });
    }
    if (range[0][1] < range[1][1]) range.shift(); // start on a valley

    const peaks = `M${range[0][0]} 900L${range.map((p) => p.join(" ")).join("L")}L${range[range.length - 1][0]} 900Z`;
    let shade = "";
    let snow = "";
    for (let i = 1; i < range.length - 1; i += 2) {
      const [a, [px, py], b] = [range[i - 1], range[i], range[i + 1]];
      const toward = (q, t) => [px + (q[0] - px) * t, py + (q[1] - py) * t];
      shade += `M${px} ${py}L${b}L${b[0]} 700L${px - 14} 700L${px + 12} ${py + 70}L${px - 8} ${py + 38}Z`;
      const l = toward(a, 0.52);
      const r = toward(b, 0.42);
      const m = (l[1] + r[1]) / 2;
      snow += `M${px} ${py}L${l}L${l[0] + (px - l[0]) * 0.45} ${m - 14}L${px - 9} ${m + 14}L${px + 5} ${m - 10}L${r[0] - (r[0] - px) * 0.35} ${m + 6}L${r}Z`;
    }

    const hillY = (x) => 622 + 22 * Math.sin(x / 130) + 12 * Math.sin(x / 47 + 2);
    const farY = (x) => 728 + 24 * Math.sin(x / 210 + 1) + 5 * Math.sin(x / 40);
    const nearY = (x) => 806 - 32.2 * Math.cos((x / W) * Math.PI * 2) + 8 * Math.sin(x / 60);
    const frontY = (x) => 862 - 236 * Math.pow(Math.abs(x - mid) / mid, 2.2) + 5 * Math.sin(x / 50);

    let farWoods = land(farY, W, 900);
    for (let i = 0; i * 22 < W; i++) {
      const x = i * 22 + rnd(i) * 16;
      farWoods += fir(x, farY(x) + 4, 26 + rnd(i + 90) * 46);
    }
    let nearWoods = land(nearY, W, 900);
    for (let i = 0; i * 46 < W; i++) {
      const x = i * 46 + rnd(i + 200) * 34;
      nearWoods += fir(
        x,
        nearY(x) + 6,
        (54 + rnd(i + 290) * 74) * (0.6 + Math.min(0.8, Math.abs(x - mid) / 900)),
      );
    }
    let foreground = land(frontY, W, 900);
    const wide = off > 150 ? FRAME_WIDE : [];
    [...FRAME_LEFT, ...wide].forEach(([x, h]) => {
      foreground += fir(x, frontY(x) + 12, h);
    });
    [...FRAME_RIGHT, ...wide].forEach(([d, h]) => {
      foreground += fir(W - d, frontY(W - d) + 12, h);
    });

    return { peaks, shade, snow, hills: land(hillY, W, 900), farWoods, nearWoods, foreground };
  };

  const drawHero = (viewport) => {
    const W = Math.max(1440, Math.ceil((viewport * 1.14) / 40) * 40);
    if (drawHero.width === W) return;
    drawHero.width = W;
    const paths = heroLand(W);
    $$(".hero-land svg").forEach((svg) => {
      svg.setAttribute("viewBox", `0 0 ${W} 900`);
      svg.setAttribute("preserveAspectRatio", "xMidYMax slice");
    });
    $$("[data-land]", hero).forEach((p) => p.setAttribute("d", paths[p.dataset.land]));
  };

  // Parallax: layers sink at different rates on scroll and drift with the pointer.
  let drift = 0;
  let driftTarget = 0;
  const moveHero = loop(() => {
    const scrolled = clamp(-hero.getBoundingClientRect().top, 0, 900);
    drift += (driftTarget - drift) * 0.09;
    layers.forEach((el) => {
      el.style.transform = `translate3d(${(-drift * el.dataset.drift).toFixed(1)}px,${(scrolled * el.dataset.scroll).toFixed(1)}px,0)`;
    });
    return Math.abs(driftTarget - drift) > 0.002;
  });

  $(".wordmark").addEventListener("click", (e) => replay(e.currentTarget, "is-drawing"));

  /* ---------- Trail ---------- */

  const scene = $(".trail-scene");
  const strip = $(".pan-trail");
  const hiker = $(".hiker");
  const events = $$(".event");
  const OVERVIEW = -1;
  let current = OVERVIEW;

  // Height of the trail, in % of the scene, at x % along it.
  const trailY = (x) => 79 + 4 * Math.sin(x / 8.5 + 0.6) + 1.8 * Math.sin(x / 3.3);

  const silhouette = (f) => {
    const pts = ["0% 100%"];
    for (let x = 0; x <= 100; x++) pts.push(`${x}% ${f(x).toFixed(1)}%`);
    return `polygon(${pts.join(",")},100% 100%)`;
  };

  const buildTrail = () => {
    const zigzag = (x, n) => Math.abs(((x / n) % 2) - 1);
    $(".pan-ridge").style.clipPath = silhouette((x) => 43 + 9 * zigzag(x, 9) + 5 * zigzag(x, 3.7));
    $(".pan-hill").style.clipPath = silhouette((x) => 58 + 4 * Math.sin(x / 7) + 2 * Math.sin(x / 2.9));
    $(".ground").style.clipPath = silhouette(trailY);

    let d = "";
    for (let x = 0; x <= 100; x++) d += `${x ? "L" : "M"}${x} ${(trailY(x) + 1.5).toFixed(2)}`;
    $(".path path").setAttribute("d", d);

    for (let i = 0; i < 30; i++) {
      const x = i * 3.4 + rnd(i + 500) * 2;
      const h = 46 + rnd(i + 540) * 74;
      const tree = document.createElement("i");
      tree.className = "fir";
      tree.setAttribute("aria-hidden", "true");
      tree.style.cssText = `left:${x}%;bottom:${100 - trailY(x) - 1.2}%;width:${h * 0.44}px;height:${h}px;margin-left:${-h * 0.22}px;background:${x < 34 ? "#4a3355" : x < 66 ? "#1d4a63" : "#101a45"}`;
      strip.insertBefore(tree, $(".ground"));
    }

    return events.map((event, i) => {
      const { x, label } = event.dataset;
      const mark = document.createElement("div");
      mark.className = "landmark";
      mark.style.cssText = `left:${x}%;top:${trailY(+x) + 1.5}%`;
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", label);
      button.append(...$$(".art > *", event).map((n) => n.cloneNode(true)));
      button.addEventListener("click", () => goTo(i));
      const name = document.createElement("span");
      name.className = "label";
      name.setAttribute("aria-hidden", "true");
      name.textContent = label;
      mark.append(button, name);
      strip.insertBefore(mark, hiker);
      return mark;
    });
  };

  const landmarks = buildTrail();
  const firstIn = (zone) => events.findIndex((e) => e.dataset.zone === zone);
  const whereIs = (i) => (i === OVERVIEW ? 98.2 : +events[i].dataset.x);

  const placeHiker = () => {
    const x = whereIs(current);
    const zoomed = current !== OVERVIEW;
    hiker.style.left = zoomed ? `calc(${x}% + clamp(28px, 5.8vw, 80px))` : `calc(${x}% + 0px)`;
    hiker.style.top = `${trailY(zoomed ? x + 1.8 : x) + 1.5}%`;
  };

  function goTo(i) {
    if (i === current) return;
    const back = i !== OVERVIEW && whereIs(i) < whereIs(current);
    current = i;
    const zoomed = i !== OVERVIEW;
    const zone = zoomed ? events[i].dataset.zone : "all";

    scene.classList.toggle("is-zoomed", zoomed);
    if (zoomed) scene.style.setProperty("--cam", zone);
    events.forEach((e, n) => {
      e.hidden = n !== i;
    });
    landmarks.forEach((m, n) => m.classList.toggle("is-current", n === i));
    $(".trail-overview").hidden = zoomed;
    $(".trail-nav").hidden = !zoomed;
    $$(".trail-tabs button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.zone === zone)));
    placeHiker();
    replay(hiker, "is-walking", ...(back ? ["is-returning"] : []));
  }

  // The overview sits between the last stop and the first, so walking either way loops around.
  const walk = (step) => {
    const n = events.length + 1;
    goTo(((current + 1 + step + n) % n) - 1);
  };

  $$(".trail-tabs button, .zone").forEach((b) =>
    b.addEventListener("click", () => {
      goTo(b.dataset.zone === "all" ? OVERVIEW : firstIn(b.dataset.zone));
    }),
  );
  $$(".trail-nav button").forEach((b) => b.addEventListener("click", () => walk(+b.dataset.step)));

  // Arrow keys walk the trail while it is on screen or focused.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable]")) return;
    const trail = $(".trail");
    const box = trail.getBoundingClientRect();
    const inView = box.top < innerHeight * 0.7 && box.bottom > innerHeight * 0.3;
    if (!inView && !trail.contains(document.activeElement)) return;
    e.preventDefault();
    walk(e.key === "ArrowRight" ? 1 : -1);
  });

  placeHiker();

  /* ---------- Meadow ---------- */

  const meadow = $(".meadow-scene");
  const SVG = "http://www.w3.org/2000/svg";
  let bendy = []; // plants and butterflies that lean away from the pointer

  const dot = (x, y, r) =>
    `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0`;

  const frond = (n, bend) => {
    const at = (t) => [bend * t * t * n * 0.62, -n * t * (1 - 0.3 * Math.abs(bend) * t)];
    let leaves = "";
    for (let i = 1; i <= 17; i++) {
      const t = i / 17.5;
      const p = at(t);
      const q = at(t + 0.02);
      const angle = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const length = n * 0.3 * Math.pow(1 - t, 0.75) * Math.min(1, 0.45 + t * 3) + 3;
      const width = n * 0.022 + 1;
      [-1.05, 1.05].forEach((turn) => {
        const c = Math.cos(angle + turn);
        const s = Math.sin(angle + turn);
        const f = (u, v) => `${(p[0] + c * u - s * v).toFixed(1)} ${(p[1] + s * u + c * v).toFixed(1)}`;
        leaves += `M${f(0, 0)}Q${f(length * 0.4, width)} ${f(length, 0)}Q${f(length * 0.4, -width)} ${f(0, 0)}Z`;
      });
    }
    const tip = at(1)
      .map((v) => v.toFixed(1))
      .join(" ");
    return { leaves, stem: `M0 0Q${(bend * n * 0.1).toFixed(1)} ${(-n * 0.6).toFixed(1)} ${tip}` };
  };

  // Each species returns a stem plus two coloured shapes, rooted at 0,0 and growing up n px.
  const SPECIES = {
    fern(n, i) {
      const [dark, light] = rnd(i + 77) > 0.5 ? ["#1c6b57", "#3a8f63"] : ["#2c7d57", "#4fa36c"];
      const fronds = [-1.15, 1.1, -0.62, 0.56, 0.05].map((bend, k) => frond(n * (0.8 + 0.05 * k), bend));
      const pick = (odd) =>
        fronds
          .filter((_, k) => k % 2 === odd)
          .map((f) => f.leaves)
          .join("");
      return {
        stem: fronds.map((f) => f.stem).join(""),
        stemColor: dark,
        a: pick(0),
        aColor: dark,
        b: pick(1),
        bColor: light,
      };
    },
    lupine(n, i) {
      const [dark, light] = [
        ["#6d55c4", "#a68cf0"],
        ["#c9476f", "#f28f9c"],
        ["#8a70dc", "#cdbdfb"],
      ][i % 3];
      let stem = `M0 0V${-n}`;
      let a = "";
      let b = "";
      for (let k = 0; k < 11; k++) {
        const t = k / 10;
        const y = -n * (0.42 + 0.58 * t);
        const w = n * 0.075 * (1 - t * 0.8);
        const r = n * 0.036 * (1 - t * 0.5);
        a += dot(-w, y, r) + dot(w, y, r);
        b += dot(0, y - n * 0.02, r);
      }
      [-150, -115, -65, -30].forEach((deg) => {
        const rad = (deg * Math.PI) / 180;
        stem += `M0 ${(-n * 0.16).toFixed(1)}l${(Math.cos(rad) * n * 0.3).toFixed(1)} ${(Math.sin(rad) * n * 0.3).toFixed(1)}`;
      });
      return { stem, stemColor: "#2c7d57", a, aColor: dark, b, bColor: light };
    },
    poppy(n, i) {
      const r = n * 0.15;
      let a = "";
      for (let k = 0; k < 6; k++)
        a += dot(
          Math.cos((k * Math.PI) / 3) * r * 0.75,
          -n + Math.sin((k * Math.PI) / 3) * r * 0.75,
          r * 0.52,
        );
      const [petal, heart] = i % 2 ? ["#ff7f57", "#5a2f3a"] : ["#fff1e2", "#ffb03a"];
      return {
        stem: `M0 0Q${n * 0.08} ${-n * 0.5} 0 ${-n}`,
        stemColor: "#2c7d57",
        a,
        aColor: petal,
        b: dot(0, -n, r * 0.45),
        bColor: heart,
      };
    },
  };

  const plant = (species, x, y, n, i) => {
    const s = SPECIES[species](n, i);
    const root = document.createElementNS(SVG, "g");
    root.setAttribute("transform", `translate(${x.toFixed(0)} ${y.toFixed(0)})`);
    root.innerHTML = `<g><g class="sway" style="animation-duration:${(2.5 + rnd(i + 31) * 2.5).toFixed(1)}s"><path fill="none" stroke="${s.stemColor}" stroke-width="3" d="${s.stem}"/><path fill="${s.aColor}" d="${s.a}"/><path fill="${s.bColor}" d="${s.b}"/></g></g>`;
    return { root, bend: root.firstChild, x, y, height: n, lean: 0, speed: 0 };
  };

  const drawMeadow = (viewport) => {
    const W = Math.max(1440, Math.ceil(viewport / 40) * 40);
    if (drawMeadow.width === W) return;
    drawMeadow.width = W;
    const c = (W - 1440) / 2; // keeps the path, sun and walkers centred

    meadow.setAttribute("viewBox", `0 0 ${W} 560`);
    $$("[data-center]", meadow).forEach((g) => g.setAttribute("transform", `translate(${c} 0)`));

    const midY = (x) => 276 + 14 * Math.sin(x / 120) + 8 * Math.sin(x / 41);
    const frontY = (x) => 536 - 74 * Math.pow(Math.abs(x - 690 - c) / (690 + c), 1.6);
    let mid = land(midY, W, 560);
    for (let i = 0; i * 26 < W; i++) {
      const x = i * 26 + rnd(i + 900) * 18;
      if (Math.abs(x - 705 - c) > 60) mid += fir(x, midY(x) + 4, 34 + rnd(i + 950) * 50);
    }
    const shapes = {
      far: land(
        (x) =>
          236 -
          52 * Math.abs((((x - c + 3800) / 190 + 0.3) % 2) - 1) -
          26 * Math.abs((((x - c + 2840) / 71) % 2) - 1),
        W,
        560,
      ),
      mid,
      near: land((x) => 302 + 22 * Math.cos((x - 700 - c) / 240), W, 560),
      front: land(frontY, W, 560),
    };
    $$("[data-land]", meadow).forEach((p) => p.setAttribute("d", shapes[p.dataset.land]));

    const back = [];
    for (let i = 0; i * 32 < W; i++) {
      const x = i * 32 + rnd(i + 1000) * 20;
      if (Math.abs(x - 770 - c) < 190) continue; // leave the path clear
      back.push(
        plant(
          ["lupine", "poppy", "lupine", "fern"][i % 4],
          x,
          430 + rnd(i + 1040) * 60,
          54 + rnd(i + 1080) * 40,
          i,
        ),
      );
    }
    const front = [];
    for (let i = 0; i * 37 < W; i++) {
      const x = i * 37 + rnd(i + 1100) * 22;
      const edge = Math.min(1, Math.abs(x - 690 - c) / 690);
      front.push(
        plant(
          ["fern", "lupine", "fern", "poppy"][i % 4],
          x,
          frontY(x) + 26,
          (62 + edge * 130) * (0.85 + rnd(i + 1140) * 0.4),
          i,
        ),
      );
    }
    $("[data-plants=back]", meadow).replaceChildren(...back.map((p) => p.root));
    $("[data-plants=front]", meadow).replaceChildren(...front.map((p) => p.root));

    const butterflies = $$(".butterfly", meadow).map((root) => {
      const { e, f } = root.transform.baseVal.getItem(0).matrix;
      return {
        root,
        bend: root.firstElementChild,
        x: e + c,
        y: f,
        height: 0,
        flies: true,
        lean: 0,
        speed: 0,
        lift: 0,
        liftSpeed: 0,
      };
    });
    bendy = [...back, ...front, ...butterflies];
  };

  // Plants lean gently away from the pointer and ease back, with no bounce.
  const brushMeadow = loop(() => {
    const box = meadow.getBoundingClientRect();
    const m = meadow.getScreenCTM();
    if (!m || box.top > innerHeight || box.bottom < 0) return false;
    const px = (pointer.x - m.e) / m.a;
    const py = (pointer.y - m.f) / m.d;
    const ease = (value, speed, target) => (speed + (target - value) * 0.03) * 0.72;
    let moving = false;

    bendy.forEach((p) => {
      const dx = p.x - px;
      const dy = clamp(py, p.y - p.height, p.y) - py;
      const reach = p.flies ? 120 : 60 + p.height * 0.3;
      const near = Math.max(0, 1 - Math.hypot(dx, dy) / reach);
      const target = clamp(dx / 30, -1, 1) * near * (p.flies ? 60 : 15);
      p.speed = ease(p.lean, p.speed, target);
      p.lean += p.speed;
      if (p.flies) {
        p.liftSpeed = ease(p.lift, p.liftSpeed, -near * 55);
        p.lift += p.liftSpeed;
      }
      if (Math.abs(p.speed) + Math.abs(target - p.lean) > 0.05 || Math.abs(p.liftSpeed || 0) > 0.02)
        moving = true;
      p.bend.setAttribute(
        "transform",
        p.flies ? `translate(${p.lean.toFixed(1)} ${p.lift.toFixed(1)})` : `rotate(${p.lean.toFixed(2)})`,
      );
    });
    return moving;
  });

  /* ---------- Wiring ---------- */

  const fit = () => {
    const width = document.documentElement.clientWidth;
    drawHero(width);
    drawMeadow(width);
  };
  fit();
  addEventListener("resize", fit);

  addEventListener("pointermove", (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    driftTarget = e.clientX / innerWidth - 0.5;
    moveHero();
    brushMeadow();
  });
  document.documentElement.addEventListener("pointerleave", () => {
    pointer.x = pointer.y = -9999;
    brushMeadow();
  });
  addEventListener(
    "scroll",
    () => {
      moveHero();
      brushMeadow();
    },
    { passive: true },
  );
})();
