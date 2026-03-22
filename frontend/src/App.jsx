import React, { useState, useEffect, useCallback } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { io } from "socket.io-client";
import { AuthProvider, useAuth } from "./hooks/useAuth";
import Navbar from "./components/Navbar";
import { Toast } from "./components/UI";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Logs from "./pages/Logs";
import Analyze from "./pages/Analyze";

// ─── Toast Hook ───────────────────────────────────────────────────────────────
function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, addToast, removeToast };
}

// ─── Protected Route ──────────────────────────────────────────────────────────
function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <svg className="animate-spin w-10 h-10 text-indigo-500" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-gray-500 text-sm">Loading...</p>
        </div>
      </div>
    );
  }
  return user ? children : <Navigate to="/login" replace />;
}

// ─── App Shell (authenticated layout) ────────────────────────────────────────
function AppShell() {
  const { user } = useAuth();
  const { toasts, addToast, removeToast } = useToast();
  const [socket, setSocket] = useState(null);
  const [liveCount, setLiveCount] = useState(0);

  // Connect socket when user is authenticated
  useEffect(() => {
    if (!user) return;
    const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || "http://localhost:5000";
    const s = io(SOCKET_URL, { transports: ["websocket", "polling"] });

    s.on("connect", () => {
      setSocket(s);
      addToast("🔌 Connected to live feed", "success");
    });

    s.on("new_log", () => {
      setLiveCount((n) => n + 1);
      // Reset count after 5s
      setTimeout(() => setLiveCount((n) => Math.max(0, n - 1)), 5000);
    });

    s.on("disconnect", () => {
      setSocket(null);
      addToast("🔌 Disconnected from live feed", "warning");
    });

    return () => s.disconnect();
  }, [user, addToast]);

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Background grid decoration */}
      <div className="fixed inset-0 bg-[linear-gradient(rgba(99,102,241,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(99,102,241,0.02)_1px,transparent_1px)] bg-[size:48px_48px] pointer-events-none" />

      <Navbar liveCount={liveCount} />

      <main className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Routes>
          <Route path="/dashboard" element={<Dashboard addToast={addToast} socket={socket} />} />
          <Route path="/logs" element={<Logs addToast={addToast} />} />
          <Route path="/analyze" element={<Analyze addToast={addToast} />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>

      <Toast toasts={toasts} removeToast={removeToast} />
    </div>
  );
}

// ─── Root App ─────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/*" element={
            <Protected><AppShell /></Protected>
          } />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
