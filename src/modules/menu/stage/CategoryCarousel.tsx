import { useEffect, useRef } from 'preact/hooks';

export interface CarouselItem {
  id: string;
  name: string;
  count: number;
  img: string;
}

/**
 * Category carousel with three layers that share ONE position value (`pos`): the name in big letters
 * curved on a circle, a counter that scrolls vertically, and a strip of vertical photos (the centre one
 * big, the others shrinking toward the sides). It drags, wheels and advances by itself.
 */
export function CategoryCarousel({ items, countLabel, onPick }: { items: CarouselItem[]; countLabel: (n: number) => string; onPick: (id: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const pick = useRef(onPick);
  pick.current = onPick;

  useEffect(() => {
    const root = box.current;
    const n = items.length;
    if (!root || n === 0) return;
    const ac = new AbortController();
    const sig = { signal: ac.signal };
    const stage = root.querySelector<HTMLElement>('.cc__stage')!;
    const tbox = root.querySelector<HTMLElement>('.cc__titles')!;
    const ring = root.querySelector<HTMLElement>('.cc__ring')!;
    const tick = root.querySelector<HTMLElement>('.cc__ticker')!;
    const track = root.querySelector<HTMLElement>('.cc__track')!;
    const cards = [...root.querySelectorAll<HTMLElement>('.cc__card')];
    const frame = root.querySelector<HTMLElement>('.cc__frame')!;
    const names = items.map((i) => i.name.toUpperCase());
    const ASPECT = 3 / 4;
    const LINE = 24;
    let pos = 0;
    let target = 0;
    let last = 0;
    let raf = 0;
    let drag = false;
    let paused = false;
    let wheelT = 0;
    let idleUntil = 0;
    let moved = false;
    let vis = true;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let W = 0;
    let Wc = 0;
    let Hc = 0;
    let A = 0;
    let g = 0.4;
    let R = 1500;
    let nameEls: HTMLElement[] = [];
    let thetas: number[] = [];
    let Theta = 1;

    const wrapN = (u: number, m = n): number => {
      u = ((u % m) + m) % m;
      return u > m / 2 ? u - m : u;
    };
    const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

    const meas = document.createElement('div');
    meas.className = 'cc__meas';
    tbox.appendChild(meas);

    function build(): void {
      const narrow = W < 600;
      const fs = Math.max(26, Math.min(narrow ? 40 : 56, W * (narrow ? 0.085 : 0.05)));
      meas.style.fontSize = `${fs}px`;
      meas.innerHTML = '';
      names.forEach((b) => {
        const d = document.createElement('div');
        [...b].forEach((ch) => {
          const e = document.createElement('i');
          e.textContent = ch;
          d.appendChild(e);
        });
        meas.appendChild(d);
      });
      const gap = fs * (narrow ? 0.9 : 1.1);
      const widths: number[] = [];
      const cent: number[][] = [];
      for (let i = 0; i < n; i++) {
        const d = meas.children[i] as HTMLElement;
        const dr = d.getBoundingClientRect();
        const cs: number[] = [];
        for (let k = 0; k < d.children.length; k++) {
          const r = d.children[k]!.getBoundingClientRect();
          cs.push(r.left - dr.left + r.width / 2);
        }
        widths.push(dr.width);
        cent.push(cs);
      }
      const total = widths.reduce((a, w) => a + w + gap, 0);
      R = fs * (narrow ? 22 : 32);
      thetas = [];
      let cum = 0;
      for (let i = 0; i < n; i++) {
        thetas.push((cum + widths[i]! / 2) / R);
        cum += widths[i]! + gap;
      }
      Theta = total / R;
      ring.innerHTML = '';
      nameEls = [];
      const padTop = 6;
      ring.style.top = `${R + padTop}px`;
      for (let i = 0; i < n; i++) {
        const nm = document.createElement('div');
        nm.className = 'cc__name';
        nm.style.fontSize = `${fs}px`;
        [...names[i]!].forEach((ch, k) => {
          const e = document.createElement('i');
          e.textContent = ch;
          const del = (cent[i]![k]! - widths[i]! / 2) / R;
          e.style.transform = `rotate(${del}rad) translateY(${-R}px) translateX(-50%)`;
          nm.appendChild(e);
        });
        ring.appendChild(nm);
        nameEls.push(nm);
      }
      const th = padTop + fs * 1.15;
      tick.style.top = `${th + 6}px`;
      tbox.style.height = `${Math.round(th + 6 + LINE + 30)}px`;
    }

    function size(): void {
      W = stage.clientWidth;
      if (W === 0) return;
      const narrow = W < 600;
      Wc = narrow ? Math.min(W * 0.3, 140) : Math.min(W * 0.19, 250);
      Hc = Wc / ASPECT;
      g = narrow ? 0.36 : 0.4;
      A = (Wc * g) / (2 * (1 - Math.exp(-g / 2)));
      stage.style.height = `${Math.round(Hc + 16)}px`;
      cards.forEach((c) => {
        c.style.width = `${Wc}px`;
        c.style.height = `${Hc}px`;
      });
      frame.style.width = `${Wc + 16}px`;
      frame.style.height = `${Hc + 16}px`;
      frame.style.marginLeft = `${-(Wc + 16) / 2}px`;
      frame.style.bottom = '-8px';
      build();
      render();
    }

    const F = (t: number): number => {
      const s = t < 0 ? -1 : 1;
      return (s * A * (1 - Math.exp(-g * Math.abs(t)))) / g;
    };

    function render(): void {
      if (nameEls.length === 0) return;
      const posM = ((pos % n) + n) % n;
      const k = Math.floor(posM);
      const fr = posM - k;
      const t0 = thetas[k]!;
      const t1 = k + 1 < n ? thetas[k + 1]! : thetas[0]! + Theta;
      const th = lerp(t0, t1, fr);
      for (let i = 0; i < n; i++) {
        const d = wrapN(i - pos);
        const a = Math.abs(d);
        const nm = nameEls[i]!;
        if (a > 2.7) nm.style.display = 'none';
        else {
          nm.style.display = '';
          nm.style.transform = `rotate(${wrapN(thetas[i]! - th, Theta).toFixed(5)}rad)`;
          nm.style.opacity = Math.max(0, 1 - a * 0.5).toFixed(3);
        }
        const c = cards[i]!;
        const l = F(d - 0.5);
        const r = F(d + 0.5);
        const w = r - l;
        if (w < 1.5) c.style.display = 'none';
        else {
          c.style.display = '';
          c.style.transform = `translateX(-50%) translateX(${((l + r) / 2).toFixed(2)}px) scale(${(w / Wc).toFixed(4)})`;
          c.style.zIndex = String(100 - Math.round(a * 10));
          c.style.opacity = Math.max(0.35, 1 - 0.2 * a).toFixed(3);
        }
      }
      track.style.transform = `translateY(${(-posM * LINE).toFixed(2)}px)`;
    }

    function loop(now: number): void {
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      pos += (target - pos) * (1 - Math.pow(1 - (drag ? 0.2 : 0.075), dt * 60));
      if (Math.abs(target - pos) < 0.0004) pos = target;
      render();
      raf = pos !== target || drag ? requestAnimationFrame(loop) : 0;
    }
    const kick = (): void => {
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };

    cards.forEach((c, i) =>
      c.addEventListener(
        'click',
        () => {
          if (moved) return;
          const u = wrapN(i - pos);
          if (Math.abs(u) > 0.3) {
            target = Math.round(pos + u);
            idleUntil = performance.now() + 5000;
            kick();
          } else pick.current(items[i]!.id);
        },
        sig,
      ),
    );

    const io = 'IntersectionObserver' in window ? new IntersectionObserver((en) => (vis = en[0]!.isIntersecting)) : null;
    io?.observe(root);
    const timer = reduce
      ? 0
      : window.setInterval(() => {
          if (vis && !paused && !drag && !document.hidden && performance.now() > idleUntil) {
            target = Math.round(target) + 1;
            kick();
          }
        }, 3200);
    root.addEventListener('mouseenter', () => (paused = true), sig);
    root.addEventListener('mouseleave', () => (paused = false), sig);

    const onWheel = (e: WheelEvent): void => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      target += e.deltaX / (Wc * 0.9);
      idleUntil = performance.now() + 4500;
      kick();
      clearTimeout(wheelT);
      wheelT = window.setTimeout(() => {
        target = Math.round(target);
        kick();
      }, 180);
    };
    stage.addEventListener('wheel', onWheel, { passive: false, signal: ac.signal });
    tbox.addEventListener('wheel', onWheel, { passive: false, signal: ac.signal });

    let sx = 0;
    let st0 = 0;
    let lx = 0;
    let lt = 0;
    let vT = 0;
    const down = (e: PointerEvent): void => {
      drag = true;
      moved = false;
      sx = e.clientX;
      st0 = target;
      lx = e.clientX;
      lt = performance.now();
      vT = 0;
      idleUntil = performance.now() + 6000;
      stage.classList.add('cc--drag');
      tbox.classList.add('cc--drag');
      try {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        /* pointer already gone */
      }
      kick();
    };
    const move = (e: PointerEvent): void => {
      if (!drag) return;
      const dx = e.clientX - sx;
      if (Math.abs(dx) > 6) moved = true;
      const now = performance.now();
      const dtm = Math.max(1, now - lt);
      vT = lerp(vT, -(e.clientX - lx) / (Wc * 0.75) / (dtm / 1000), 0.4);
      lx = e.clientX;
      lt = now;
      target = st0 - dx / (Wc * 0.75);
      kick();
    };
    const up = (): void => {
      if (!drag) return;
      drag = false;
      stage.classList.remove('cc--drag');
      tbox.classList.remove('cc--drag');
      target = Math.round(target + Math.max(-3, Math.min(3, vT * 0.22)));
      idleUntil = performance.now() + 5000;
      kick();
      setTimeout(() => (moved = false), 0);
    };
    for (const el of [stage, tbox]) {
      el.addEventListener('pointerdown', down, sig);
      el.addEventListener('pointermove', move, sig);
      el.addEventListener('pointerup', up, sig);
      el.addEventListener('pointercancel', up, sig);
    }
    window.addEventListener('resize', size, sig);
    const ro = new ResizeObserver(size);
    ro.observe(stage);
    size();
    void document.fonts?.ready.then(size);

    return () => {
      ac.abort();
      clearInterval(timer);
      clearTimeout(wheelT);
      cancelAnimationFrame(raf);
      io?.disconnect();
      ro.disconnect();
      meas.remove();
    };
  }, [items.length]);

  return (
    <div class="cc" ref={box}>
      <div class="cc__titles">
        <div class="cc__ring" />
        <div class="cc__ticker">
          <div class="cc__track">
            {[...items, items[0]].map((it, i) =>
              it ? (
                <div key={i}>
                  <b>{it.count}</b> {countLabel(it.count)}
                </div>
              ) : null,
            )}
          </div>
        </div>
      </div>
      <div class="cc__stage">
        {items.map((it) => (
          <figure class="cc__card" key={it.id}>
            <img src={it.img} alt={it.name} draggable={false} />
          </figure>
        ))}
        <div class="cc__frame">
          <i />
          <i />
          <i />
          <i />
        </div>
      </div>
    </div>
  );
}
