import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { site } from '@/config/strings/site';
import { reels } from '@/core/loom/cloth';
import { calm } from '@/shared/anim/fly';
import './cloth';
import './touch';
import './loom.css';

/** The brand's chinchilla in white lines, transparent. `run` gallops on the spot: whoever holds her moves her. */
export const Chin = ({ does = 'sit', size, cls = '' }: { does?: 'sit' | 'run' | 'sleep'; size?: number; cls?: string }) => (
  <i class={`lm-chin ${cls}`} data-do={does} style={size ? { '--scene-size': `${size}px` } : undefined} aria-hidden="true" />
);

/** More or less: the sign is woven into the button. */
export const Step = ({ less, label, onClick, disabled }: { less?: boolean; label: string; onClick: () => void; disabled?: boolean }) => (
  <button type="button" class={`lm-step${less ? ' lm-step--less' : ''}`} aria-label={label} disabled={disabled} onClick={onClick} />
);

/** A figure in the numbers of the brand, each digit a reel that turns until it gets there. */
export function Figure({ children }: { children: number | string }) {
  const text = String(children);
  // it starts from zero and turns once it is on the page
  const [on, setOn] = useState(false);
  useEffect(() => {
    const t = requestAnimationFrame(() => setOn(true));
    return () => cancelAnimationFrame(t);
  }, []);
  const all = reels(text);
  return (
    <span class="lm-figure" style={{ '--scene-len': text.length }}>
      <span class="hm-sr">{text}</span>
      {all.map((r, i) =>
        r.digit === null ? (
          <b key={i - all.length} aria-hidden="true">
            {r.text}
          </b>
        ) : (
          <i key={i - all.length} aria-hidden="true" style={{ '--scene-digit': on ? r.digit : 0, '--scene-i': i }}>
            <u>{'0123456789'}</u>
          </i>
        ),
      )}
    </span>
  );
}

/** Her as a ball: the haunch is the spiral of the logo, the back its triangles. Lines only: what is behind shows. */
const ball = (() => {
  const p = (a: number, r: number) => {
    const t = (a * Math.PI) / 180;
    return `${(24 + r * Math.cos(t)).toFixed(1)} ${(25 + r * Math.sin(t)).toFixed(1)}`;
  };
  let d = `M${p(158, 15.5)}A15.5 15.5 0 0 1 ${p(278, 15.5)}M${p(36, 15.8)}A15.8 15.8 0 0 1 ${p(152, 15.8)}`;
  for (let a = 158; a < 276; a += 24) d += `M${p(a, 15.5)}L${p(a + 12, 20)}L${p(a + 24, 15.5)}`;
  for (let a = 48; a < 150; a += 17) d += `M${p(a, 20)}L${p(a + 8, 15.8)}`;
  return d;
})();

/** Yes or no: she is the knob, curled into a ball that rolls over the cloth. */
export const Switch = ({ label, checked, onChange }: { /** Only when it is not inside a label with words. */ label?: string; checked: boolean; onChange: (on: boolean) => void }) => (
  <span class="lm-switch">
    <input type="checkbox" aria-label={label} checked={checked} onChange={(e) => onChange(e.currentTarget.checked)} />
    <span aria-hidden="true">
      <b>{site.loom.yes}</b>
      <b>{site.loom.no}</b>
      <svg viewBox="0 0 48 48">
        <circle cx="24" cy="25" r="20.5" />
        <path d={ball} />
        <path class="hip" d="M21 28H25V32.5H16V23H29.5V37" />
        <path d="M27 9.5L25.5 16 30 21.5 36 24.5 42 24" />
        <path class="ear" d="M29 8L31 0.8 38 3.5 36.5 10.5Z" />
        <path class="eye" d="M34.5 15.1L36.9 17.5 34.5 19.9 32.1 17.5Z" />
        <path class="shut" d="M32 18L34.5 19.5 37 18" />
      </svg>
    </span>
  </span>
);

/** The way out: two leaves of a portal open, she runs through, and only then one leaves. */
export function ExitButton({ children, onOut }: { children: ComponentChildren; onOut: () => void }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = () => {
    if (open) return;
    if (calm()) return onOut();
    setOpen(true);
    timer.current = window.setTimeout(onOut, 780);
  };
  return (
    <button type="button" class={`lm-exit${open ? ' is-open' : ''}`} onClick={go}>
      {children}
      <span class="lm-door" aria-hidden="true">
        <Chin does={open ? 'run' : 'sit'} size={42} />
        <i />
        <i />
      </span>
    </button>
  );
}

/** How far something has got: she weaves it as she goes. */
export function Woven({ value, max = 1, label }: { value: number; max?: number; label?: string }) {
  const part = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (part === at) return;
    const t = requestAnimationFrame(() => {
      setAt(part);
      setRunning(!calm());
    });
    const stop = setTimeout(() => setRunning(false), 1000);
    return () => {
      cancelAnimationFrame(t);
      clearTimeout(stop);
    };
  }, [part]);
  return (
    <span class="lm-woven" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)} style={{ '--scene-part': at }}>
      <span>
        <i />
      </span>
      <span>
        <Chin does={running ? 'run' : 'sit'} size={56} />
      </span>
    </span>
  );
}

/** A notice: a small cloth that comes down on two threads, sways and goes up again. Give it a `key` per notice. */
export const Hanging = ({ children, bad }: { children: ComponentChildren; bad?: boolean }) => (
  <p class={`lm-notice${bad ? ' is-bad' : ''}`} role="status">
    {children}
  </p>
);
