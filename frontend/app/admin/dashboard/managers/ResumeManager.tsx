"use client";

import { useEffect, useState, type FormEvent } from "react";
import ResumeLink from "@/app/components/ResumeLink";
import type { ResumeDocument, ResumeKind } from "@/app/lib/portfolioApi";
import { portfolioRequest } from "./portfolioRequests";
import { actionButtonDelete, actionButtonEdit, inputClass, labelClass } from "./shared";

const MAX_PDF_BYTES = 4 * 1024 * 1024;

export default function ResumeManager({ kind }: { kind: ResumeKind }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const title = kind === "robotics" ? "Robotics résumé" : "General résumé";
  const endpoint = `/resumes/${kind}/`;

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await portfolioRequest(endpoint, "Could not load the résumé.", { signal: controller.signal });
        const document = (await response.json()) as ResumeDocument;
        if (!controller.signal.aborted) setUrl(document.url);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadFailed(true);
          setError(error instanceof Error ? error.message : "Could not load the résumé.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [endpoint, loadAttempt]);

  async function update(method: "PUT" | "DELETE", event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const form = event?.currentTarget;
    const body = form ? new FormData(form) : undefined;
    const file = body?.get("file");
    setFeedback("");
    setError("");
    if (method === "PUT" && (!(file instanceof File) || file.size > MAX_PDF_BYTES)) {
      setError("Choose a PDF that is 4 MiB or smaller.");
      return;
    }

    setSaving(true);
    try {
      const response = await portfolioRequest(endpoint, "Could not update the résumé.", { method, body });
      const document = method === "PUT" ? (await response.json()) as ResumeDocument : { url: null };
      setUrl(document.url);
      form?.reset();
      setFeedback(method === "PUT" ? "Résumé saved." : "Résumé removed.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not update the résumé.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-xl font-semibold">{title}</h2>
      {loading && <p role="status" className="text-sm text-slate-600">Loading résumé…</p>}
      {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
      {loadFailed && (
        <button type="button" className={actionButtonEdit} onClick={() => {
          setError("");
          setLoadFailed(false);
          setLoading(true);
          setLoadAttempt(attempt => attempt + 1);
        }}>Refresh résumé</button>
      )}
      {feedback && <p role="status" className="text-sm text-green-700">{feedback}</p>}
      {url && (
        <div className="flex flex-wrap items-center gap-3">
          <ResumeLink href={url}>View current PDF</ResumeLink>
          <button type="button" className={actionButtonDelete} disabled={saving} onClick={() => void update("DELETE")}>
            Remove PDF
          </button>
        </div>
      )}
      <form onSubmit={event => void update("PUT", event)}>
        <fieldset disabled={loading || loadFailed || saving} className="max-w-md space-y-2 disabled:opacity-60">
          <label className={labelClass} htmlFor={`resume-${kind}`}>PDF file</label>
          <input id={`resume-${kind}`} name="file" required type="file" accept="application/pdf,.pdf" className={inputClass} />
          <p className="text-sm text-slate-600">Maximum size 4 MiB. The PDF will be public.</p>
          <button type="submit" className={actionButtonEdit}>{url ? "Replace PDF" : "Upload PDF"}</button>
        </fieldset>
      </form>
      {saving && <p role="status" className="text-sm text-slate-600">Updating résumé…</p>}
    </section>
  );
}
