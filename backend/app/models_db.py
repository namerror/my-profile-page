''' SQL Alchemy ORM models '''

from sqlalchemy import CheckConstraint, Column, Integer, String, Boolean, ForeignKey, Table, Text
from sqlalchemy.orm import relationship, Mapped, mapped_column
from .db.base import Base

project_skill = Table(
    "project_skill",
    Base.metadata,
    Column("project_id", Integer, ForeignKey("projects.id"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id"), primary_key=True),
)

learning_skill = Table(
    "learning_skill",
    Base.metadata,
    Column("learning_id", Integer, ForeignKey("learnings.id"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id"), primary_key=True),
)

activity_skill = Table(
    "activity_skill",
    Base.metadata,
    Column("activity_id", Integer, ForeignKey("activities.id"), primary_key=True),
    Column("skill_id", Integer, ForeignKey("skills.id"), primary_key=True),
)

class Category(Base):
    __tablename__ = "categories"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)

class Skill(Base):
    __tablename__ = "skills"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String, unique=True, index=True, nullable=False)
    parent_id: Mapped[int] = mapped_column(Integer, ForeignKey("skills.id"), nullable=True)
    parent = relationship("Skill", remote_side=[id], backref="children")
    category_id: Mapped[int] = mapped_column(Integer, ForeignKey("categories.id"), nullable=True)
    category = relationship("Category", backref="skills")
class Project(Base):
    __tablename__ = "projects"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String, index=True, nullable=False)
    description: Mapped[str] = mapped_column(String, nullable=True)
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False)
    featured: Mapped[bool] = mapped_column(Boolean, default=False)
    skills = relationship("Skill", secondary=project_skill, backref="projects")
    content: Mapped[str] = mapped_column(Text, nullable=True) # Markdown body
    image_url: Mapped[str] = mapped_column(String, nullable=True)  # Relative URL path to uploaded image
    gallery_images = relationship(
        "ProjectGalleryImage",
        back_populates="project",
        cascade="all, delete-orphan",
        order_by="ProjectGalleryImage.sort_order",
    )

class ProjectGalleryImage(Base):
    __tablename__ = "project_gallery_images"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    project_id: Mapped[int] = mapped_column(Integer, ForeignKey("projects.id"), index=True, nullable=False)
    image_url: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    project = relationship("Project", back_populates="gallery_images")

# A learning resource such as book, link, video, etc.
class Learning(Base):
    __tablename__ = "learnings"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String, index=True, nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    skills = relationship("Skill", secondary=learning_skill, backref="learnings")
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False)

# Activities include past/current jobs, volunteer work, internships, study etc.
class Activity(Base):
    __tablename__ = "activities"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String, index=True, nullable=False)
    type: Mapped[str] = mapped_column(String, nullable=False)  # e.g., "job", "volunteer", "internship", "study"
    organization: Mapped[str] = mapped_column(String, nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    start_date: Mapped[str] = mapped_column(String, nullable=True)  # ISO format date
    end_date: Mapped[str] = mapped_column(String, nullable=True)    # ISO format date
    is_current: Mapped[bool] = mapped_column(Boolean, default=False)
    skills = relationship("Skill", secondary=activity_skill, backref="activities") # skills associated with this activity

# User profile - only one profile allowed for single-user application
class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String, nullable=False)
    email: Mapped[str] = mapped_column(String, unique=True, nullable=False)
    phone_number: Mapped[str] = mapped_column(String, nullable=True)
    linkedin_url: Mapped[str] = mapped_column(String, nullable=True)
    github_url: Mapped[str] = mapped_column(String, nullable=True)
    personal_website: Mapped[str] = mapped_column(String, nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=True)


robotics_page_project = Table(
    "robotics_page_projects",
    Base.metadata,
    Column("page_id", ForeignKey("robotics_page.id", ondelete="CASCADE"), primary_key=True),
    Column("project_id", ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True),
)


class RoboticsPage(Base):
    __tablename__ = "robotics_page"
    __table_args__ = (CheckConstraint("id = 1", name="ck_robotics_page_singleton"),)

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=False)
    intro_title: Mapped[str] = mapped_column(String(200))
    intro_summary: Mapped[str] = mapped_column(Text)
    research_title: Mapped[str] = mapped_column(String(200))
    research_body: Mapped[str] = mapped_column(Text)
    projects: Mapped[list[Project]] = relationship(
        secondary=robotics_page_project, backref="robotics_pages"
    )


class ResumeDocument(Base):
    __tablename__ = "resume_documents"
    __table_args__ = (
        CheckConstraint("kind IN ('general', 'robotics')", name="ck_resume_document_kind"),
    )

    kind: Mapped[str] = mapped_column(String(16), primary_key=True)
    url: Mapped[str | None] = mapped_column(Text)
