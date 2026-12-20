"use client";

import { useEffect, useRef, useState } from "react";
import { FiMove, FiRotateCcw } from "react-icons/fi";
import styles from "./robotics.module.css";

const home = { x: 201, y: 178 };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max));

function Bearing({ size }: { size: number }) {
  return (
    <g transform={`scale(${size / 50})`}>
      <circle r="50" fill="url(#shell)" stroke="#83909c" />
      <circle r="41" fill="#19212c" stroke="white" strokeWidth="2" />
      <circle r="35" fill="url(#steel)" stroke="#080e16" strokeWidth="3" />
      <circle r="26" fill="#131b26" stroke="#647180" />
      <circle r="20" fill="url(#shell)" />
      <circle r="14" fill="#ef2338" />
      {Array.from({ length: 8 }, (_, i) => (
        <circle key={i} transform={`rotate(${45 * i})`} cy="-31" r="2.5" fill="#080e16" stroke="#99a4b0" />
      ))}
      <path d="M-38 -24A45 45 0 0 1 20 -40" fill="none" stroke="#ff233a" strokeWidth="5" />
    </g>
  );
}

export default function Arm() {
  const [{ x, y }, setPosition] = useState(home);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const target = useRef(home);
  const animate = useRef(() => {});
  function move(px: number, py: number) {
    target.current = { x: clamp(Math.round(px), 130, 320), y: clamp(Math.round(py), 130, 320) };
    animate.current();
  }

  useEffect(() => {
    let active = true;
    let visible = true;
    let frame = 0;
    let previous = 0;
    let grip = 0;
    let closeUntil = 0;
    let px = home.x, py = home.y;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const element = canvas.current!;
    let arm: ReturnType<typeof import("./mechanism").mechanism> | undefined;

    function tick(time: number) {
      frame = 0;
      const ease = reduced.matches ? 1 : 1 - Math.exp(-Math.min(40, time - previous) / 95);
      previous = time;
      const goal = target.current;
      const closed = time < closeUntil ? 1 : 0;
      px += (goal.x - px) * ease;
      py += (goal.y - py) * ease;
      grip += (closed - grip) * ease;
      arm?.pose(px, py, grip);
      const x = Math.round(px), y = Math.round(py);
      setPosition(old => old.x === x && old.y === y ? old : { x, y });
      if (closed || grip > .01 || Math.hypot(goal.x - px, goal.y - py) > .1) schedule();
    }
    function schedule() {
      if (visible && !frame) frame = requestAnimationFrame(tick);
    }
    animate.current = schedule;
    function follow(event: PointerEvent) {
      if (!visible || reduced.matches || event.pointerType === "touch") return;
      move(130 + 190 * event.clientX / innerWidth, 130 + 190 * event.clientY / innerHeight);
    }
    function pinch() {
      if (reduced.matches || !visible) return;
      closeUntil = performance.now() + 240;
      schedule();
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) schedule();
    });
    observer.observe(element);
    window.addEventListener("pointermove", follow);
    window.addEventListener("pointerdown", pinch);
    void import("./mechanism").then(({ mechanism }) => {
      if (!active) return;
      arm = mechanism(element);
      arm.pose(px, py, grip);
      setReady(true);
    }).catch(() => { /* Keep the interactive SVG when WebGL is unavailable. */ });
    return () => {
      active = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
      arm?.destroy();
      window.removeEventListener("pointermove", follow);
      window.removeEventListener("pointerdown", pinch);
    };
  }, []);

  // Two-link inverse kinematics, keeping the elbow above the wrist.
  const distance = Math.hypot(x - 430, y - 354);
  const shoulder = Math.atan2(y - 354, x - 430) +
    Math.acos((225 ** 2 + distance ** 2 - 260 ** 2) / (450 * distance));
  const ex = 430 + 225 * Math.cos(shoulder);
  const ey = 354 + 225 * Math.sin(shoulder);
  const forearm = Math.atan2(y - ey, x - ex);

  return (
    <figure className={styles.arm}>
      <canvas ref={canvas} aria-hidden="true" className={ready ? styles.ready : undefined}/>
      <svg viewBox="0 0 620 480" role="group" tabIndex={0}
        aria-label="Interactive robot arm. Use arrow keys to move the wrist and Home to reset."
        onKeyDown={event => {
          const step = 12;
          switch (event.key) {
            case "ArrowLeft": move(x - step, y); break;
            case "ArrowRight": move(x + step, y); break;
            case "ArrowUp": move(x, y - step); break;
            case "ArrowDown": move(x, y + step); break;
            case "Home": move(home.x, home.y); break;
            default: return;
          }
          event.preventDefault();
        }}
        onPointerDown={event => event.currentTarget.setPointerCapture(event.pointerId)}
        onPointerMove={event => {
          const svg = event.currentTarget;
          if (!svg.hasPointerCapture(event.pointerId)) return;
          event.stopPropagation();
          const bounds = svg.getBoundingClientRect();
          move((event.clientX - bounds.left) * 620 / bounds.width,
            (event.clientY - bounds.top) * 480 / bounds.height);
        }}>
        <defs>
          <linearGradient id="shell" x2="0" y2="1">
            <stop stopColor="#a1b0bf"/><stop offset=".18" stopColor="#fff"/>
            <stop offset=".58" stopColor="#f5f8fc"/><stop offset=".85" stopColor="#bdc9d5"/>
            <stop offset="1" stopColor="#8896a6"/>
          </linearGradient>
          <linearGradient id="steel" x2="0" y2="1">
            <stop stopColor="#101721"/><stop offset=".32" stopColor="#546171"/>
            <stop offset=".6" stopColor="#25303e"/><stop offset="1" stopColor="#090f19"/>
          </linearGradient>
          <linearGradient id="pedestal">
            <stop stopColor="#768495"/><stop offset=".25" stopColor="#f3f7fc"/>
            <stop offset=".48" stopColor="#fff"/><stop offset=".9" stopColor="#97a6b6"/>
            <stop offset="1" stopColor="#475669"/>
          </linearGradient>
          <radialGradient id="shadow"><stop stopColor="#243346" stopOpacity=".42"/><stop offset="1" stopColor="#243346" stopOpacity="0"/></radialGradient>
          <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
            <path d="M30 0H0V30" stroke="#aec1d4" strokeOpacity=".55" fill="none"/>
          </pattern>
        </defs>
        <path fill="url(#grid)" d="M30 30H600V450H30Z"/>
        <path stroke="#687685" fill="none" d="M30 46V30H46M584 30H600V46M600 434V450H584M46 450H30V434"/>
        <circle cx="380" cy="208" r="173" fill="#ff263e"/>
        <circle cx="380" cy="208" r="194" stroke="#8596a6" className={styles.dial} strokeDasharray="1 7" strokeWidth="6" fill="none"/>
        <ellipse cx="410" cy="439" rx="170" ry="32" fill="url(#shadow)"/>
        {!ready && <>
          <g transform="translate(430 354)">
            <path fill="url(#steel)" d="M-96 67Q0 46 96 67V83Q0 106 -96 83Z"/>
            <path fill="url(#pedestal)" d="M-59 22H59L89 70Q0 90 -89 70Z"/>
            <path fill="#202834" d="M-69 38Q0 51 69 38L75 47Q0 62 -75 47Z"/>
            <path fill="#fa233c" d="M-80 55Q0 70 80 55L83 60Q0 75 -83 60Z"/>
            <path fill="url(#shell)" stroke="#96a4b3" d="M-60 32V-6A60 60 0 0 1 60 -6V32Q0 46 -60 32"/>
            <g transform={`rotate(${shoulder * 180 / Math.PI})`}>
              <path d="M0 35C90 112 210 3 242 42" fill="none" stroke="#131c28" strokeWidth="13"/>
              <path d="M0 35C90 112 210 3 242 42" fill="none" stroke="#455263" strokeWidth="3"/>
              <path fill="url(#shell)" stroke="#8795a4" d="M0 -49L225 -37V37L0 49Z"/>
              <path fill="url(#steel)" d="M59 -30L175 -24L163 -10L71 -13Z"/>
              <path fill="#ef2338" d="M63 25L81 -5H91L73 25ZM78 25L96 -5H101L83 25Z"/>
              <path stroke="#96a4b3" d="M147 -40L162 -25V40M54 29H161"/>
            </g>
            <Bearing size={54}/>
          </g>
          <g transform={`translate(${ex} ${ey}) rotate(${forearm * 180 / Math.PI})`}>
            <path d="M-28 8C-56 112 139 23 228 23" fill="none" stroke="#111a27" strokeWidth="12"/>
            <path d="M-28 8C-56 112 139 23 228 23" fill="none" stroke="#536071" strokeWidth="3"/>
            <rect x="164" y="-21" width="96" height="42" fill="url(#steel)"/>
            <path fill="url(#shell)" stroke="#93a0ae" d="M0 -37L162 -30L208 -23V23L162 30L0 37Z"/>
            <path fill="#ef2338" d="M161 -30L181 -27V27L161 30Z"/>
            <path stroke="#101925" strokeWidth="4" d="M65 -14L55 7M74 -14L64 7M83 -14L73 7M92 -14L82 7"/>
            <path stroke="#8393a3" fill="none" d="M46 22H140L160 9M213 -20V20M220 -20V20"/>
            <Bearing size={44}/>
          </g>
          <g transform={`translate(${x} ${y})`}>
            <g transform="rotate(116)">
              <rect width="57" height="38" y="-19" fill="url(#steel)"/>
              <path fill="url(#shell)" stroke="#8e9cab" d="M40 -32H59L68 -23V23L59 32H40Z"/>
              <path stroke="#ff2138" strokeWidth="6" d="M34 -19V19"/>
              {[-1, 1].map(side => (
                <path key={side} transform={`scale(1 ${side})`} fill="url(#steel)" d="M65 12L84 25H111V14H122V34H82L65 25Z"/>
              ))}
            </g>
            <Bearing size={31}/>
            <circle r="42" stroke="#172534" strokeDasharray="4 5" fill="none"/>
          </g>
        </>}
      </svg>
      <figcaption>
        <FiMove/> Move / drag
        <span>X {x} &nbsp; Y {y}</span>
        <button type="button" onClick={() => move(home.x, home.y)}><FiRotateCcw/> Reset</button>
      </figcaption>
    </figure>
  );
}
