"use client";

import { useEffect, useRef, useState } from "react";
import { FiArrowLeft, FiArrowRight } from "react-icons/fi";
import type { Axis, Robot } from "./models";
import styles from "./robotics.module.css";

type ModelProps = {
  source: string | File;
  name: string;
  axis: Axis;
  index?: number;
  spinning: boolean;
  onReady?: () => void;
};

export function Model({ source, name, axis, index, spinning, onReady }: ModelProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const controls = useRef<{ setAxis: (axis: Axis) => void; turn: (delta?: number) => void; play: (enabled: boolean) => void } | null>(null);
  const [dragging, setDragging] = useState(false);
  const lastX = useRef(0);
  const [status, setStatus] = useState("Loading…");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const element = canvas.current!;
    const controller = new AbortController();
    const { signal } = controller;
    let cleanup: (() => void) | undefined;

    async function load() {
      setStatus("Loading…");
      try {
        const scene = await import("./scene");
        if (signal.aborted) return;
        let data: ArrayBuffer;
        if (typeof source === "string") {
          const response = await fetch(source, { signal, cache: "force-cache" });
          if (!response.ok) throw new Error();
          data = await response.arrayBuffer();
        } else {
          data = await source.arrayBuffer();
        }
        if (signal.aborted) return;
        const filename = typeof source === "string" ? new URL(source).pathname : source.name;
        const model = await scene.parseRobot(data, filename.split(".").pop()!.toLowerCase());
        if (signal.aborted) {
          scene.dispose(model);
          return;
        }
        let viewer: ReturnType<typeof scene.galleryView>;
        try {
          viewer = scene.galleryView(element, model);
        } catch (error) {
          scene.dispose(model);
          throw error;
        }
        let visible = false;
        let playing = false;
        let frame = 0;
        let previous = 0;

        function tick(now: number) {
          const elapsed = now - previous;
          if (elapsed >= 1000 / 30) {
            viewer.turn(Math.min(elapsed, 100) * Math.PI / 12000);
            previous = now;
          }
          frame = requestAnimationFrame(tick);
        }
        function sync() {
          cancelAnimationFrame(frame);
          if (playing && visible) {
            previous = performance.now();
            frame = requestAnimationFrame(tick);
          }
        }

        // Visibility controls drawing only. Keep geometry and rotation until unmount.
        const observer = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          sync();
        });
        observer.observe(element);
        controls.current = { setAxis: viewer.setAxis, turn: viewer.turn, play(enabled) { playing = enabled; sync(); } };
        cleanup = () => {
          controls.current = null;
          observer.disconnect();
          cancelAnimationFrame(frame);
          viewer.destroy();
        };
        setStatus("");
        onReady?.();
      } catch {
        if (!signal.aborted) setStatus("Preview unavailable");
      }
    }
    void load();
    return () => { controller.abort(); cleanup?.(); };
  }, [source, retry, onReady]);

  useEffect(() => {
    controls.current?.setAxis(axis);
  }, [axis, status]);

  useEffect(() => {
    controls.current?.play(spinning && !dragging);
  }, [spinning, dragging, status]);

  return (
    <figure className={styles.model}>
      <div>
        <canvas ref={canvas} tabIndex={0} role="group" aria-label={`${name}. Drag horizontally or use left and right arrows to rotate.`}
          onPointerDown={event => {
            if (!event.isPrimary) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            lastX.current = event.clientX;
            setDragging(true);
          }}
          onLostPointerCapture={() => setDragging(false)}
          onPointerMove={event => {
            if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
            const dx = event.clientX - lastX.current;
            if (dx) controls.current?.turn(dx * .012);
            lastX.current = event.clientX;
          }}
          onKeyDown={event => {
            if (event.key === "Home") controls.current?.turn();
            else if (event.key === "ArrowLeft") controls.current?.turn(-.2);
            else if (event.key === "ArrowRight") controls.current?.turn(.2);
            else return;
            event.preventDefault();
          }}
        />
        {status && <div role="status">{status}
          {status !== "Loading…" && <button type="button" onClick={() => setRetry(retry + 1)}>Retry</button>}
        </div>}
      </div>
      {index !== undefined && <figcaption>
        <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
        <h3>{name}</h3>
      </figcaption>}
    </figure>
  );
}

export default function Gallery({ robots }: { robots: Robot[] }) {
  const row = useRef<HTMLDivElement>(null);
  const [spinning, setSpinning] = useState(false);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setSpinning(!motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  function scroll(direction: number) {
    const track = row.current!;
    track.scrollBy({ left: direction * (track.children[0].clientWidth + 20) });
  }
  return (
    <section id="robots" className={styles.gallery} aria-labelledby="robots-title">
      <div className={styles.label}>01 / Robots</div>
      <div className={styles.controls}>
        <h2 id="robots-title">Robots I’ve worked with</h2>
        {robots.length > 1 && <>
          <button aria-label="Previous robot" onClick={() => scroll(-1)}><FiArrowLeft/></button>
          <button aria-label="Next robot" onClick={() => scroll(1)}><FiArrowRight/></button>
        </>}
      </div>
      <div ref={row} className={styles.track}>
        {robots.map((robot, index) => <Model key={robot.pathname} source={robot.url} name={robot.name} axis={robot.axis} index={index} spinning={spinning}/>)}
      </div>
    </section>
  );
}
