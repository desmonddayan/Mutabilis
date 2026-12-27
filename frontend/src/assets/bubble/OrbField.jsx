import { useEffect, useRef } from "react";
import { makeOrbGL } from "./orbGL.js";
import "./OrbField.css";

export const PALETTES = [
    ["#1478FF", "#E6F2FF"],
    ["#FFD36E", "#FF8A3D", "#FF4F8B", "#D7263D"],
    ["#FFD166", "#FF7A59", "#F2547D", "#9B5DE5", "#4D7CFE"],
    ["#2EE6C9", "#1478FF", "#8A5CFF"],
    ["#ff6e6e", "#ff1576"],
    ["#8CF5CF", "#2AA7FF"],
    ["#202020", "#434343"],
    ["#0348a1", "#7c02ff"],
    ["#ff6ff8", "#ffa6f4"],
];


const Glare = () => (
    <svg viewBox="-1 -1 2 2" aria-hidden="true">
        <g className="gl">
            <path d="M -0.64 -0.26 A 0.7 0.7 0 0 1 -0.38 -0.58" fill="none" stroke="#fff" strokeOpacity=".9" strokeWidth=".07" strokeLinecap="round" />
            <circle cx="-0.22" cy="-0.66" r=".045" fill="#fff" fillOpacity=".9" />
        </g>
    </svg>
);

const LIGHT = { x: 0.18, y: -0.25 };

