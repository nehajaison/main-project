from pydantic import BaseModel, EmailStr
from typing import Optional


# =========================
# AUTH
# =========================
class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    student_id: Optional[int] = None
    admin_id: Optional[int] = None
    name: str


# =========================
# PROCTOR EVENT
# =========================
class ProctorEventIn(BaseModel):
    studentId: str
    timestamp: int
    type: str
    severity: str
    confidence: Optional[float] = None
    direction:  Optional[str]   = None


# =========================
# CODE RUN
# =========================
class RunCodeRequest(BaseModel):
    language:   str
    code:       str
    student_id: Optional[int] = None