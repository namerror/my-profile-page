import { FiArrowUpRight } from "react-icons/fi";
import Link from "next/link";
import Image from "next/image";
import type { ProjectRead } from "../page";

export type ProjectCardData = Pick<ProjectRead, "id" | "name" | "is_completed" | "skills" | "image_url"> & {
  description: string | null;
};

type ProjectCardProps = ProjectCardData & {
  featured?: boolean;
}

export default function ProjectCard({
  id,
  name,
  description,
  is_completed,
  skills,
  image_url,
  featured = false,
}: ProjectCardProps) {
  return (
    <Link className="project-tile" href={`/projects/${id}`}>
      <div className="tile-image">
        {image_url ? (
          <Image src={image_url} alt="" fill className="object-cover"
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw" />
        ) : <span aria-hidden="true">{name.slice(0, 2)}</span>}
        {featured && <span className="tile-flag">Featured</span>}
      </div>
      <div className="tile-copy">
        <div className="flex items-center justify-between">
          <span className="eyebrow">{is_completed ? "Completed" : "On-going"}</span>
          <FiArrowUpRight size={23} aria-hidden/>
        </div>
        <h3>{name}</h3>
        <p className="line-clamp-5 text-sm leading-relaxed">{description}</p>
        <div className="mt-auto flex flex-wrap gap-2 pt-5">
          {skills.map((skill, index) => <span key={index} className="skill-tag">{skill.name}</span>)}
        </div>
      </div>
    </Link>
  );
}
