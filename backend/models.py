from sqlalchemy import Column, String, Integer, Float, Text, BigInteger, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


# =========================
# STUDENTS
# =========================
class Student(Base):
    __tablename__ = "students"

    student_id    = Column(Integer, primary_key=True, autoincrement=True)
    name          = Column(Text, nullable=False)
    email         = Column(Text, unique=True, nullable=False, index=True)
    password_hash = Column(Text, nullable=False)
    created_at    = Column(DateTime(timezone=True), server_default=func.now())

    proctor_events   = relationship("ProctorEvent",   back_populates="student", cascade="all, delete")
    code_submissions = relationship("CodeSubmission", back_populates="student", cascade="all, delete")


# =========================
# ADMINS
# =========================
class Admin(Base):
    __tablename__ = "admins"

    admin_id      = Column(Integer, primary_key=True, autoincrement=True)
    name          = Column(Text, nullable=False)
    email         = Column(Text, unique=True, nullable=False, index=True)
    password_hash = Column(Text, nullable=False)


# =========================
# PROCTOR EVENTS
# =========================
class ProctorEvent(Base):
    __tablename__ = "proctor_events"

    event_id   = Column(Integer, primary_key=True, autoincrement=True)
    student_id = Column(Integer, ForeignKey("students.student_id", ondelete="CASCADE"), nullable=False, index=True)
    event_type = Column(Text, nullable=False)
    severity   = Column(Text)
    confidence = Column(Float)
    direction  = Column(Text)
    timestamp  = Column(BigInteger, nullable=False)

    student = relationship("Student", back_populates="proctor_events")


# =========================
# CODE SUBMISSIONS
# =========================
class CodeSubmission(Base):
    __tablename__ = "code_submissions"

    submission_id = Column(Integer, primary_key=True, autoincrement=True)
    student_id    = Column(Integer, ForeignKey("students.student_id", ondelete="CASCADE"), nullable=False, index=True)
    language      = Column(Text, nullable=False)
    code          = Column(Text, nullable=False)
    stdout        = Column(Text)
    stderr        = Column(Text)
    exit_code     = Column(Integer)
    submitted_at  = Column(DateTime(timezone=True), server_default=func.now())

    student = relationship("Student", back_populates="code_submissions")