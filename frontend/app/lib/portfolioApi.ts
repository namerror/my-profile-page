import type { ProjectCardData } from "../components/ProjectCard";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export type ResumeKind = "general" | "robotics";
export type ResumeDocument = { url: string | null };

export type RoboticsContent = {
  intro_title: string;
  intro_summary: string;
  research_title: string;
  research_body: string;
};

export type RoboticsSettings = RoboticsContent & { project_ids: number[] };
export type RoboticsEditorData = RoboticsSettings & { project_options: { id: number; name: string }[] };
export type RoboticsPageData = RoboticsContent & { projects: ProjectCardData[]; resume_url: string | null };
