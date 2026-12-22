import ProjectCarousel from "./components/ProjectCarousel";
import GitHubContributionCalendar from "./components/GitHubContributionCalendar";
import HomeResumeLink from "./components/HomeResumeLink";
import RoleRotator from "./components/RoleRotator";
import TiltSection from "./components/TiltSection";
import Link from 'next/link'; // Import Link from next/link
import { FiArrowUpRight } from "react-icons/fi";
import { FaLinkedin, FaGithub } from "react-icons/fa";
import Image from "next/image";
import ScrollEffect from "./components/ScrollEffect";
import { Suspense } from "react";

interface SkillBase {
  name: string;
  parent_id: number | null;
  category_id: number | null;
}

interface ProjectBase {
  name: string;
  description: string;
  is_completed: boolean;
  featured: boolean;
  content: string | null;
}

interface LearningBase {
  title: string;
  url: string | null;
  description: string;
  is_completed: boolean;
}

interface CategoryBase {
  name: string;
}

interface ActivityBase {
  title: string;
  type: string;
  organization: string | null;
  description: string | null;
  start_date: string | null;
  end_date: string | null;
  is_current: boolean;
}

interface UserBase {
  name: string;
  email: string;
  phone_number: string | null;
  linkedin_url: string | null;
  github_url: string | null;
  personal_website: string | null;
  description: string | null;
}

export type SkillRead = SkillBase & {
  id: number;
}

export type SkillCreate = SkillBase

export type ProjectGalleryImageRead = {
  id: number;
  project_id: number;
  image_url: string;
  description: string | null;
  sort_order: number;
}

export type ProjectRead = ProjectBase & {
  id: number;
  skills: SkillRead[];
  image_url: string | null;
  gallery_images: ProjectGalleryImageRead[];
}

export type ProjectCreate = ProjectBase & {
  skills: number[]; // array of skill IDs
}

export type LearningRead = LearningBase & {
  id: number;
  skills: SkillRead[];
}

export type LearningCreate = LearningBase & {
  skill_ids: number[]; // array of skill IDs
}

export type CategoryRead = CategoryBase & {
  id: number;
}

export type ActivityRead = ActivityBase & {
    id: number;
    skills: SkillRead[];
}

export type UserRead = UserBase & {
  id: number;
}


const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const revalidate = 300;

async function fetchProjects(): Promise<ProjectRead[]> {
  const res = await fetch(`${API_URL}/projects/`, { next: { revalidate } });
  if (!res.ok) {
    throw new Error(`Failed to fetch projects: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as ProjectRead[];
}

// returns an array of skills
export async function fetchSkills(): Promise<SkillRead[]> {
  const res = await fetch(`${API_URL}/skills/`, { next: { revalidate } });
  if (!res.ok) {
    throw new Error(`Failed to fetch skills: ${res.status} ${res.statusText}`);
  }
  const skillsArray = (await res.json()) as SkillRead[];
  return skillsArray;
}

async function fetchLearnings(): Promise<LearningRead[]> {
  const res = await fetch(`${API_URL}/learnings/`, { next: { revalidate } });
  if (!res.ok) {
    throw new Error(`Failed to fetch learnings: ${res.status} ${res.statusText}`);
  }
  const learningsArray = (await res.json()) as LearningRead[];
  return learningsArray;
}

async function fetchCategories(): Promise<CategoryRead[]> {
  const res = await fetch(`${API_URL}/categories/`, { next: { revalidate } });
  if (!res.ok) {
    throw new Error(`Failed to fetch categories: ${res.status} ${res.statusText}`);
  }
  const data = await res.json();
  return data as CategoryRead[];
}

function HomeLoadingScreen() {
  return (
    <div
      className="fixed inset-0 z-[100] flex min-h-screen flex-col items-center justify-center gap-4 bg-[#fffefe] text-[#131313]"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <div
        className="h-8 w-8 animate-spin border-4 border-red-100 border-t-[var(--signal)] border-r-[var(--signal)] motion-reduce:animate-none"
        aria-hidden="true"
      />
      <p className="text-base font-medium">Loading, please wait</p>
    </div>
  );
}

async function HomePageContent() {
  const [allProjects, skills, learnings, categories] = await Promise.all([
    fetchProjects(),
    fetchSkills(),
    fetchLearnings(),
    fetchCategories(),
  ]);
  const featuredProjects = allProjects.filter((project) => project.featured);
  const completedProjects = allProjects.filter((project) => project.is_completed);
  return (
    <main className="home">
      <ScrollEffect>
        <TiltSection>
          <div className="identity">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <p className="eyebrow">Welcome to my profile page</p>
              <Link href="/robotics" className="robotics-link">
                Explore Robotics <FiArrowUpRight aria-hidden="true" size={17} />
              </Link>
            </div>
            <h1>Leon <strong>Long</strong></h1>
            <div className="profile-actions">
              <HomeResumeLink />
              <Link href="https://www.linkedin.com/in/leon-long-89a595317/" aria-label="LinkedIn" target="_blank" rel="noopener noreferrer">
                <FaLinkedin size={22} />
              </Link>
              <Link href="https://github.com/namerror/" aria-label="GitHub" target="_blank" rel="noopener noreferrer">
                <FaGithub size={22} />
              </Link>
            </div>
          </div>
          <RoleRotator skills={skills} categories={categories} />
          <div className="sm:hidden text-sm">Student • Engineer • Researcher</div>
        </TiltSection>
        <section id="projects" className="project-field scroll-mt-16">
          <Image
            src="/white_glass.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="facets" aria-hidden="true" />
          <section className="site-width relative z-10">
            <h2 className="section-title mb-8">Projects</h2>

            <div className="mb-12">
              <h3 className="collection-title">Featured</h3>
              <ProjectCarousel projects={featuredProjects} featured />
            </div>

            <div>
              <h3 className="collection-title">Completed</h3>
              <ProjectCarousel projects={completedProjects}/>
            </div>
          </section>
        </section>
        <GitHubContributionCalendar />
        <section className="learning site-width">
          <h2 className="section-title mb-8">Learning</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {learnings.map((learning) => (
              <a
                key={learning.id}
                href={learning.url || '#'}
                target={learning.url ? "_blank" : undefined}
                rel={learning.url ? "noopener noreferrer" : undefined}
                className={`learning-item ${
                  learning.url ? 'cursor-pointer' : 'cursor-default'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <h3 className="text-lg font-semibold">{learning.title}</h3>
                  <span
                    className={`text-xs px-2 py-1 rounded ${
                      learning.is_completed
                        ? 'bg-red-50 text-red-800'
                        : 'bg-[var(--ink)] text-white'
                    }`}
                  >
                    {learning.is_completed ? 'Completed' : 'Ongoing'}
                  </span>
                </div>
                <p className="text-gray-700 mb-3">{learning.description}</p>
                {learning.skills && learning.skills.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {learning.skills.map((skill) => (
                      <span
                        key={skill.id}
                        className="text-xs px-2 py-1 bg-slate-100 text-slate-700"
                      >
                        {skill.name}
                      </span>
                    ))}
                  </div>
                )}
              </a>
            ))}
          </div>
        </section>

        <section className="site-width pb-12 text-slate-600">
          <h2 className="eyebrow">More features coming soon</h2>
        </section>
      </ScrollEffect>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<HomeLoadingScreen />}>
      <HomePageContent />
    </Suspense>
  );
}
