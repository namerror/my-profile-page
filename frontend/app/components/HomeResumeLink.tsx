"use client";

import { useEffect, useState } from "react";
import ResumeLink from "./ResumeLink";
import { API_URL, type ResumeDocument } from "../lib/portfolioApi";

export default function HomeResumeLink() {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadResume() {
      try {
        const response = await fetch(`${API_URL}/resumes/general/`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const document = (await response.json()) as ResumeDocument;
        if (!controller.signal.aborted) setUrl(document.url);
      } catch {
        // The résumé is optional, so loading it never blocks the homepage.
      }
    }

    void loadResume();
    return () => controller.abort();
  }, []);

  return url && <div className="mt-5"><ResumeLink href={url}>View résumé</ResumeLink></div>;
}
