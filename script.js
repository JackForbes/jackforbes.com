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

  const olympics = (W, viewport) => {
    // The Olympic Mountains as seen from Sunset Hill Park, south to north: [x, y, snow].
    // Peaks have a snow value (how far it reaches down); valleys have 0; shoulders have none.
    const SKYLINE = [
      [118, 540, 0],
      [150, 508, 0.5], // Ellinor
      [162, 517, 0],
      [180, 493, 0.5], // Washington
      [208, 534, 0],
      [228, 512],
      [246, 495, 0.5], // Pershing
      [280, 532, 0],
      [298, 511, 0.4],
      [324, 539, 0],
      [356, 493, 0.5], // Skokomish
      [374, 517, 0],
      [398, 483, 0.5], // Stone
      [428, 506, 0],
      [466, 480],
      [504, 422, 0.72], // The Brothers, South Peak
      [525, 449, 0],
      [549, 414, 0.72], // The Brothers, North Peak
      [582, 468],
      [600, 490, 0],
      [614, 476, 0.4],
      [646, 524, 0],
      [668, 494, 0.55],
      [684, 507, 0],
      [698, 495, 0.55],
      [714, 512, 0],
      [744, 448, 0.34], // Jupiter
      [772, 478],
      [802, 516, 0],
      [826, 491, 0.6],
      [854, 513, 0],
      [882, 474],
      [908, 431, 0.6],
      [932, 445, 0],
      [962, 408, 0.62], // Constance
      [988, 451, 0],
      [1006, 424, 0.6], // Warrior Peaks
      [1026, 451, 0],
      [1046, 439, 0.5],
      [1074, 464, 0],
      [1094, 439, 0.45],
      [1128, 461, 0],
      [1152, 428, 0.45], // Buckhorn
      [1182, 449, 0],
      [1214, 425, 0.4],
      [1290, 468, 0],
      [1332, 445, 0.25],
      [1400, 484, 0],
    ];
    const BROTHERS = 526;
    const scale = Math.min(1.5, W / 1440);
    // Foothills carry on past both ends of the sign on wide windows.
    for (let k = 0; k < 7; k++) {
      SKYLINE.unshift([46 - k * 110, 542 + 4 * (k % 2), 0], [86 - k * 110, 512 + 5 * (k % 3), 0.2]);
      SKYLINE.push([1446 + k * 110, 470 + 7 * k, 0.15], [1508 + k * 110, 500 + 7 * k, 0]);
    }
    // Phones only see a slice of the range, so centre that slice on The Brothers.
    const centre = viewport < 760 ? BROTHERS : 720;
    const range = SKYLINE.map(([x, y, snow]) => [W / 2 + (x - centre) * scale, y, snow]);

    const pt = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
    const line = (points) => points.map(pt).join("L");
    // The ridge line from a summit, cut off once it has dropped to height y.
    const downTo = (points, y) => {
      const out = [points[0]];
      for (let i = 1; i < points.length; i++) {
        const [a, b] = [points[i - 1], points[i]];
        if (b[1] >= y) {
          out.push([a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]), y]);
          break;
        }
        out.push(b);
      }
      return out;
    };

    const peaks = `M${pt([range[0][0], 900])}L${line(range)}L${pt([range[range.length - 1][0], 900])}Z`;
    let shade = "";
    let snow = "";
    let snowShade = "";
    range.forEach((p, i) => {
      if (!p[2]) return;
      let l = i;
      let r = i;
      while (l > 0 && range[l][2] !== 0) l--;
      while (r < range.length - 1 && range[r][2] !== 0) r++;
      const right = range.slice(i, r + 1);
      const left = range.slice(l, i + 1).reverse();
      const [x, y] = p;
      const drop = Math.max(30, range[r][1] - y);
      const wide = range[r][0] - x;
      shade += `M${line(right)}L${line([
        [x + wide * 0.62, y + drop * 1.5],
        [x + wide * 0.4, y + drop * 2.1],
        [x + wide * 0.3, y + drop * 1.1],
        [x + wide * 0.08, y + drop * 0.8],
        [x - wide * 0.12, y + drop * 0.42],
      ])}Z`;
      // Deep winter: every cap reaches well below its marked line, with gullies running further down.
      const reach = Math.min(0.97, 0.34 + p[2] * 0.86);
      const a = downTo(left, y + (range[l][1] - y) * reach);
      const b = downTo(right, y + (range[r][1] - y) * reach);
      const [ax, ay] = a[a.length - 1];
      const [bx, by] = b[b.length - 1];
      const low = Math.max(ay, by);
      const cap = Math.max(34, low - y); // small peaks still get long chutes of snow
      const [west, east] = [x - ax, bx - x];
      const spur = [x + east * 0.1, low + cap * 0.06];
      const eastEdge = [
        [x + east * 0.3, low + cap * 0.62],
        [x + east * 0.46, low - cap * 0.02],
        [x + east * 0.66, low + cap * 0.3],
        [x + east * 0.8, low - cap * 0.12],
      ];
      snow += `M${line(a)}L${line([[ax + west * 0.2, low - cap * 0.08], [ax + west * 0.34, low + cap * 0.34], [ax + west * 0.48, low - cap * 0.04], [x - west * 0.26, low + cap * 0.72], [x - west * 0.08, low + cap * 0.02], spur])}L${line(eastEdge)}L${line(b.slice().reverse())}Z`;
      snowShade += `M${line(b)}L${line(eastEdge.slice().reverse())}L${line([spur, [x - east * 0.04, y + cap * 0.62], [x + east * 0.12, y + cap * 0.34]])}Z`;
    });

    return { peaks, shade, snow, snowShade };
  };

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

  const heroLand = (W, viewport) => {
    const mid = W / 2;
    const off = (W - 1440) / 2;

    const hillY = (x) => 598 + 17 * Math.sin(x / 130) + 10 * Math.sin(x / 47 + 2);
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

    return { ...olympics(W, viewport), hills: land(hillY, W, 900), farWoods, nearWoods, foreground };
  };

  const drawHero = (viewport) => {
    const W = Math.max(1440, Math.ceil((viewport * 1.14) / 40) * 40);
    const key = `${W} ${viewport < 760}`;
    if (drawHero.key === key) return;
    drawHero.key = key;
    const paths = heroLand(W, viewport);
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
      name.addEventListener("click", () => goTo(i));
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

  // Easter egg: up up down down left right left right B A sends Jack skiing down The Brothers.
  // getSlope() returns the mountain <svg>; getHero() the section to scroll back to.
  const skiEgg = (getSlope, getHero, stayStill) => {
    const CODE = [
      "arrowup",
      "arrowup",
      "arrowdown",
      "arrowdown",
      "arrowleft",
      "arrowright",
      "arrowleft",
      "arrowright",
      "b",
      "a",
    ];
    const NS = "http://www.w3.org/2000/svg";
    // Drawn facing right, standing at 0,0.
    const JACK = `<g class="ski-legs"><path fill="none" stroke="#3a4a92" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round" d="M-5 -20L1 -12L-4 -3"/><path fill="none" stroke="#5369c4" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" d="M-3 -20L5 -12L1 -3"/></g>
        <path fill="#141c46" d="M-9 -5H8Q11 -4 11 1H-9Z"/>
        <path fill="none" stroke="#c9342b" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" d="M-23 1.500H19Q25 1.5 28 -4"/>
        <g data-part="body"><path class="ski-scarf" fill="none" stroke="#c9342b" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" d="M0 -41Q-9 -45 -15 -40T-29 -42"/>
        <g data-part="back-arm"><path fill="none" stroke="#d98a1e" stroke-width="5.5" stroke-linecap="round" d="M2 -36L-7 -27"/><path stroke="#141c46" stroke-width="1.6" stroke-linecap="round" d="M-6 -29L-20 -6M-20.5 -10L-15 -7"/></g>
        <path fill="#ffb03a" d="M-9 -22C-11 -34 -6 -42 2 -42C9 -42 10 -35 7 -28L4 -18C0 -16 -7 -17 -9 -22Z"/>
        <path fill="#f7c6a5" d="M0 -44H7V-38H0Z"/><path fill="none" stroke="#c9342b" stroke-width="5" stroke-linecap="round" d="M-1 -41Q4 -38 8 -41"/>
        <circle cx="5" cy="-52" r="9.5" fill="#f7c6a5"/><circle cx="15" cy="-50" r="2" fill="#f0b795"/><circle cx="1" cy="-50" r="2" fill="#f0b795"/>
        <path fill="none" stroke="#b5543f" stroke-width="1.5" stroke-linecap="round" d="M8.5 -47Q11.5 -44 14 -47.5"/>
        <path fill="#c98f52" d="M-5 -49C-9 -61 3 -66 11 -63C17 -62 18 -56 15.5 -55C10 -57 7 -55 5 -54C4 -51 2 -49 1 -46C-3 -45 -4 -46 -5 -49Z"/>
        <path fill="#141c46" d="M-4.5 -54L6 -56V-51L-4 -51Z"/><rect x="5" y="-56.5" width="11.5" height="7" rx="3.2" fill="#141c46"/><rect x="6.8" y="-55" width="8" height="4" rx="2" fill="#63c7e6"/>
        <g data-part="arm"><path fill="none" stroke="#f0991f" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" d="M1 -36L4 -28L12 -27"/><circle cx="13" cy="-27" r="3" fill="#24346a"/><path stroke="#141c46" stroke-width="1.6" stroke-linecap="round" d="M13 -29L3 -3M0 -7L6.5 -5"/></g></g>`;

    let pressed = [];
    let busy = false;

    const ski = () => {
      const svg = getSlope();
      if (busy || !svg) return;
      busy = true;
      const W = svg.viewBox.baseVal.width;
      const phone = document.documentElement.clientWidth < 760;
      const scale = Math.min(1.5, W / 1440);
      const sx = (x) => W / 2 + (x - (phone ? 526 : 720)) * scale; // same mapping as the skyline
      const p = (x, y) => `${sx(x).toFixed(1)} ${y}`;
      const make = (tag, attrs) => {
        const el = document.createElementNS(NS, tag);
        Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
        return el;
      };

      const stage = make("g", { "data-skier": "" });
      // Linked turns down the face of the North Peak, ending at a little jump.
      const run = make("path", {
        fill: "none",
        stroke: "#fffaf2",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
        d: `M${p(549, 414)}C${p(556, 424)} ${p(578, 446)} ${p(573, 459)}C${p(568, 472)} ${p(512, 462)} ${p(503, 480)}C${p(495, 497)} ${p(590, 489)} ${p(596, 508)}C${p(601, 525)} ${p(497, 513)} ${p(490, 532)}C${p(485, 547)} ${p(535, 557)} ${p(566, 545)}`,
      });
      const gap = run.cloneNode();
      gap.setAttribute("stroke", "#c98a92");
      gap.setAttribute("stroke-width", 1.5);
      const snow = make("g", { fill: "#fffaf2" });
      const jack = make("g", {});
      jack.innerHTML = JACK;
      stage.append(run, gap, snow, jack);
      svg.append(stage);
      const part = (name) => jack.querySelector(`[data-part=${name}]`);

      const length = run.getTotalLength();
      [run, gap].forEach((el) => {
        el.style.strokeDasharray = `0 ${length + 9}`;
      });
      const size = phone ? 0.78 : 0.86;
      const place = (x, y, face, turn, grow = 1) => {
        jack.setAttribute(
          "transform",
          `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(face * size * grow).toFixed(3)} ${(size * grow).toFixed(3)}) rotate(${turn.toFixed(1)})`,
        );
      };
      const clear = () => {
        stage.remove();
        busy = false;
      };
      const top = run.getPointAtLength(0);

      if (stayStill()) {
        // reduced motion: he just stands on the summit for a while
        place(top.x, top.y, 1, 0);
        setTimeout(clear, 4000);
        return;
      }

      const flakes = [];
      const puff = (x, y, n, push, lift) => {
        for (let i = 0; i < n; i++) {
          const el = make("circle", { r: 1 + Math.random() * 2.2 });
          snow.append(el);
          flakes.push({
            el,
            x,
            y,
            vx: push * (0.3 + Math.random()) + (Math.random() - 0.5) * 40,
            vy: -lift * (0.3 + Math.random()),
            age: 0,
          });
        }
      };

      const RISE = 500;
      const WAVE = 1900;
      const RUN = 4300;
      const AIR = 1250;
      let start = 0;
      let last = 0;
      let face = 1;
      let tilt = 0;
      let side = 1;
      let landed = false;
      const end = run.getPointAtLength(length);

      const frame = (now) => {
        if (!start) start = last = now;
        const t = now - start;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;

        if (t < WAVE) {
          const r = Math.min(1, t / RISE);
          const grow = 1 + 2.7 * (r - 1) ** 3 + 1.7 * (r - 1) ** 2; // pops up with a small overshoot
          place(
            top.x,
            top.y - (t > RISE ? Math.abs(Math.sin((t - RISE) / 150)) * 3 : 0),
            1,
            0,
            Math.max(0.01, grow),
          );
          const wave = t > RISE ? -112 + 22 * Math.sin(t / 85) : -112 * r;
          part("arm").setAttribute(
            "transform",
            `rotate(${(t > WAVE - 200 ? wave * ((WAVE - t) / 200) : wave).toFixed(1)} 1 -36)`,
          );
        } else if (t < WAVE + RUN) {
          const k = (t - WAVE) / RUN;
          const d = length * (0.45 * k * k + 0.55 * k); // picks up speed
          const a = run.getPointAtLength(d);
          const b = run.getPointAtLength(Math.min(length, d + 4));
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const going = Math.max(-1, Math.min(1, (dx / (Math.hypot(dx, dy) || 1)) * 2.2));
          face += (going - face) * Math.min(1, dt * 14);
          tilt +=
            (Math.max(-20, Math.min(34, (Math.atan2(dy, Math.abs(dx)) * 180) / Math.PI)) - tilt) *
            Math.min(1, dt * 12);
          const shown = Math.abs(face) < 0.3 ? 0.3 * (Math.sign(face) || 1) : face;
          place(a.x, a.y, shown, tilt);
          part("arm").setAttribute("transform", `rotate(${(8 * Math.sin(t / 130)).toFixed(1)} 1 -36)`);
          part("body").setAttribute(
            "transform",
            `translate(0 ${(2.5 * (1 - Math.abs(face))).toFixed(1)}) rotate(${(10 + 3 * Math.sin(t / 160)).toFixed(1)} -4 -20)`,
          );
          [run, gap].forEach((el) => {
            el.style.strokeDasharray = `${d} ${length + 9}`;
          });
          if (Math.abs(face) > 0.2 && Math.sign(face) !== side) {
            side = Math.sign(face);
            puff(a.x, a.y, 16, -side * 75, 60);
          } else if (Math.random() < 0.35) puff(a.x - face * 14, a.y, 1, -face * 30, 22);
        } else if (t < WAVE + RUN + AIR) {
          // Off the jump, one backflip, and down behind the foothills.
          const k = (t - WAVE - RUN) / AIR;
          const x = end.x + 92 * scale * k;
          const y = end.y - 190 * k + 300 * k * k;
          const spin = k < 0.12 ? 0 : Math.min(1, (k - 0.12) / 0.62);
          const r = (-360 * (spin * spin * (3 - 2 * spin)) * Math.PI) / 180;
          const c = -24 * size; // spin about his middle, not his skis
          place(x + Math.sin(r) * -c, y + c - Math.cos(r) * c, 1, (r * 180) / Math.PI - 14 + 34 * k);
          part("arm").setAttribute(
            "transform",
            `rotate(${(-95 * Math.sin(Math.min(1, k * 1.3) * Math.PI)).toFixed(1)} 1 -36)`,
          );
        } else if (!landed) {
          landed = true;
          jack.remove();
          puff(end.x + 92 * scale, end.y + 60, 34, 10, 210);
        }

        for (let i = flakes.length - 1; i >= 0; i--) {
          const f = flakes[i];
          f.age += dt;
          f.vy += 190 * dt;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          const life = landed ? 1.5 : 0.8;
          if (f.age > life) {
            f.el.remove();
            flakes.splice(i, 1);
            continue;
          }
          f.el.setAttribute("cx", f.x.toFixed(1));
          f.el.setAttribute("cy", f.y.toFixed(1));
          f.el.setAttribute("opacity", (1 - f.age / life).toFixed(2));
        }

        const over = t - (WAVE + RUN + AIR);
        if (over > 1200) stage.style.opacity = Math.max(0, 1 - (over - 1200) / 1200);
        if (over > 2400) clear();
        else requestAnimationFrame(frame);
      };

      const hero = getHero();
      const away = Math.abs(hero.getBoundingClientRect().top) > 4; // the code's own arrows scroll the page a little
      if (away) hero.scrollIntoView({ behavior: "smooth" });
      place(top.x, top.y, 1, 0, 0.01);
      setTimeout(() => requestAnimationFrame(frame), away ? 900 : 150);
    };

    // Returns true when the key belongs to the code, so the trail ignores those arrows.
    return (e) => {
      if (
        e.metaKey ||
        e.ctrlKey ||
        e.altKey ||
        e.target?.closest?.("input, textarea, select, [contenteditable]")
      )
        return false;
      pressed = [...pressed, (e.key || "").toLowerCase()].slice(-CODE.length);
      if (pressed.join() === CODE.join()) {
        pressed = [];
        ski();
        return true;
      }
      for (let n = 9; n >= 5; n--) if (pressed.slice(-n).join() === CODE.slice(0, n).join()) return true;
      return false;
    };
  };

  const egg = skiEgg(
    () => $(".hero-land svg"),
    () => hero,
    () => calm.matches,
  );
  document.addEventListener("keydown", (e) => {
    if (egg(e)) e.preventDefault();
  });

  // Fetch the photos as the trail comes near, so each is ready before its stop is opened.
  const photos = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      photos.disconnect();
      $$(".event .photo").forEach((img) => {
        img.loading = "eager";
      });
    },
    { rootMargin: "800px" },
  );
  photos.observe($(".trail"));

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
  let bendy = []; // plants and bees that lean away from the pointer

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

  // Pacific Northwest natives. Each returns a stem, leaves in the stem colour,
  // and two coloured shapes (a, b), rooted at 0,0 and growing up about n px.
  const blade = (x, y, length, degrees, width) => {
    const angle = (degrees * Math.PI) / 180;
    const [c, s] = [Math.cos(angle), Math.sin(angle)];
    const f = (u, v) => `${(x + c * u - s * v).toFixed(1)} ${(y + s * u + c * v).toFixed(1)}`;
    return `M${f(0, 0)}Q${f(length * 0.5, width)} ${f(length, 0)}Q${f(length * 0.5, -width)} ${f(0, 0)}Z`;
  };
  const blades = (x, y, length, width, angles) =>
    angles.map((deg) => blade(x, y, length, deg, width)).join("");
  const xy = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;

  const FLORA = {
    swordFern(n, i) {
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
        leaves: "",
        a: pick(0),
        aColor: dark,
        b: pick(1),
        bColor: light,
      };
    },
    lupine(n, i) {
      const [aColor, bColor] = [
        ["#6d55c4", "#a68cf0"],
        ["#4c5cc8", "#98a9f5"],
        ["#8a70dc", "#cdbdfb"],
      ][i % 3];
      let stem = `M0 0V${-n}`;
      let leaves = "";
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
      [
        [-0.2, -0.3],
        [0.22, -0.34],
        [0.14, -0.2],
      ].forEach(([lx, ly]) => {
        stem += `M0 ${(-n * 0.1).toFixed(1)}L${xy(n * lx, n * ly)}`;
        leaves += blades(n * lx, n * ly, n * 0.13, n * 0.035, [-165, -128, -90, -52, -15, 35, 145]);
      });
      return { stem, stemColor: "#2c7d57", leaves, a, aColor, b, bColor };
    },
    fireweed(n) {
      let leaves = "";
      let a = "";
      let b = "";
      for (let k = 0; k < 11; k++)
        leaves += blade(0, -n * (0.08 + 0.045 * k), n * (0.24 - 0.008 * k), k % 2 ? -28 : -152, n * 0.022);
      for (let k = 0; k < 9; k++) {
        const t = k / 9;
        const side = k % 2 ? 1 : -1;
        const x = side * n * 0.085 * (1 - t * 0.55);
        const y = -n * (0.58 + 0.28 * t);
        a += blades(x, y, n * 0.062 * (1 - t * 0.35), n * 0.03, [-90, 0, 90, 180]);
        b += dot(x, y, n * 0.014);
      }
      for (let k = 0; k < 7; k++)
        a += blade(0, -n * (0.85 + 0.02 * k), n * (0.085 - 0.008 * k), k % 2 ? -38 : -142, n * 0.014);
      return {
        stem: `M0 0V${(-n).toFixed(1)}`,
        stemColor: "#3a7a4f",
        leaves,
        a,
        aColor: "#d1478f",
        b,
        bColor: "#ffd3e6",
      };
    },
    columbine(n) {
      let stem = `M0 0V${(-n * 0.55).toFixed(1)}`;
      let leaves = "";
      let a = "";
      let b = "";
      [
        [0.02, -0.96, 1],
        [-0.24, -0.74, 0.86],
        [0.27, -0.7, 0.8],
      ].forEach(([fx, fy, size]) => {
        const [x, y, r] = [n * fx, n * fy, n * 0.095 * size];
        stem += `M0 ${(-n * 0.4).toFixed(1)}Q${xy(x * 0.25, y - r * 3.2)} ${xy(x, y - r * 0.4)}`;
        [-118, -99, -81, -62].forEach((deg) => {
          const rad = (deg * Math.PI) / 180;
          a +=
            blade(x, y, r * 1.75, deg, r * 0.3) +
            dot(x + Math.cos(rad) * r * 1.7, y + Math.sin(rad) * r * 1.7, r * 0.17);
        });
        a += blades(x, y, r * 1.5, r * 0.5, [12, 48, 132, 168]);
        b +=
          blades(x, y, r * 1.05, r * 0.42, [62, 90, 118]) +
          blades(x, y + r * 0.5, r * 1.3, r * 0.07, [76, 90, 104]);
      });
      [
        [-0.16, -0.12],
        [0.17, -0.16],
        [0.02, -0.24],
      ].forEach(([lx, ly]) => {
        stem += `M0 0L${xy(n * lx, n * ly)}`;
        leaves +=
          dot(n * lx - n * 0.045, n * ly, n * 0.045) +
          dot(n * lx + n * 0.045, n * ly, n * 0.045) +
          dot(n * lx, n * ly - n * 0.05, n * 0.05);
      });
      return { stem, stemColor: "#3a8f63", leaves, a, aColor: "#e2452f", b, bColor: "#ffc23d" };
    },
    trillium(n) {
      const y = -n * 0.62;
      const top = -n * 0.84;
      return {
        stem: `M0 0V${top.toFixed(1)}`,
        stemColor: "#4fa36c",
        leaves: blades(0, y, n * 0.5, n * 0.26, [-172, -8]) + blade(0, y, n * 0.4, 82, n * 0.25),
        a: blades(0, top, n * 0.36, n * 0.2, [-90, 28, 152]),
        aColor: "#fff6ea",
        b: dot(0, top, n * 0.055) + blades(0, top, n * 0.12, n * 0.025, [-90, 28, 152]),
        bColor: "#ffb03a",
      };
    },
    camas(n) {
      let a = "";
      let b = "";
      for (let k = 0; k < 9; k++) {
        const t = k / 8;
        const x = (k % 2 ? 1 : -1) * n * 0.075 * (1 - t);
        const y = -n * (0.52 + 0.4 * t);
        a += blades(x, y, n * (0.105 - 0.05 * t), n * 0.018, [-90, -30, 30, 90, 150, 210]);
        b += dot(x, y, n * 0.013);
      }
      return {
        stem: `M0 0V${(-n * 0.97).toFixed(1)}`,
        stemColor: "#4a8a5a",
        leaves:
          blade(0, 0, n * 0.62, -112, n * 0.03) +
          blade(0, 0, n * 0.56, -66, n * 0.03) +
          blade(0, 0, n * 0.44, -130, n * 0.03),
        a,
        aColor: "#6a7cf0",
        b,
        bColor: "#ffe08a",
      };
    },
    bleedingHeart(n) {
      let a = "";
      let b = "";
      const fronds = [-0.95, 0.9, -0.3].map((bend) => frond(n * 0.58, bend));
      for (let k = 0; k < 5; k++) {
        const t = k / 4;
        const x = n * (0.06 + 0.5 * t);
        const y = -n * (0.93 - 0.3 * t * t);
        const r = n * (0.068 - 0.007 * k);
        const p = (u, v) => xy(x + u * r, y + v * r);
        a += `M${p(0, 2.3)}C${p(-1.9, 0.9)} ${p(-1.2, -0.7)} ${p(0, 0.15)}C${p(1.2, -0.7)} ${p(1.9, 0.9)} ${p(0, 2.3)}Z`;
        b += blade(x, y + r * 1.9, r * 1.1, 90, r * 0.5);
      }
      return {
        stem: `M0 0Q${xy(-n * 0.06, -n * 1.02)} ${xy(n * 0.12, -n * 0.95)}T${xy(n * 0.58, -n * 0.64)}${fronds.map((f) => f.stem).join("")}`,
        stemColor: "#5f9d6e",
        leaves: fronds.map((f) => f.leaves).join(""),
        a,
        aColor: "#e8628f",
        b,
        bColor: "#ffd6e1",
      };
    },
    oregonGrape(n) {
      let leaves = "";
      let a = "";
      let b = "";
      [0.2, 0.34, 0.48, 0.62].forEach((h, k) => {
        leaves += blades(0, -n * h, n * (0.36 - 0.04 * k), n * 0.1, [-162, -18]);
      });
      leaves += blades(0, -n * 0.68, n * 0.26, n * 0.08, [-130, -50]);
      [
        [-0.07, 0.8],
        [0.07, 0.8],
        [0, 0.86],
        [-0.05, 0.92],
        [0.055, 0.92],
        [0, 0.98],
        [-0.1, 0.74],
        [0.1, 0.74],
      ].forEach(([x, y], k) => {
        k % 3 ? (a += dot(n * x, -n * y, n * 0.042)) : (b += dot(n * x, -n * y, n * 0.046));
      });
      return {
        stem: `M0 0V${(-n * 0.94).toFixed(1)}`,
        stemColor: "#1f6a4d",
        leaves,
        a,
        aColor: "#ffc23d",
        b,
        bColor: "#ffe08a",
      };
    },
  };
  // Natural heights relative to each other.
  const SIZE = {
    swordFern: 1,
    lupine: 1,
    fireweed: 1.22,
    columbine: 1,
    trillium: 0.52,
    camas: 0.92,
    bleedingHeart: 0.86,
    oregonGrape: 0.84,
  };

  // Planting order along the meadow: behind the path, and in front.
  const BACK_ROW = [
    "lupine",
    "camas",
    "fireweed",
    "swordFern",
    "columbine",
    "camas",
    "lupine",
    "trillium",
    "oregonGrape",
  ];
  const FRONT_ROW = [
    "swordFern",
    "lupine",
    "swordFern",
    "columbine",
    "trillium",
    "swordFern",
    "fireweed",
    "oregonGrape",
    "swordFern",
    "bleedingHeart",
    "camas",
  ];
  const inFront = { swordFern: 0, trillium: 2, bleedingHeart: 2, oregonGrape: 2 }; // low growers go in front

  const plant = (species, x, y, size, i) => {
    const n = size * SIZE[species];
    const s = FLORA[species](n, i);
    const root = document.createElementNS(SVG, "g");
    root.setAttribute("transform", `translate(${x.toFixed(0)} ${y.toFixed(0)})`);
    root.innerHTML = `<g><g class="sway" style="animation-duration:${(2.5 + rnd(i + 31) * 2.5).toFixed(1)}s"><path fill="none" stroke="${s.stemColor}" stroke-width="3" d="${s.stem}"/><path fill="${s.stemColor}" d="${s.leaves}"/><path fill="${s.aColor}" d="${s.a}"/><path fill="${s.bColor}" d="${s.b}"/></g></g>`;
    return { root, species, bend: root.firstChild, x, y, height: n, lean: 0, speed: 0 };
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
        plant(BACK_ROW[i % BACK_ROW.length], x, 430 + rnd(i + 1040) * 60, 54 + rnd(i + 1080) * 40, i),
      );
    }
    const front = [];
    for (let i = 0; i * 37 < W; i++) {
      const x = i * 37 + rnd(i + 1100) * 22;
      const edge = Math.min(1, Math.abs(x - 690 - c) / 690);
      front.push(
        plant(
          FRONT_ROW[i % FRONT_ROW.length],
          x,
          frontY(x) + 26,
          (62 + edge * 130) * (0.85 + rnd(i + 1140) * 0.4),
          i,
        ),
      );
    }
    const depth = (p) => inFront[p.species] ?? 1;
    front.sort((a, b) => depth(a) - depth(b));
    $("[data-plants=back]", meadow).replaceChildren(...back.map((p) => p.root));
    $("[data-plants=front]", meadow).replaceChildren(...front.map((p) => p.root));

    const bees = $$(".bee", meadow).map((root) => {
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
    bendy = [...back, ...front, ...bees];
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