export default function OrbField({ bubbles, palettes = PALETTES, light = LIGHT, autoPop = true, className = "" }) {
    const fieldRef = useRef(null);
    const btnRefs = useRef([]);

    useEffect(() => {
        const field = fieldRef.current;

        const canvas = document.createElement("canvas");
        canvas.className = "orb-canvas";
        field.prepend(canvas);
        const G = makeOrbGL(canvas);
        field.classList.toggle("no-gl", !G);
        const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
        const timers = new Set();
        const later = (fn, ms) => { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };

        const orbs = bubbles.slice(0, 16).map((b, i) => {
            const colors = b.colors ?? palettes[i % palettes.length];
            const el = btnRefs.current[i];
            el.style.setProperty("--fallback", `linear-gradient(135deg, ${colors.join(", ")})`);
            return { el, colors, seed: i * 2.3 + 0.7, scale: 1, a: 1, anim: null, popping: false, glare: 0 };
        });

        const aim = () => {
            const f = field.getBoundingClientRect();
            const lx = f.left + light.x * f.width, ly = f.top + light.y * f.height;
            orbs.forEach((o) => {
                const q = o.el.getBoundingClientRect(), g = o.el.querySelector(".gl");
                const deg = (Math.atan2(ly - (q.top + q.height / 2), lx - (q.left + q.width / 2)) * 180) / Math.PI;
                o.glare = ((deg - 225) * Math.PI) / 180;                            // for the shader
                g?.setAttribute("transform", `rotate(${(deg - 225).toFixed(1)})`); // for the fallback; drawn facing up-left (225°)
            });
        };

        const burst = (o) => {
            if (calm) return;
            const f = field.getBoundingClientRect(), q = o.el.firstElementChild.getBoundingClientRect();
            const cx = q.left - f.left + q.width / 2, cy = q.top - f.top + q.height / 2, r = q.width / 2;
            const ang = Math.random() * Math.PI * 2, ox = Math.cos(ang), oy = Math.sin(ang);
            const n = Math.round(20 + Math.min(16, r / 7)), g = 900, k = Math.max(0.6, Math.min(1.6, r / 70));
            for (let j = 0; j < n; j++) {
                const a = Math.random() * Math.PI * 2, px = Math.cos(a), py = Math.sin(a);
                const away = Math.atan2(py - oy, px - ox), speed = (150 + Math.random() * 170) * k;
                const vx = (px * 0.8 + Math.cos(away) * 0.35) * speed;
                const vy = (py * 0.8 + Math.sin(away) * 0.35) * speed - 60 * k;
                const x0 = cx + px * r * 0.97, y0 = cy + py * r * 0.97;
                const T = 0.55 + Math.random() * 0.3, steps = 8, col = o.colors[j % o.colors.length];
                const el = document.createElement("i");
                el.className = "orb-streak";
                el.style.cssText = `height:${(1.7 + Math.random()).toFixed(1)}px;background:linear-gradient(90deg,${col}00,${col} 60%)`;
                const frames = [];
                for (let s = 0; s <= steps; s++) {
                    const t = (s / steps) * T, x = x0 + vx * t, y = y0 + vy * t + 0.5 * g * t * t;
                    const vyt = vy + g * t, sp = Math.hypot(vx, vyt);
                    const len = Math.max(4, Math.min(24 * k, sp * 0.06)) * (1 - (0.5 * s) / steps);
                    frames.push({
                        width: `${len.toFixed(1)}px`,
                        transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${Math.atan2(vyt, vx).toFixed(3)}rad) translate(${(-len).toFixed(1)}px,-50%)`,
                        opacity: s < steps * 0.55 ? 0.95 : 0.95 * (1 - (s - steps * 0.55) / (steps * 0.45)),
                    });
                }
                frames[0].opacity = 0;
                field.appendChild(el);
                el.animate(frames, { duration: T * 1000, delay: Math.random() * 60, easing: "linear", fill: "both" }).onfinish = () => el.remove();
            }
        };

        const tween = (o, from, to, ms, ease) => { o.anim = { t0: performance.now(), from, to, ms, ease }; };
        const pop = (o, i) => {
            if (o.popping) return;
            o.popping = true;
            o.el.classList.add("pop");
            burst(o);
            tween(o, { scale: 1, a: 1 }, { scale: 1.08, a: 0 }, 150, (t) => t * t); // swells a touch, gone
            kick();
            later(() => { // grow back in a new palette
                o.colors = palettes[(i + 1 + Math.floor(Math.random() * (palettes.length - 1))) % palettes.length];
                o.seed = Math.random() * 20;
                o.el.style.setProperty("--fallback", `linear-gradient(135deg, ${o.colors.join(", ")})`);
                o.el.classList.remove("pop");
                o.el.classList.add("back");
                later(() => o.el.classList.remove("back"), 700);
                tween(o, { scale: 0, a: 1 }, { scale: 1, a: 1 }, 700, (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2);
                kick();
                o.popping = false;
            }, 1300);
        };
        const clicks = orbs.map((o, i) => { const h = () => pop(o, i); o.el.addEventListener("click", h); return h; });

        let running = false, seen = true, raf = 0;
        const start = performance.now();
        const frame = (now) => {
            if (!G) return;
            const dpr = Math.min(1.5, devicePixelRatio || 1), f = field.getBoundingClientRect();
            const w = Math.round(f.width * dpr), h = Math.round(f.height * dpr);
            if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
            const list = orbs.map((o) => {
                if (o.anim) {
                    const k = Math.min(1, (now - o.anim.t0) / o.anim.ms), e = o.anim.ease(k);
                    o.scale = o.anim.from.scale + (o.anim.to.scale - o.anim.from.scale) * e;
                    o.a = o.anim.from.a + (o.anim.to.a - o.anim.from.a) * Math.min(1, k * 1.35);
                    if (k >= 1) o.anim = null;
                }
                const q = o.el.firstElementChild.getBoundingClientRect();
                return { x: (q.left - f.left + q.width / 2) * dpr, y: (q.top - f.top + q.height / 2) * dpr, r: (q.width / 2) * dpr * o.scale, a: o.a, seed: o.seed, colors: o.colors, glare: o.glare };
            });
            G.draw(list, calm ? 30 : (now - start) / 1000);
            if (running && (!calm || orbs.some((o) => o.anim))) raf = requestAnimationFrame(frame);
            else running = false;
        };
        const kick = () => { if (!running && seen && !document.hidden) { running = true; raf = requestAnimationFrame(frame); } };
        const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) kick(); else running = false; });
        io.observe(field);
        const onVis = () => { if (document.hidden) running = false; else kick(); };
        const onResize = () => { aim(); kick(); };
        document.addEventListener("visibilitychange", onVis);
        addEventListener("resize", onResize);
        aim();
        kick();

        const tick = () => {
            if (seen && !document.hidden) {
                const free = orbs.map((o, i) => [o, i]).filter(([o]) => !o.popping && !o.el.matches(":hover"));
                if (free.length) { const [o, i] = free[Math.floor(Math.random() * free.length)]; pop(o, i); }
            }
            later(tick, 5000 + Math.random() * 4000);
        };
        if (autoPop && !calm) later(tick, 3500);

        return () => {
            running = false;
            cancelAnimationFrame(raf);
            timers.forEach(clearTimeout);
            io.disconnect();
            document.removeEventListener("visibilitychange", onVis);
            removeEventListener("resize", onResize);
            orbs.forEach((o, i) => { o.el.removeEventListener("click", clicks[i]); o.el.classList.remove("pop", "back"); });
            field.querySelectorAll(".orb-streak").forEach((s) => s.remove());
            G?.destroy(); // free the WebGL context
            canvas.remove();
        };
    }, [bubbles, palettes, light, autoPop]);

    return (
        <div ref={fieldRef} className={`orb-field ${className}`}>
            {bubbles.slice(0, 16).map((b, i) => (
                <button
                    key={i}
                    ref={(el) => (btnRefs.current[i] = el)}
                    type="button"
                    className="orb-btn"
                    aria-label="Pop bubble"
                    style={{
                        left: typeof b.x === "number" ? `${b.x}%` : b.x,
                        top:  typeof b.y === "number" ? `${b.y}%` : b.y,
                        width: b.size,
                        "--d": `${5 + ((i * 1.7) % 5)}s`, "--dl": `${-((i * 0.9) % 6)}s`,
                        "--dx": `${((i * 37) % 21) - 10}px`, "--dy": `${-12 - ((i * 13) % 18)}px`,
                    }}
                >
                    <i className="orb-core"><Glare /></i>
                </button>
            ))}
        </div>
    );
}