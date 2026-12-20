"""Public robotics page and its admin editor."""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..db.session import get_db
from .auth import get_current_admin

router = APIRouter(prefix="/robotics", tags=["robotics"])


@router.get("/", response_model=schemas.RoboticsRead)
def read_robotics(db: Session = Depends(get_db)):
    page = crud.get_robotics_page(db)
    content = schemas.RoboticsContent.model_validate(page) if page else schemas.RoboticsContent()
    projects = sorted(page.projects, key=lambda project: (project.name.casefold(), project.id)) if page else []
    return schemas.RoboticsRead(
        **content.model_dump(),
        projects=projects,
        resume_url=crud.get_resume_url(db, "robotics"),
    )


@router.get("/editor/", response_model=schemas.RoboticsEditorRead, dependencies=[Depends(get_current_admin)])
def read_robotics_editor(db: Session = Depends(get_db)):
    page = crud.get_robotics_page(db)
    content = schemas.RoboticsContent.model_validate(page) if page else schemas.RoboticsContent()
    return schemas.RoboticsEditorRead(
        **content.model_dump(),
        project_ids=[project.id for project in page.projects] if page else [],
        project_options=crud.list_project_options(db),
    )


@router.put("/", response_model=schemas.RoboticsUpdate, dependencies=[Depends(get_current_admin)])
def update_robotics(settings: schemas.RoboticsUpdate, db: Session = Depends(get_db)):
    try:
        page = crud.save_robotics_page(db, settings)
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    except IntegrityError as error:
        db.rollback()
        raise HTTPException(status_code=409, detail="Robotics data changed. Reload and try again.") from error
    content = schemas.RoboticsContent.model_validate(page)
    return schemas.RoboticsUpdate(**content.model_dump(), project_ids=[project.id for project in page.projects])
