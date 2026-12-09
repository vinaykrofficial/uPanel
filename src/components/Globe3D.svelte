<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { WORLD_MAP } from '../lib/worldData';
  import type { GeoCountry } from '../lib/telemetry';

  export let countries: GeoCountry[] = [];

  let canvas: HTMLCanvasElement | undefined;
  let wrap: HTMLDivElement | undefined;
  let lam = 78;
  let phi = 18;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let ro: ResizeObserver | undefined;
  let mo: MutationObserver | undefined;

  const rad = Math.PI / 180;
  const LAND: [number, number, number][] = [];
  WORLD_MAP.rows.forEach((r, ri) => {
    const lat = WORLD_MAP.lat0 - ri * WORLD_MAP.step;
    const bits = [...r].map((h) => parseInt(h, 16).toString(2).padStart(4, '0')).join('');
    const dl = WORLD_MAP.step / Math.max(0.2, Math.cos(lat * rad));
    for (let lon = -180 + dl / 2; lon < 180; lon += dl) {
      const idx = Math.floor((lon + 180) / WORLD_MAP.step);
      if (bits[idx] === '1') {
        LAND.push([lon * rad, Math.sin(lat * rad), Math.cos(lat * rad)]);
      }
    }
  });

  function slerp(a: [number, number], b: [number, number], t: number): [number, number, number] {
    const vec = (q: [number, number]) => [
      Math.cos(q[1] * rad) * Math.cos(q[0] * rad),
      Math.cos(q[1] * rad) * Math.sin(q[0] * rad),
      Math.sin(q[1] * rad)
    ];
    const A = vec(a);
    const B = vec(b);
    const d = Math.acos(Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]));
    const s = Math.sin(d) || 1;
    const k1 = Math.sin((1 - t) * d) / s;
    const k2 = Math.sin(t * d) / s;
    const P = [k1 * A[0] + k2 * B[0], k1 * A[1] + k2 * B[1], k1 * A[2] + k2 * B[2]];
    return [Math.atan2(P[1], P[0]) / rad, Math.asin(Math.max(-1, Math.min(1, P[2]))) / rad, d];
  }

  function draw() {
    if (!canvas || !wrap) return;
    const W = wrap.clientWidth || 420;
    const H = 290;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const c = canvas.getContext('2d');
    if (!c) return;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);

    const isDark = document.documentElement.dataset.theme === 'dark';
    const R = Math.min(W / 2 - 22, H / 2 - 18);
    const cx = W / 2;
    const cy = H / 2;

    const proj = (lon: number, lat: number, h = 1) => {
      const l = lon * rad - lam * rad;
      const p = lat * rad;
      const f0 = phi * rad;
      const cp = Math.cos(p);
      const sp = Math.sin(p);
      const X = cp * Math.sin(l);
      const Y = Math.cos(f0) * sp - Math.sin(f0) * cp * Math.cos(l);
      const Z = Math.sin(f0) * sp + Math.cos(f0) * cp * Math.cos(l);
      return [cx + R * h * X, cy - R * h * Y, Z] as const;
    };

    const grad = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
    grad.addColorStop(0, isDark ? '#1c2433' : '#e8eef7');
    grad.addColorStop(1, isDark ? '#11151d' : '#d6e1f2');
    c.beginPath();
    c.arc(cx, cy, R, 0, Math.PI * 2);
    c.fillStyle = grad;
    c.fill();
    c.strokeStyle = isDark ? '#2a3344' : '#c0cde0';
    c.lineWidth = 1;
    c.stroke();

    c.fillStyle = isDark ? '#64748b' : '#475569';
    const l0 = lam * rad;
    const f0 = phi * rad;
    const sf = Math.sin(f0);
    const cf = Math.cos(f0);
    const dotSize = Math.max(1.1, R * WORLD_MAP.step * rad * 0.28);

    for (const [lon, sp, cp] of LAND) {
      const l = lon - l0;
      const cl = Math.cos(l);
      const Z = sf * sp + cf * cp * cl;
      if (Z <= 0) continue;
      const X = cp * Math.sin(l);
      const Y = cf * sp - sf * cp * cl;
      c.globalAlpha = 0.25 + 0.75 * Z;
      c.beginPath();
      c.arc(cx + R * X, cy - R * Y, dotSize * (0.55 + 0.45 * Z), 0, Math.PI * 2);
      c.fill();
    }

    c.globalAlpha = 1;
    const home = WORLD_MAP.centers.IN;
    const homeProj = proj(home[0], home[1]);

    for (const g of countries) {
      if (g.code === 'IN') continue;
      const dest = WORLD_MAP.centers[g.code];
      if (!dest) continue;
      if (homeProj[2] > 0.05) {
        c.strokeStyle = isDark ? '#4c8ff7' : '#006fff';
        c.lineWidth = 1.3 + Math.min(3, g.pct / 8);
        c.globalAlpha = 0.45 + Math.min(0.5, g.pct / 25);
        c.beginPath();
        let pen = false;
        for (let i = 0; i <= 48; i++) {
          const t = i / 48;
          const [lo, la, d] = slerp(home, dest, t);
          const h = 1 + Math.sin(Math.PI * t) * Math.min(0.12, d * 0.09);
          const [x, y, z] = proj(lo, la, h);
          if (z > 0.02) {
            if (pen) c.lineTo(x, y);
            else c.moveTo(x, y);
            pen = true;
          } else {
            pen = false;
          }
        }
        c.stroke();
      }

      const [px, py, pz] = proj(dest[0], dest[1]);
      if (pz > 0.08) {
        c.globalAlpha = 1;
        c.fillStyle = isDark ? '#4c8ff7' : '#006fff';
        c.beginPath();
        c.arc(px, py, 4, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
        c.font = '600 11px system-ui, sans-serif';
        c.fillText(`${g.code} ${g.pct}%`, px + 7, py + 4);
      }
    }

    if (homeProj[2] > 0.05) {
      c.globalAlpha = 1;
      c.fillStyle = '#22c55e';
      c.beginPath();
      c.arc(homeProj[0], homeProj[1], 5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
      c.font = '700 11px system-ui, sans-serif';
      c.fillText('IN (Home)', homeProj[0] + 8, homeProj[1] + 4);
    }
  }

  export function rotateTo(code: string) {
    const ll = WORLD_MAP.centers[code];
    if (!ll) return;
    const l0 = lam;
    const p0 = phi;
    const dl = ((ll[0] - l0 + 540) % 360) - 180;
    const dp = Math.max(-35, Math.min(45, ll[1] * 0.7)) - p0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 600);
      const e = 1 - Math.pow(1 - k, 3);
      lam = l0 + dl * e;
      phi = p0 + dp * e;
      draw();
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function onDown(e: PointerEvent) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas?.setPointerCapture(e.pointerId);
  }

  function onMove(e: PointerEvent) {
    if (!dragging) return;
    lam -= (e.clientX - lastX) * 0.45;
    phi = Math.max(-65, Math.min(65, phi + (e.clientY - lastY) * 0.45));
    lastX = e.clientX;
    lastY = e.clientY;
    draw();
  }

  function onUp() {
    dragging = false;
  }

  onMount(() => {
    draw();
    if (wrap && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(draw);
      ro.observe(wrap);
    }
    mo = new MutationObserver(draw);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  });
  onDestroy(() => {
    ro?.disconnect();
    mo?.disconnect();
  });
</script>

<div class="globe-shell">
  <div bind:this={wrap} class="globe-box">
    <canvas
      bind:this={canvas}
      style="width:100%;height:290px;display:block;cursor:{dragging ? 'grabbing' : 'grab'};touch-action:none"
      on:pointerdown={onDown}
      on:pointermove={onMove}
      on:pointerup={onUp}
      on:pointercancel={onUp}
    ></canvas>
  </div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px;align-items:center">
    <span class="muted" style="font-size:12px">Rotate to:</span>
    {#each countries as g}
      <button type="button" class="btn sm" on:click={() => rotateTo(g.code)}>
        {g.code} ({g.pct}%)
      </button>
    {/each}
  </div>
</div>

<style>
  .globe-box {
    border-radius: 12px;
    background: var(--panel-2);
    border: 1px solid var(--line-soft);
    overflow: hidden;
  }
</style>
