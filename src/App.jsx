import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import SiteHeader from "./components/SiteHeader.jsx";
import Landing from "./pages/Landing.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import NotFound from "./pages/NotFound.jsx";

// The dashboard is loaded on demand. It is the only route that draws a chart,
// and Recharts is most of the bundle — so the landing and auth pages, which a
// first-time visitor sees before anything else, no longer download it.
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
const DemoDashboard = lazy(() => import("./pages/DemoDashboard.jsx"));

// vercel.json rewrites every path to index.html so client routes survive a hard
// refresh; it can't hold comments itself (strict JSON). See docs/NOTES.md#n001.

// Router shell. AuthProvider sits inside BrowserRouter so auth code can use
// navigation hooks, and wraps all routes so there is one provider for the app's
// lifetime. See docs/NOTES.md#n002.
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        {/* The app shell owns the viewport height (see .app in index.css). */}
        <div className="app">
          {/* Outside <Routes> so one header persists across navigations. */}
          <SiteHeader />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            {/* The auth gate lives in the route table, so Dashboard never
                renders for a signed-out visitor. */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  {/* null fallback, for the same reason ProtectedRoute renders
                      null while auth restores: the chunk is small and cached
                      after the first visit, so a spinner would only flash. */}
                  <Suspense fallback={null}>
                    <Dashboard />
                  </Suspense>
                </ProtectedRoute>
              }
            />
            {/* Public on purpose: sample data, no account, no Supabase calls. */}
            <Route
              path="/demo"
              element={
                <Suspense fallback={null}>
                  <DemoDashboard />
                </Suspense>
              }
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
