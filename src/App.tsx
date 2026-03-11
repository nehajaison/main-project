import React, { useState } from 'react';
import ExamInterface    from './components/ExamInterface';
import AdminDashboard   from './components/AdminDashboard';
import LoginScreen      from './components/LoginScreen';
import SignupScreen     from './components/SignupScreen';
import StudentLanding   from './components/StudentLanding';
import { ExamProvider } from './context/ExamContext';

type View = 'login' | 'signup-student' | 'signup-admin' | 'student-landing' | 'exam' | 'admin';

interface AuthState {
  token: string;
  name:  string;
  id:    number;
  role:  'student' | 'admin';
}

function App() {
  const [view, setView] = useState<View>('login');
  const [auth, setAuth] = useState<AuthState | null>(null);

  const handleLogin = (role: 'student' | 'admin', name: string, token: string, id: number) => {
    setAuth({ token, name, id, role });
    setView(role === 'student' ? 'student-landing' : 'admin');
  };

  const handleSignupSuccess = (role: 'student' | 'admin', name: string, token: string, id: number) => {
    setAuth({ token, name, id, role });
    setView(role === 'student' ? 'student-landing' : 'admin');
  };

  const handleLogout = () => {
    setAuth(null);
    setView('login');
  };

  return (
    <ExamProvider>
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">

        {view === 'login' && (
          <LoginScreen
            onLogin={handleLogin}
            onCreateAccount={(role) => setView(role === 'student' ? 'signup-student' : 'signup-admin')}
          />
        )}

        {view === 'signup-student' && (
          <SignupScreen
            role="student"
            onSuccess={(name, token, id) => handleSignupSuccess('student', name, token, id)}
            onBack={() => setView('login')}
          />
        )}

        {view === 'signup-admin' && (
          <SignupScreen
            role="admin"
            onSuccess={(name, token, id) => handleSignupSuccess('admin', name, token, id)}
            onBack={() => setView('login')}
          />
        )}

        {view === 'student-landing' && auth && (
          <StudentLanding
            studentName={auth.name}
            onStartExam={() => setView('exam')}
            onLogout={handleLogout}
          />
        )}

        {view === 'exam' && auth && (
          <ExamInterface
            onLogout={handleLogout}
            studentId={String(auth.id)}
            token={auth.token}
          />
        )}

        {view === 'admin' && auth && (
          <AdminDashboard
            onLogout={handleLogout}
            token={auth.token}
            adminName={auth.name}
          />
        )}

      </div>
    </ExamProvider>
  );
}

export default App;