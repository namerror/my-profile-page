import { useCallback, useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Model } from "@/app/robotics/Gallery";
import { maxBytes, robotExtensions, robotFilename, type Axis, type Robot } from "@/app/robotics/models";
import { inputClass, labelClass } from "./shared";

const endpoint = "/api/blob/robots";
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem("admin_token")}` });

export default function RobotManager() {
  const [file, setFile] = useState<File | null>(null);
  const [ready, setReady] = useState(false);
  const previewReady = useCallback(() => setReady(true), []);
  const [axis, setAxis] = useState<Axis>("z");
  const [spinning, setSpinning] = useState(true);
  const [robots, setRobots] = useState<Robot[]>([]);
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { headers: headers(), signal: controller.signal, cache: "no-store" })
      .then(async response => {
        if (response.status === 503) {
          const { error } = await response.json();
          if (!controller.signal.aborted) setMessage(error);
          return [];
        }
        if (!response.ok) throw new Error();
        const models = await response.json();
        if (!controller.signal.aborted) setAvailable(true);
        return models;
      })
      .then(setRobots)
      .catch(() => {
        if (!controller.signal.aborted) setMessage("Could not list models. Check Blob storage and reload.");
      })
      .finally(() => { if (!controller.signal.aborted) setBusy(false); });
    return () => controller.abort();
  }, []);

  function selectFile(next: File | null) {
    setReady(false);
    setAxis(next && /\.usdz?$/i.test(next.name) ? "y" : "z");
    setSpinning(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (next && (!next.size || next.size > maxBytes || !robotFilename.test(next.name))) {
      setFile(null);
      setMessage("Choose a non-empty STL, OBJ, USD, or USDZ file up to 25 MB.");
      return;
    }
    setMessage("");
    setFile(next);
  }

  async function publish(form: HTMLFormElement) {
    if (!file || !ready || busy || !available) return;
    const name = String(new FormData(form).get("name")).trim().replace(/\s+/g, " ");
    if (!name) {
      setMessage("Enter a robot name.");
      return;
    }
    const ext = file.name.split(".").pop()!.toLowerCase();
    setBusy(true);
    try {
      setMessage("Uploading…");
      const path = `robot-models/${crypto.randomUUID()}/${axis}/${name.replaceAll(" ", "_")}.${ext}`;
      const { url, pathname } = await upload(path, file, {
        access: "public", handleUploadUrl: endpoint, headers: headers(),
        contentType: "application/octet-stream",
      });
      setRobots(current => [...current, { name, pathname, url, axis }].sort((a, b) => a.name.localeCompare(b.name)));
      form.reset();
      selectFile(null);
      setMessage("Robot published.");
    } catch {
      setMessage("Upload failed. Check your session and Blob storage.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(robot: Robot) {
    if (!window.confirm(`Permanently delete ${robot.name} and its model file?`)) return;
    setBusy(true);
    try {
      const response = await fetch(endpoint, {
        method: "DELETE", headers: { ...headers(), "Content-Type": "application/json" },
        body: JSON.stringify({ pathname: robot.pathname }),
      });
      if (!response.ok) throw new Error();
      setRobots(current => current.filter(item => item.pathname !== robot.pathname));
      setMessage("Robot removed.");
    } catch {
      setMessage("Could not delete the model.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">Robots I’ve worked with</h2>
      <p className="text-sm text-slate-600">Upload a self-contained STL, OBJ, USD, or USDZ file up to 25 MB. Use USDZ to include textures. Published files are public and downloadable.</p>
      <form onSubmit={event => { event.preventDefault(); void publish(event.currentTarget); }}>
        <fieldset disabled={busy || !available} className="space-y-3 disabled:opacity-60">
          <label className={labelClass}>Robot name
            <input name="name" required maxLength={80} pattern="[a-zA-Z0-9 .\-]+" title="Letters, numbers, spaces, periods and hyphens" className={inputClass}/>
          </label>
          <input aria-label="3D model" type="file" name="model" accept={robotExtensions.map(ext => `.${ext}`).join(",")} required className={inputClass}
            onChange={event => selectFile(event.target.files?.[0] ?? null)}/>
          {file && (
            <div className="grid items-center gap-5 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
              <Model source={file} name={file.name} axis={axis} spinning={spinning} onReady={previewReady}/>
              <div className="space-y-4 text-sm text-slate-700">
                <fieldset>
                  <legend className="mb-2 font-semibold">Vertical rotation axis</legend>
                  <div className="grid grid-cols-3 gap-2">
                    {(["x", "y", "z"] as const).map((key, i) => (
                      <label key={key}>
                        <input className="peer sr-only" type="radio" name="axis" value={key}
                          checked={axis.endsWith(key)} onChange={() => setAxis(key)}/>
                        <span className="block cursor-pointer rounded-lg border border-slate-300 p-2 text-center peer-checked:border-blue-600 peer-checked:bg-blue-50 peer-checked:text-blue-800 peer-focus-visible:ring-2">
                          <strong className="block text-lg">{key.toUpperCase()}</strong>
                          <span className="text-xs">{["YZ", "XZ", "XY"][i]} plane</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={axis.startsWith("-")}
                    onChange={() => setAxis(current => (current.startsWith("-") ? current.slice(1) : `-${current}`) as Axis)}/>
                  Flip upright direction
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={spinning} onChange={event => setSpinning(event.target.checked)}/>
                  Spin preview
                </label>
                <p>Drag horizontally to check the gallery view. Only the axis and flip setting are saved.</p>
              </div>
            </div>
          )}
          <button disabled={!ready} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Publish robot</button>
        </fieldset>
      </form>
      <p role="status">{message}</p>
      {robots.map(robot => (
        <div key={robot.pathname} className="flex justify-between gap-2 border-t border-slate-200 pt-3">
          <a href={robot.url} className="break-all underline">{robot.name}</a>
          <span className="ml-auto whitespace-nowrap text-sm text-slate-500">{robot.axis.toUpperCase()} up</span>
          <button disabled={busy || !available} onClick={() => void remove(robot)} className="text-rose-700">Delete</button>
        </div>
      ))}
    </section>
  );
}
