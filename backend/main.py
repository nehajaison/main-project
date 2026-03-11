from fastapi import FastAPI, Body, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
import subprocess, tempfile, os, time

from database import get_db, init_db
from models import Student, Admin
from schemas import SignupRequest, LoginRequest, TokenResponse, ProctorEventIn, RunCodeRequest
from auth import hash_password, verify_password, create_token, require_admin, require_student
from storage import add_event, get_events, get_all_students, save_code_submission
from yolo import detect_objects

app = FastAPI(title="Exam Proctoring API")

# In-memory set of currently active student IDs (cleared on server restart)
ACTIVE_STUDENTS: set[str] = set()

# =========================
# CORS
# =========================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:5174", "http://localhost:5175"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================
# STARTUP
# =========================
@app.on_event("startup")
async def on_startup():
    await init_db()


# =========================
# STUDENT AUTH
# =========================
@app.post("/auth/student/signup", response_model=TokenResponse)
async def student_signup(body: SignupRequest, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(Student).where(Student.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email already registered")

    student = Student(
        name          = body.name,
        email         = body.email,
        password_hash = hash_password(body.password),
    )
    db.add(student)
    await db.commit()
    await db.refresh(student)

    return TokenResponse(
        access_token = create_token(str(student.student_id), "student"),
        student_id   = student.student_id,
        name         = student.name,
    )


@app.post("/auth/student/login", response_model=TokenResponse)
async def student_login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Student).where(Student.email == body.email))
    student = result.scalar_one_or_none()

    if not student or not verify_password(body.password, student.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return TokenResponse(
        access_token = create_token(str(student.student_id), "student"),
        student_id   = student.student_id,
        name         = student.name,
    )


# =========================
# ADMIN AUTH
# =========================
@app.post("/auth/admin/signup", response_model=TokenResponse)
async def admin_signup(body: SignupRequest, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(Admin).where(Admin.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Email already registered")

    admin = Admin(
        name          = body.name,
        email         = body.email,
        password_hash = hash_password(body.password),
    )
    db.add(admin)
    await db.commit()
    await db.refresh(admin)

    return TokenResponse(
        access_token = create_token(str(admin.admin_id), "admin"),
        admin_id     = admin.admin_id,
        name         = admin.name,
    )


@app.post("/auth/admin/login", response_model=TokenResponse)
async def admin_login(body: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Admin).where(Admin.email == body.email))
    admin = result.scalar_one_or_none()

    if not admin or not verify_password(body.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    return TokenResponse(
        access_token = create_token(str(admin.admin_id), "admin"),
        admin_id     = admin.admin_id,
        name         = admin.name,
    )


# =========================
# STUDENT PRESENCE
# =========================
@app.post("/student/active")
async def mark_active(payload: dict = Depends(require_student)):
    ACTIVE_STUDENTS.add(payload["sub"])
    return {"status": "active"}

@app.post("/student/exit")
async def mark_exit(payload: dict = Depends(require_student)):
    ACTIVE_STUDENTS.discard(payload["sub"])
    return {"status": "exited"}


# =========================
# PROCTORING (unchanged API surface)
# =========================
@app.post("/log_event")
async def log_event(event: ProctorEventIn):
    await add_event(event.studentId, event.dict())
    return {"status": "ok"}


@app.get("/admin/students")
async def list_students(payload: dict = Depends(require_admin)):
    """Returns all students who have events (ever active)."""
    return await get_all_students()

@app.get("/admin/students/active")
async def list_active_students(payload: dict = Depends(require_admin)):
    """Returns only currently active (in-exam) student IDs."""
    return list(ACTIVE_STUDENTS)

@app.get("/admin/students/{student_id}/events")
async def student_events(student_id: str, payload: dict = Depends(require_admin)):
    return await get_events(student_id)


# =========================
# YOLO DETECTION (unchanged)
# =========================
@app.post("/detect_objects")
async def detect_objects_api(payload: dict = Body(...)):
    student_id = payload["studentId"]
    image      = payload["image"]

    detections = detect_objects(image, student_id)

    for d in detections:
        await add_event(student_id, {
            "studentId":  student_id,
            "timestamp":  int(time.time() * 1000),
            "type":       d["type"],
            "severity":   "high",
            "confidence": d.get("confidence", 0),
            "direction":  d.get("direction"),
        })

    return {"detections": detections}


# =========================
# CODE RUNNER (unchanged)
# =========================
@app.post("/run")
async def run_code(req: RunCodeRequest):
    with tempfile.TemporaryDirectory() as tmp:
        try:
            if req.language == "python":
                path = os.path.join(tmp, "main.py")
                open(path, "w").write(req.code)
                cmd = ["python", path]
            elif req.language == "javascript":
                path = os.path.join(tmp, "main.js")
                open(path, "w").write(req.code)
                cmd = ["node", path]
            elif req.language == "c":
                src = os.path.join(tmp, "main.c")
                exe = os.path.join(tmp, "a.out")
                open(src, "w").write(req.code)
                subprocess.run(["gcc", src, "-o", exe], check=True)
                cmd = [exe]
            elif req.language == "cpp":
                src = os.path.join(tmp, "main.cpp")
                exe = os.path.join(tmp, "a.out")
                open(src, "w").write(req.code)
                subprocess.run(["g++", src, "-o", exe], check=True)
                cmd = [exe]
            elif req.language == "java":
                src = os.path.join(tmp, "Main.java")
                open(src, "w").write(req.code)
                subprocess.run(["javac", src], check=True)
                cmd = ["java", "-cp", tmp, "Main"]
            else:
                return {"stderr": "Unsupported language", "stdout": "", "exitCode": 1}

            result = subprocess.run(cmd, capture_output=True, text=True, timeout=5)

            if req.student_id:
                await save_code_submission(
                    student_id = req.student_id,
                    language   = req.language,
                    code       = req.code,
                    stdout     = result.stdout,
                    stderr     = result.stderr,
                    exit_code  = result.returncode,
                )

            return {"stdout": result.stdout, "stderr": result.stderr, "exitCode": result.returncode}

        except subprocess.TimeoutExpired:
            return {"stderr": "Execution timed out", "stdout": "", "exitCode": 1}
        except Exception as e:
            return {"stderr": str(e), "stdout": "", "exitCode": 1}