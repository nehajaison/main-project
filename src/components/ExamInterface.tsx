import { useEffect, useState } from "react";
import { useExam } from "../context/ExamContext";
import ProctorSplitView from "../demo/ProctorSplitView";
import MonacoEditorScreen from "../demo/MonacoEditorScreen";
import { getAlertMessage } from "../ai/alerts/alertMessages";

interface Props {
  onLogout: () => void;
  studentId: string;
  token: string;
}

export default function ExamInterface({ onLogout, studentId, token }: Props) {
  const { examState } = useExam();

  const [alert, setAlert] = useState<string | null>(null);

  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };

  // =========================
  // FULLSCREEN + ACTIVE STUDENT
  // =========================
  useEffect(() => {
    document.documentElement.requestFullscreen().catch(() => {});

    // Mark student as active
    fetch("http://localhost:8000/student/active", {
      method: "POST",
      headers: authHeaders,
    }).catch(() => {});

    return () => {
      fetch("http://localhost:8000/student/exit", {
        method: "POST",
        headers: authHeaders,
      }).catch(() => {});
    };
  }, []);

  // =========================
  // ALERT LISTENER
  // =========================
  useEffect(() => {
    const handler = (e: any) => {
      const type = e.detail?.type;

      const msg = getAlertMessage(type);

      if (!msg) return;

      setAlert(msg);

      setTimeout(() => {
        setAlert(null);
      }, 3000);
    };

    window.addEventListener("proctor-event", handler);

    return () => {
      window.removeEventListener("proctor-event", handler);
    };
  }, []);

  return (
    <div className="min-h-screen w-full flex flex-col">

      {/* ALERT POPUP */}
      {alert && (
        <div
          className="fixed top-5 left-1/2 -translate-x-1/2 
          bg-red-600 text-white px-6 py-3 rounded-lg 
          shadow-lg z-50 font-semibold"
        >
          {alert}
        </div>
      )}

      {/* TOP BAR */}
      <header className="h-14 bg-white border-b flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold">
            EVA Examination Environment
          </span>

          <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
            Interview Mode
          </span>
        </div>

        <button
          onClick={onLogout}
          className="text-sm font-medium text-red-600"
        >
          Exit Exam
        </button>
      </header>

      {/* MAIN */}
      <main className="flex-1">
        {examState.mode === "interview" && (
          <ProctorSplitView studentId={studentId} token={token} />
        )}

        {examState.mode === "coding" && (
          <MonacoEditorScreen studentId={studentId} token={token} />
        )}
      </main>

    </div>
  );
}
