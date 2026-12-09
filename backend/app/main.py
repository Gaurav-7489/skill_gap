from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException

from app.api.accounts import auth, profile
from app.api.admin import router as admin
from app.api.analytics import analytics, dashboard, notifications
from app.api.development import applications, builder, interviews, projects
from app.api.intelligence import careers, jobs, resources, skills
from app.api.resumes import router as resumes
from app.api.roadmaps import router as roadmaps
from app.core.body_limit import UploadBodyLimit
from app.core.config import settings
from app.database.session import engine

app = FastAPI(title="SkillBridge AI", version="1.0.0", docs_url="/api/docs", openapi_url="/api/openapi.json")
app.add_middleware(UploadBodyLimit, max_bytes=max(settings().upload_max_bytes, 2 * 1024 * 1024) + 256 * 1024)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings().origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def browser_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path.startswith("/api"):
        response.headers["Cache-Control"] = "no-store"
    return response


@app.exception_handler(HTTPException)
async def http_error(_request: Request, error: HTTPException):
    return JSONResponse({"detail": error.detail}, status_code=error.status_code, headers=error.headers)


@app.exception_handler(RequestValidationError)
async def validation_error(_request: Request, error: RequestValidationError):
    details = [{"field": ".".join(map(str, issue["loc"])), "message": issue["msg"]} for issue in error.errors()]
    return JSONResponse({"detail": "Check the submitted fields.", "errors": details}, status_code=422)


@app.get("/api/health", tags=["health"])
def health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
    except SQLAlchemyError:
        raise HTTPException(503, "Database unavailable.") from None
    return {"status": "ok", "database": engine.dialect.name}


app.include_router(auth, prefix="/api")
app.include_router(profile, prefix="/api")
app.include_router(resumes, prefix="/api")

for router in (careers, jobs, resources, skills, roadmaps):
    app.include_router(router, prefix="/api")

for router in (admin, analytics, dashboard, notifications, applications, builder, interviews, projects):
    app.include_router(router, prefix="/api")
