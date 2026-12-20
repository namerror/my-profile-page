"""Independent PDF uploads for the homepage and robotics page."""

import logging
import os
from urllib.parse import urlparse
from uuid import uuid4

import httpx
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .. import crud, schemas
from ..db.session import get_db
from .auth import get_current_admin

router = APIRouter(prefix="/resumes", tags=["resumes"])
logger = logging.getLogger(__name__)
BLOB_API_URL = "https://vercel.com/api/blob"
MAX_PDF_BYTES = 4 * 1024 * 1024


def _read_pdf(file: UploadFile) -> bytes:
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Choose a PDF file.")
    contents = file.file.read(MAX_PDF_BYTES + 1)
    if len(contents) > MAX_PDF_BYTES:
        raise HTTPException(status_code=413, detail="The PDF must be 4 MiB or smaller.")
    if not contents.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="The file does not have a PDF header.")
    return contents


def _blob_headers() -> dict[str, str]:
    token = os.getenv("BLOB_READ_WRITE_TOKEN")
    if not token:
        raise HTTPException(status_code=503, detail="Résumé storage is unavailable.")
    token_parts = token.split("_", 4)
    return {
        "Authorization": f"Bearer {token}",
        "x-api-version": "12",
        "x-vercel-blob-store-id": token_parts[3] if len(token_parts) >= 4 else "",
    }


def _upload_pdf(kind: schemas.ResumeKind, contents: bytes) -> str:
    pathname = f"resumes/{kind}-{uuid4().hex}.pdf"
    headers = {
        **_blob_headers(),
        "x-vercel-blob-access": "public",
        "x-content-type": "application/pdf",
        "x-add-random-suffix": "0",
    }
    try:
        response = httpx.put(
            f"{BLOB_API_URL}/",
            content=contents,
            headers=headers,
            params={"pathname": pathname},
            timeout=30,
        )
        response.raise_for_status()
        url = response.json()["url"]
        parsed = urlparse(url)
        if (
            parsed.scheme != "https"
            or not (parsed.hostname or "").endswith(".public.blob.vercel-storage.com")
            or parsed.path != f"/{pathname}"
        ):
            raise ValueError("Unexpected Blob URL")
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as error:
        raise HTTPException(status_code=502, detail="Could not upload the PDF to storage.") from error
    return url


def _delete_previous_pdf(url: str | None) -> None:
    if not url:
        return
    try:
        response = httpx.post(f"{BLOB_API_URL}/delete", headers=_blob_headers(), json={"urls": [url]})
        response.raise_for_status()
    except (httpx.HTTPError, HTTPException):
        logger.warning("Could not delete an unused résumé PDF from Blob storage")


@router.get("/{kind}/", response_model=schemas.ResumeRead)
def read_resume(kind: schemas.ResumeKind, db: Session = Depends(get_db)):
    return schemas.ResumeRead(url=crud.get_resume_url(db, kind))


@router.put("/{kind}/", response_model=schemas.ResumeRead, dependencies=[Depends(get_current_admin)])
def upload_resume(kind: schemas.ResumeKind, file: UploadFile = File(...), db: Session = Depends(get_db)):
    url = _upload_pdf(kind, _read_pdf(file))
    try:
        previous_url = crud.replace_resume_url(db, kind, url)
    except IntegrityError as error:
        db.rollback()
        _delete_previous_pdf(url)
        raise HTTPException(status_code=409, detail="The résumé changed. Reload and try again.") from error
    _delete_previous_pdf(previous_url)
    return schemas.ResumeRead(url=url)


@router.delete("/{kind}/", status_code=204, dependencies=[Depends(get_current_admin)])
def remove_resume(kind: schemas.ResumeKind, db: Session = Depends(get_db)):
    _delete_previous_pdf(crud.replace_resume_url(db, kind, None))
