import Image from "next/image";
import Link from "next/link";
import { FiArrowUpRight, FiArrowDown } from "react-icons/fi";
import Arm from "./Arm";
import Gallery from "./Gallery";
import { listRobots } from "./listRobots";
import styles from "./robotics.module.css";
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
  const [page, robots] = await Promise.all([loadRobotics(), listRobots().catch(error => {
    console.error("Robot gallery unavailable", error);
    return [];
  })]);
  const research = page?.research_body.trim() ? await markdownToHtml(page.research_body) : "";

  const hasResearch = Boolean(page?.research_title || research);
  const projects = page?.projects ?? [];
  const projectNumber = robots.length ? 2 : 1;
  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <div>
          <div className={styles.label}>Leon Long / Robotics</div>
          <h1 className={(page?.intro_title.length ?? 0) > 12 ? styles.long : undefined}>
            {page?.intro_title || "Robotics"}
          </h1>
          {page?.intro_summary && <p>{page.intro_summary}</p>}
          {!page && <p>Robotics content is temporarily unavailable.</p>}
          <div className={styles.actions}>
            {page?.resume_url && <ResumeLink href={page.resume_url}>View robotics résumé</ResumeLink>}
            {!!robots.length && <a href="#robots">Robots <FiArrowDown /></a>}
            {!!projects.length && <a href="#robotics-projects">Projects <FiArrowDown /></a>}
            {hasResearch && <a href="#robotics-research">Research <FiArrowDown /></a>}
          </div>
        </div>
        <Arm />
      </header>
      {!!robots.length && <Gallery robots={robots} />}

      {!!projects.length && (
        <section id="robotics-projects" aria-labelledby="projects-title">
          <div className={styles.label}>0{projectNumber} / Projects</div>
          <h2 id="projects-title">Selected robotics projects</h2>
          <div className={styles.projects}>
            {projects.map((project, index) => (
              <Link key={project.id} href={`/projects/${project.id}`} className={styles.project}>
                <div className={styles.photo}>
                  {project.image_url ? (
                    <Image src={project.image_url} alt="" fill sizes="(max-width: 740px) 100vw, 40vw" className="object-cover" />
                  ) : <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>}
                </div>
                <div className={styles.details}>
                  <div className={styles.status}>{project.is_completed ? "Completed" : "On-going"} <FiArrowUpRight /></div>
                  <h3>{project.name}</h3>
                  {project.description && <p className="line-clamp-5">{project.description}</p>}
                  <ul>{project.skills.map((skill, i) => <li key={i}>{skill.name}</li>)}</ul>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
      {hasResearch && (
        <section id="robotics-research" aria-labelledby="research-title" className={styles.research}>
          <div>
            <div className={styles.label}>0{projects.length ? projectNumber + 1 : projectNumber} / Research</div>
            <h2 id="research-title">{page?.research_title || "Robotics research"}</h2>
          </div>
          {research && <div className="prose prose-slate min-w-0 max-w-none" dangerouslySetInnerHTML={{ __html: research }} />}
        </section>
      )}
    </main>
  );
}
