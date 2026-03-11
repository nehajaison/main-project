import { useEffect, useState, useRef } from "react";
import {
  Shield, LogOut, Users, Activity, AlertTriangle,
  Clock, ChevronRight, Wifi, WifiOff, Circle
} from "lucide-react";

interface ProctorEvent {
  event_id:    number;
  studentId:   string;
  type:        string;
  severity:    string;
  confidence?: number;
  direction?:  string;
  timestamp:   number;
}

interface StudentInfo {
  id:   string;
  name: string;
}

interface Props {
  onLogout:  () => void;
  token:     string;
  adminName: string;
}

const SEVERITY_COLOR: Record<string, string> = {
  high:   "border-red-500    bg-red-50    text-red-700",
  medium: "border-orange-400 bg-orange-50 text-orange-700",
  low:    "border-green-400  bg-green-50  text-green-700",
};

const SEVERITY_DOT: Record<string, string> = {
  high:   "bg-red-500",
  medium: "bg-orange-400",
  low:    "bg-green-500",
};

const EVENT_LABELS: Record<string, string> = {
  phone_detected:            "📱 Phone Detected",
  book_detected:             "📖 Book Detected",
  multiple_people_detected:  "👥 Multiple People",
  multiple_faces_detected:   "👤 Multiple Faces",
  head_turned:               "↩️ Head Turned",
  looking_down:              "👇 Looking Down",
  face_not_visible:          "🚫 Face Not Visible",
  tab_switch:                "🔀 Tab Switch",
  fullscreen_exit:           "⛶ Fullscreen Exit",
};

