"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { RoboticsEditorData, RoboticsSettings } from "@/app/lib/portfolioApi";
import { portfolioRequest } from "./portfolioRequests";
import ResumeManager from "./ResumeManager";
import RobotManager from "./RobotManager";
import { checkboxClass, inputClass, labelClass, textareaClass } from "./shared";

const EDITOR_PATH = "/robotics/editor/";
const editorFields = [
  { key: "intro_title", label: "Intro heading", maxLength: 200 },
  { key: "intro_summary", label: "Intro summary", rows: 3, maxLength: 2000 },
  { key: "research_title", label: "Research title", maxLength: 200 },
  { key: "research_body", label: "Research body (Markdown)", rows: 9, maxLength: 100000 },
] as const;

export default function RoboticsManager() {
  const [settings, setSettings] = useState<RoboticsSettings | null>(null);
  const [projects, setProjects] = useState<RoboticsEditorData["project_options"]>([]);
  const [filter, setFilter] = useState("");
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadSettings() {
      try {
        const response = await portfolioRequest(EDITOR_PATH, "Could not load the robotics page.", { signal: controller.signal });
        const { project_options, ...settings } = (await response.json()) as RoboticsEditorData;
        if (controller.signal.aborted) return;
        setSettings(settings);
        setProjects(project_options);
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Could not load the robotics page.");
      }
    }

    void loadSettings();
    return () => controller.abort();
  }, []);

  async function refreshProjects() {
    setError("");
    setFeedback("");
    setRefreshing(true);
    try {
      const response = await portfolioRequest(EDITOR_PATH, "Could not refresh projects.");
      const { project_options, ...latestSettings } = (await response.json()) as RoboticsEditorData;
      const availableIds = new Set(project_options.map(project => project.id));
      setProjects(project_options);
      setSettings(current => current
        ? { ...current, project_ids: current.project_ids.filter(id => availableIds.has(id)) }
        : latestSettings);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not refresh projects.");
    } finally {
      setRefreshing(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!settings) return;
    setSaving(true);
    setError("");
    setFeedback("");
    try {
      const response = await portfolioRequest("/robotics/", "Could not save the robotics page.", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      setSettings((await response.json()) as RoboticsSettings);
      setFeedback("Robotics page saved.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the robotics page.");
    } finally {
      setSaving(false);
    }
  }

  const visibleProjects = projects.filter(project => project.name.toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <div className="space-y-6">
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold">Robotics page</h2>
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        {feedback && <p role="status" className="text-sm text-green-700">{feedback}</p>}
        {!settings && (error ? (
          <button type="button" disabled={refreshing} onClick={() => void refreshProjects()} className="text-sm font-semibold text-blue-700">
            Retry loading
          </button>
        ) : <p role="status" className="text-sm text-slate-600">Loading robotics page…</p>)}
        {settings && (
          <form onSubmit={save}>
            <fieldset disabled={saving || refreshing} className="min-w-0 space-y-4 disabled:opacity-60">
              {editorFields.map(field => {
                const id = `robotics-${field.key}`;
                const props = {
                  id,
                  maxLength: field.maxLength,
                  value: settings[field.key],
                  onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                    setSettings({ ...settings, [field.key]: event.target.value }),
                };
                return (
                  <div key={id}>
                    <label htmlFor={id} className={labelClass}>{field.label}</label>
                    {"rows" in field ? <textarea {...props} className={textareaClass} rows={field.rows} /> : <input {...props} className={inputClass} />}
                  </div>
                );
              })}
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold text-slate-700">Selected robotics projects</legend>
                <div className="flex flex-wrap items-end gap-3">
                  <div className="flex-1">
                    <label htmlFor="robotics-filter" className="sr-only">Filter projects</label>
                    <input id="robotics-filter" className={inputClass} value={filter} placeholder="Filter projects" onChange={event => setFilter(event.target.value)} />
                  </div>
                  <button type="button" onClick={() => void refreshProjects()} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700">
                    Refresh project list
                  </button>
                </div>
                <p className="text-sm text-slate-600">{settings.project_ids.length} selected</p>
                <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-slate-200 p-3">
                  {visibleProjects.length === 0 && <p className="text-sm text-slate-600">{projects.length ? "No matching projects." : "No projects available."}</p>}
                  {visibleProjects.map(project => (
                    <label key={project.id} className="flex items-start gap-2 text-sm text-slate-800">
                      <input
                        type="checkbox"
                        className={`${checkboxClass} shrink-0`}
                        checked={settings.project_ids.includes(project.id)}
                        onChange={event => setSettings({
                          ...settings,
                          project_ids: event.target.checked
                            ? [...settings.project_ids, project.id]
                            : settings.project_ids.filter(id => id !== project.id),
                        })}
                      />
                      {project.name}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                {saving ? "Saving…" : "Save robotics page"}
              </button>
            </fieldset>
          </form>
        )}
      </section>
      <RobotManager />
      <ResumeManager kind="robotics" />
    </div>
  );
}
