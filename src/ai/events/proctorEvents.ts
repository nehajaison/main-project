export type ProctorSeverity = "low" | "medium" | "high";

export type ProctorEventType =
  | "phone_detected"
  | "book_detected"
  | "multiple_people_detected"
  | "multiple_faces_detected"
  | "head_turned"
  | "looking_down"
  | "face_not_visible"
  | "tab_switch"
  | "fullscreen_exit";

export interface ProctorEvent {
  studentId:   string;
  timestamp:   number;
  type:        ProctorEventType;
  severity:    ProctorSeverity;
  confidence?: number;
  direction?:  "left" | "right";
  session_id?: string;
}