import { ProjectRead } from "@/app/page"
import ProjectGallery from "@/app/components/ProjectGallery";
import Link from "next/link";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

async function markdownToHtml(markdown: string): Promise<string> {
    const result = await unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(remarkRehype)
        .use(rehypeSanitize)
        .use(rehypeStringify)
        .process(markdown);
    return String(result);
}

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const res = await fetch(`${API_URL}/projects/${id}/`, { next: { revalidate: 0 }, cache: "no-store" });
    if (!res.ok) {
        return <div className="p-8">Failed to load project.</div>;
    }
    const project = (await res.json()) as ProjectRead;
    const htmlContent = project.content ? await markdownToHtml(project.content) : "<p>No content available.</p>";

    return (
        <main className="editorial case-study">
            <div className="max-w-3xl">
                <Link href="/" className="back-link">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                    </svg>
                    Back to Home
                </Link>
                <h1 className="display-title">{project.name}</h1>
                <div className="mt-4 flex flex-wrap gap-2">
                    {project.skills.map(skill => (
                        <span
                            key={skill.id}
                            className="skill-tag"
                        >
                            {skill.name}
                        </span>
                    ))}
                </div>
                <div className="project-summary">
                    <p className="text-gray-600">{project.description}</p>
                </div>
            </div>

            <ProjectGallery images={project.gallery_images ?? []} />

            <article className="prose prose-lg reading" dangerouslySetInnerHTML={{ __html: htmlContent }} />
        </main>
    );
}
