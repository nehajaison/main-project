import React from "react";
import { Shield, PlayCircle, LogOut, User } from "lucide-react";

interface Props {
  studentName: string;
  onStartExam: () => void;
  onLogout: () => void;
}

export default function StudentLanding({ studentName, onStartExam, onLogout }: Props) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex flex-col">

      {/* Top bar */}
      <header className="bg-white shadow-sm px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="bg-blue-600 p-1.5 rounded-lg">
            <Shield className="text-white" size={18} />
          </div>
          <span className="font-bold text-slate-800 text-lg">ProctorAI</span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-slate-600">
            <div className="bg-blue-100 p-1.5 rounded-full">
              <User size={16} className="text-blue-600" />
            </div>
            <span className="font-medium text-sm">{studentName}</span>
          </div>
          <button
            onClick={onLogout}
            className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-red-500 transition-colors"
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </header>

      {/* Center content */}
      <div className="flex-1 flex flex-col items-center justify-center gap-8 px-4">

        <div className="text-center">
          <h2 className="text-3xl font-bold text-slate-800 mb-2">
            Welcome, {studentName}!
          </h2>
          <p className="text-slate-500 text-lg">
            When you're ready, click the button below to begin your exam.
          </p>
        </div>

        {/* Info cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-2xl">
          {[
            { label: "Camera", desc: "Will be active during exam" },
            { label: "Fullscreen", desc: "Required throughout exam" },
            { label: "AI Monitoring", desc: "Active during exam session" },
          ].map(({ label, desc }) => (
            <div key={label} className="bg-white rounded-xl shadow-sm border border-slate-100 p-4 text-center">
              <p className="font-semibold text-slate-700">{label}</p>
              <p className="text-xs text-slate-400 mt-1">{desc}</p>
            </div>
          ))}
        </div>

        {/* Start button */}
        <button
          onClick={onStartExam}
          className="flex items-center gap-3 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-bold text-xl px-12 py-5 rounded-2xl shadow-lg shadow-blue-200 transition-all"
        >
          <PlayCircle size={28} />
          Start Interview
        </button>

        <p className="text-xs text-slate-400 text-center max-w-sm">
          Make sure you're in a quiet, well-lit room. Your webcam will be monitored for the duration of the exam.
        </p>
      </div>
    </div>
  );
}