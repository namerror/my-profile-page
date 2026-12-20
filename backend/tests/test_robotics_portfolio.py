from io import BytesIO

import httpx
import pytest
from fastapi import HTTPException, UploadFile
from starlette.datastructures import Headers

from app import crud, models_db, schemas
from app.api import resumes, robotics


def test_editor_includes_all_projects_and_public_page_only_shows_selected_projects(db):
    projects = [models_db.Project(name=f"Project {index:03}") for index in range(105)]
    db.add_all(projects)
    db.commit()
    empty_page = robotics.read_robotics(db)
    assert empty_page.projects == []
    assert empty_page.resume_url is None
    assert len(robotics.read_robotics_editor(db).project_options) == 105

    selected_ids = [projects[-1].id, projects[0].id]
    settings = schemas.RoboticsUpdate(
        intro_title=" Robotics work ",
        intro_summary="Exploring autonomy",
        research_title="Motion planning",
        research_body="    Preserve indentation\n",
        project_ids=[*selected_ids, selected_ids[0]],
    )
    crud.save_robotics_page(db, settings)
    page = robotics.read_robotics(db)
    assert page.intro_title == "Robotics work"
    assert page.intro_summary == "Exploring autonomy"
    assert page.research_title == "Motion planning"
    assert page.research_body == settings.research_body
    assert [project.id for project in page.projects] == selected_ids[::-1]

    crud.save_robotics_page(db, settings.model_copy(update={"project_ids": selected_ids[:1]}))
    assert crud.get_project(db, selected_ids[1]) is not None
    assert [project.id for project in robotics.read_robotics(db).projects] == selected_ids[:1]

    crud.delete_project(db, projects[-1])
    assert robotics.read_robotics(db).projects == []
    with pytest.raises(ValueError, match="no longer exists"):
        crud.save_robotics_page(db, settings.model_copy(update={"intro_title": "Unsaved edit"}))
    assert robotics.read_robotics(db).intro_title == "Robotics work"


def pdf_upload(body=b"%PDF-1.7\n", content_type="application/pdf"):
    return UploadFile(BytesIO(body), filename="resume.pdf", headers=Headers({"content-type": content_type}))


@pytest.mark.parametrize(
    ("file", "status_code"),
    [
        (pdf_upload(content_type="text/plain"), 400),
        (pdf_upload(body=b"not a PDF"), 400),
        (pdf_upload(body=b"%PDF-" + b"x" * resumes.MAX_PDF_BYTES), 413),
    ],
)
def test_pdf_validation(file, status_code):
    with pytest.raises(HTTPException) as error:
        resumes._read_pdf(file)
    assert error.value.status_code == status_code


def test_resumes_replace_and_remove_independently(db, monkeypatch):
    blob_base_url = "https://example.public.blob.vercel-storage.com"
    removed_urls = []
    monkeypatch.setenv("BLOB_READ_WRITE_TOKEN", "vercel_blob_rw_example_token")

    def put(url, *, content, headers, params, timeout):
        assert content == b"%PDF-1.7\n"
        assert headers["x-content-type"] == "application/pdf"
        assert headers["x-vercel-blob-access"] == "public"
        request = httpx.Request("PUT", url)
        return httpx.Response(200, request=request, json={"url": f"{blob_base_url}/{params['pathname']}"})

    def delete_blob(url, *, headers, json):
        removed_urls.extend(json["urls"])
        return httpx.Response(200, request=httpx.Request("POST", url))

    monkeypatch.setattr(httpx, "put", put)
    monkeypatch.setattr(httpx, "post", delete_blob)

    general = resumes.upload_resume("general", pdf_upload(), db).url
    original = resumes.upload_resume("robotics", pdf_upload(), db).url
    assert resumes.read_resume("general", db).url == general
    assert robotics.read_robotics(db).resume_url == original

    def unavailable(*args, **kwargs):
        raise httpx.ConnectError("Unavailable")

    with monkeypatch.context() as patches:
        patches.setattr(httpx, "put", unavailable)
        with pytest.raises(HTTPException) as error:
            resumes.upload_resume("robotics", pdf_upload(), db)
        assert error.value.status_code == 502
    assert robotics.read_robotics(db).resume_url == original
    assert removed_urls == []

    replacement = resumes.upload_resume("robotics", pdf_upload(), db).url
    assert replacement != original
    assert removed_urls == [original]
    assert robotics.read_robotics(db).resume_url == replacement
    resumes.remove_resume("robotics", db)
    assert removed_urls == [original, replacement]
    assert resumes.read_resume("general", db).url == general
    assert robotics.read_robotics(db).resume_url is None
