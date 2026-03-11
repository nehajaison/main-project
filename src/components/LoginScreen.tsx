import React, { useState } from 'react';
import { User, Lock, Monitor, UserPlus } from 'lucide-react';

interface LoginScreenProps {
  onLogin: (role: 'student' | 'admin', name: string, token: string, id: number) => void;
  onCreateAccount: (role: 'student' | 'admin') => void;
}

export default function LoginScreen({ onLogin, onCreateAccount }: LoginScreenProps) {
  const [selectedRole, setSelectedRole] = useState<'student' | 'admin'>('student');
  const [credentials, setCredentials]   = useState({ email: '', password: '' });
  const [error, setError]               = useState('');
  const [loading, setLoading]           = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!credentials.email || !credentials.password) return;

    setLoading(true);
    try {
      const endpoint =
        selectedRole === 'student'
          ? 'http://localhost:8000/auth/student/login'
          : 'http://localhost:8000/auth/admin/login';

      const res  = await fetch(endpoint, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ email: credentials.email, password: credentials.password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.detail || 'Invalid email or password.');
        return;
      }

      const id = selectedRole === 'student' ? data.student_id : data.admin_id;
      onLogin(selectedRole, data.name, data.access_token, id);
    } catch {
      setError('Cannot reach server. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-950 via-blue-900 to-teal-900 flex items-center justify-center px-10">

      <div className="grid grid-cols-1 lg:grid-cols-2 w-full max-w-5xl bg-white/95 backdrop-blur rounded-2xl shadow-2xl overflow-hidden">

        {/* LEFT PANEL – Branding (unchanged) */}
        <div className="hidden lg:flex flex-col bg-gradient-to-br from-blue-700 to-teal-600 text-white p-12">
          <div className="flex justify-center mb-300">
            <img src="/assets/image.png" alt="EVA Logo" className="w-20 h-20 drop-shadow-md" />
          </div>
          <div className="flex flex-1 flex-col justify-center items-center text-center -mt-6">
            <h1 className="text-4xl font-bold mb-3 tracking-wider drop-shadow-sm">EVA</h1>
            <p className="text-lg leading-relaxed opacity-90">
              Exam Vigilance Assistant
              <br />
              Secure • Smart • AI-Proctored
            </p>
          </div>
        </div>

        {/* RIGHT PANEL – Login */}
        <div className="p-10 lg:p-12">
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">Sign in</h2>
          <p className="text-gray-600 mb-8">Login as Student or Administrator</p>

          {/* Role Switch (unchanged) */}
          <div className="flex border border-gray-200 rounded-lg overflow-hidden mb-8">
            <button
              onClick={() => { setSelectedRole('student'); setError(''); }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 font-medium transition
                ${selectedRole === 'student' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
            >
              <User size={18} /> Student
            </button>
            <button
              onClick={() => { setSelectedRole('admin'); setError(''); }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 font-medium transition
                ${selectedRole === 'admin' ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-100'}`}
            >
              <Monitor size={18} /> Admin
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={credentials.email}
                onChange={(e) => setCredentials({ ...credentials, email: e.target.value })}
                placeholder={selectedRole === 'student' ? 'Student Email' : 'Admin Email'}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <input
                type="password"
                value={credentials.password}
                onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                placeholder="Password"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                required
              />
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-600 text-sm rounded-lg px-4 py-3">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition"
            >
              {loading
                ? <span className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
                : <><Lock size={18} /> Login</>
              }
            </button>

            {/* ── NEW: Create Account button ── */}
            <button
              type="button"
              onClick={() => onCreateAccount(selectedRole)}
              className="w-full border-2 border-blue-600 text-blue-600 hover:bg-blue-50 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition"
            >
              <UserPlus size={18} />
              Create {selectedRole === 'student' ? 'Student' : 'Admin'} Account
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}