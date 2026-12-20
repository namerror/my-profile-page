import ProjectCard from "../components/ProjectCard";
import ResumeLink from "../components/ResumeLink";
import { markdownToHtml } from "../lib/markdown";
import { API_URL, type RoboticsPageData } from "../lib/portfolioApi";

export const metadata = { title: "Robotics | Leon Long" };

async function loadRobotics(): Promise<RoboticsPageData | null> {
  try {
    const response = await fetch(`${API_URL}/robotics/`, { cache: "no-store" });
    return response.ok ? await response.json() as RoboticsPageData : null;
  } catch {
    return null;
  }
}

export default async function RoboticsPage() {
  const page = await loadRobotics();
  const research = page?.research_body.trim() ? await markdownToHtml(page.research_body) : "";

  return (
    <main className="mx-auto max-w-7xl space-y-12 px-6 py-12 sm:px-8 sm:py-16">
      <header className="max-w-3xl space-y-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">{page?.intro_title || "Robotics"}</h1>
        {page?.intro_summary && (
          <p className="whitespace-pre-line text-lg leading-relaxed text-gray-700">{page.intro_summary}</p>
        )}
        {page?.resume_url && <ResumeLink href={page.resume_url}>View robotics résumé</ResumeLink>}
      </header>
      {!page && <p className="text-gray-600">Robotics content is temporarily unavailable.</p>}
      {!!page?.projects.length && (
        <section aria-labelledby="robotics-projects">
          <h2 id="robotics-projects" className="mb-5 text-2xl font-semibold">Selected robotics projects</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {page.projects.map(project => <ProjectCard key={project.id} {...project} />)}
          </div>
        </section>
      )}
      {(page?.research_title || research) && (
        <section aria-labelledby="robotics-research" className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-8">
          <h2 id="robotics-research" className="text-2xl font-semibold">{page?.research_title || "Robotics research"}</h2>
          {research && <div className="prose mt-4 max-w-3xl" dangerouslySetInnerHTML={{ __html: research }} />}
        </section>
      )}
    </main>
  );
}
