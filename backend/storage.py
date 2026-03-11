import time
from typing import Optional
from sqlalchemy import select
from database import AsyncSessionLocal
from models import ProctorEvent, CodeSubmission, Student


# =========================
# ADD PROCTOR EVENT
# =========================
async def add_event(student_id: str, event: dict) -> None:
    """
    Drop-in replacement for old in-memory add_event.
    student_id here is a string like "student_001" OR a numeric string.
    We resolve it to the DB integer via email/id lookup.
    """
    async with AsyncSessionLocal() as db:
        # Resolve student_id to integer primary key
        db_student_id = await _resolve_student_id(db, student_id)
        if db_student_id is None:
            return  # unknown student, skip silently

        db_event = ProctorEvent(
            student_id = db_student_id,
            event_type = event.get("type", "unknown"),
            severity   = event.get("severity", "medium"),
            confidence = event.get("confidence"),
            direction  = event.get("direction"),
            timestamp  = event.get("timestamp", int(time.time() * 1000)),
        )
        db.add(db_event)
        await db.commit()


async def _resolve_student_id(db, raw_id: str) -> Optional[int]:
    """
    raw_id may be a numeric string (actual student_id from JWT)
    or a legacy string like 'student_001'.
    """
    if str(raw_id).isdigit():
        return int(raw_id)
    # Try to find by email pattern (legacy fallback)
    result = await db.execute(
        select(Student).where(Student.email == f"{raw_id}@exam.local")
    )
    student = result.scalar_one_or_none()
    return student.student_id if student else None


# =========================
# GET EVENTS FOR STUDENT
# =========================
async def get_events(student_id: str) -> list[dict]:
    async with AsyncSessionLocal() as db:
        sid = int(student_id) if str(student_id).isdigit() else None
        if sid is None:
            return []

        result = await db.execute(
            select(ProctorEvent)
            .where(ProctorEvent.student_id == sid)
            .order_by(ProctorEvent.timestamp.desc())
        )
        rows = result.scalars().all()

    return [
        {
            "event_id":   row.event_id,
            "studentId":  str(row.student_id),
            "type":       row.event_type,
            "severity":   row.severity,
            "confidence": row.confidence,
            "direction":  row.direction,
            "timestamp":  row.timestamp,
        }
        for row in rows
    ]


# =========================
# GET ALL STUDENTS (with events)
# =========================
async def get_all_students() -> list[dict]:
    async with AsyncSessionLocal() as db:
        result = await db.execute(
            select(ProctorEvent.student_id).distinct()
        )
        student_ids = [row[0] for row in result.all()]

        students = []
        for sid in student_ids:
            student = await db.get(Student, sid)
            students.append({
                "id":   str(sid),
                "name": student.name if student else f"Student {sid}",
            })
        return students


# =========================
# SAVE CODE SUBMISSION
# =========================
async def save_code_submission(
    student_id: int,
    language:   str,
    code:       str,
    stdout:     str,
    stderr:     str,
    exit_code:  int,
) -> None:
    async with AsyncSessionLocal() as db:
        submission = CodeSubmission(
            student_id = student_id,
            language   = language,
            code       = code,
            stdout     = stdout,
            stderr     = stderr,
            exit_code  = exit_code,
        )
        db.add(submission)
        await db.commit()