export default function AdminDashboard({ onLogout, token, adminName }: Props) {
  const [allStudents,     setAllStudents]     = useState<StudentInfo[]>([]);
  const [activeStudents,  setActiveStudents]  = useState<string[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [events,          setEvents]          = useState<ProctorEvent[]>([]);
  const [isLive,          setIsLive]          = useState(true);
  const [lastRefresh,     setLastRefresh]     = useState<Date>(new Date());
  const eventsEndRef   = useRef<HTMLDivElement>(null);
  const prevEventCount = useRef(0);

  const headers = {
    "Content-Type":  "application/json",
    "Authorization": `Bearer ${token}`,
  };

  // Poll students list + active set
  useEffect(() => {
    const load = () => {
      fetch("http://localhost:8000/admin/students", { headers })
        .then((r) => r.json())
        .then((d) => { if (Array.isArray(d)) setAllStudents(d); })
        .catch(() => setIsLive(false));

      fetch("http://localhost:8000/admin/students/active", { headers })
        .then((r) => r.json())
        .then((d) => { if (Array.isArray(d)) { setActiveStudents(d); setIsLive(true); } })
        .catch(() => setIsLive(false));
    };
    load();
    const iv = setInterval(load, 3000);
    return () => clearInterval(iv);
  }, [token]);

  // Poll events for selected student
  useEffect(() => {
    if (!selectedStudent) return;
    setEvents([]);
    prevEventCount.current = 0;

    const load = () => {
      fetch(`http://localhost:8000/admin/students/${selectedStudent}/events`, { headers })
        .then((r) => r.json())
        .then((data: ProctorEvent[]) => {
          if (!Array.isArray(data)) return;
          setEvents(data);
          setLastRefresh(new Date());
          setIsLive(true);
          if (data.length > prevEventCount.current) {
            prevEventCount.current = data.length;
            setTimeout(() => eventsEndRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
          }
        })
        .catch(() => setIsLive(false));
    };
    load();
    const iv = setInterval(load, 2000);
    return () => clearInterval(iv);
  }, [selectedStudent, token]);

  const highCount        = events.filter((e) => e.severity === "high").length;
  const mediumCount      = events.filter((e) => e.severity === "medium").length;
  const inactiveStudents = allStudents.filter((s) => !activeStudents.includes(s.id));
  const selectedInfo     = allStudents.find((s) => s.id === selectedStudent);

  return (
    <div className="flex h-screen bg-slate-100 font-sans">

      {/* ── SIDEBAR ── */}
      <div className="w-64 bg-white border-r border-slate-200 flex flex-col shadow-sm">

        {/* Header */}
        <div className="p-4 border-b border-slate-100">
          <div className="flex items-center gap-2 mb-1">
            <div className="bg-blue-600 p-1.5 rounded-lg">
              <Shield size={16} className="text-white" />
            </div>
            <span className="font-bold text-slate-800">ProctorAI</span>
          </div>
          <p className="text-xs text-slate-500">Admin: {adminName}</p>
        </div>

        {/* Live indicator */}
        <div className="px-4 py-2 flex items-center gap-2 border-b border-slate-100">
          {isLive
            ? <><Wifi size={13} className="text-green-500" /><span className="text-xs text-green-600 font-medium">Live</span></>
            : <><WifiOff size={13} className="text-red-400" /><span className="text-xs text-red-500 font-medium">Disconnected</span></>
          }
          <span className="text-xs text-slate-400 ml-auto">{lastRefresh.toLocaleTimeString()}</span>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-4">

          {/* ACTIVE NOW */}
          <div>
            <div className="flex items-center gap-1.5 mb-2">
              <Circle size={8} className="text-green-500 fill-green-500" />
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                Active Now ({activeStudents.length})
              </span>
            </div>

            {activeStudents.length === 0 && (
              <p className="text-xs text-slate-400 italic px-2">No students in exam</p>
            )}

            {activeStudents.map((id) => {
              const info = allStudents.find((a) => a.id === id);
              return (
                <button
                  key={id}
                  onClick={() => setSelectedStudent(id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg mb-1 text-sm transition-colors text-left
                    ${selectedStudent === id ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{info?.name ?? `Student ${id}`}</p>
                      <p className={`text-xs ${selectedStudent === id ? "text-blue-200" : "text-slate-400"}`}>ID: {id}</p>
                    </div>
                  </div>
                  <ChevronRight size={14} className="flex-shrink-0" />
                </button>
              );
            })}
          </div>

          {/* PAST STUDENTS */}
          {inactiveStudents.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Circle size={8} className="text-slate-400 fill-slate-400" />
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  Past Students ({inactiveStudents.length})
                </span>
              </div>

              {inactiveStudents.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedStudent(s.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg mb-1 text-sm transition-colors text-left
                    ${selectedStudent === s.id ? "bg-slate-600 text-white" : "text-slate-400 hover:bg-slate-100"}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-2 h-2 rounded-full bg-slate-300 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{s.name}</p>
                      <p className={`text-xs ${selectedStudent === s.id ? "text-slate-300" : "text-slate-400"}`}>ID: {s.id}</p>
                    </div>
                  </div>
                  <ChevronRight size={14} className="flex-shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Logout */}
        <div className="p-3 border-t border-slate-100">
          <button
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 text-sm text-slate-500 hover:text-red-500 py-2 rounded-lg hover:bg-red-50 transition-colors"
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </div>

      {/* ── MAIN PANEL ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Top bar */}
        <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
              <Activity size={18} className="text-blue-600" />
              Live Proctoring Monitor
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {selectedStudent && selectedInfo
                ? `Viewing ${selectedInfo.name} (ID: ${selectedStudent}) — ${events.length} events  ${activeStudents.includes(selectedStudent) ? "🟢 In exam" : "⚫ Exam ended"}`
                : "Select a student from the sidebar"}
            </p>
          </div>

          {selectedStudent && (
            <div className="flex gap-3">
              <div className="text-center bg-red-50 border border-red-100 rounded-lg px-4 py-2">
                <p className="text-xl font-bold text-red-600">{highCount}</p>
                <p className="text-xs text-red-500">High</p>
              </div>
              <div className="text-center bg-orange-50 border border-orange-100 rounded-lg px-4 py-2">
                <p className="text-xl font-bold text-orange-500">{mediumCount}</p>
                <p className="text-xs text-orange-400">Medium</p>
              </div>
              <div className="text-center bg-blue-50 border border-blue-100 rounded-lg px-4 py-2">
                <p className="text-xl font-bold text-blue-600">{events.length}</p>
                <p className="text-xs text-blue-400">Total</p>
              </div>
            </div>
          )}
        </div>

        {/* Events timeline */}
        <div className="flex-1 overflow-y-auto p-6">

          {!selectedStudent && (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <Users size={48} className="mb-4 opacity-30" />
              <p className="text-lg font-medium">Select a student</p>
              <p className="text-sm">to view their proctoring events</p>
            </div>
          )}

          {selectedStudent && events.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <Activity size={48} className="mb-4 opacity-30" />
              <p className="text-lg font-medium">No events yet</p>
            </div>
          )}

          {selectedStudent && events.length > 0 && (
            <div className="space-y-2 max-w-3xl">
              {[...events].reverse().map((e, i) => (
                <div
                  key={e.event_id ?? i}
                  className={`flex items-start gap-3 p-4 rounded-xl border-l-4 shadow-sm ${SEVERITY_COLOR[e.severity] ?? "border-slate-300 bg-white text-slate-700"}`}
                >
                  <div className={`w-2.5 h-2.5 rounded-full mt-1 flex-shrink-0 ${SEVERITY_DOT[e.severity] ?? "bg-slate-400"}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-semibold text-sm">{EVENT_LABELS[e.type] ?? e.type}</span>
                      <div className="flex items-center gap-1 text-xs opacity-70">
                        <Clock size={11} />
                        {new Date(e.timestamp).toLocaleTimeString()}
                      </div>
                    </div>
                    <div className="flex gap-4 mt-1 text-xs opacity-80 flex-wrap">
                      <span>Severity: <strong>{e.severity}</strong></span>
                      {e.confidence !== undefined && (
                        <span>Confidence: <strong>{(e.confidence * 100).toFixed(0)}%</strong></span>
                      )}
                      {e.direction && <span>Direction: <strong>{e.direction}</strong></span>}
                    </div>
                  </div>
                  {e.severity === "high" && (
                    <AlertTriangle size={16} className="flex-shrink-0 mt-0.5 opacity-70" />
                  )}
                </div>
              ))}
              <div ref={eventsEndRef} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}