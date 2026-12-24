import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout";
import { useAuth } from "./lib/auth";
import CollectPage from "./pages/CollectPage";
import JobsPage from "./pages/JobsPage";
import LoginPage from "./pages/LoginPage";
import OverviewPage from "./pages/OverviewPage";
import SocialPage from "./pages/SocialPage";

function Protected() {
  const { loggedIn } = useAuth();
  return loggedIn ? <Layout /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<Protected />}>
        <Route path="/" element={<OverviewPage />} />
        <Route path="/collect" element={<CollectPage />} />
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/social" element={<SocialPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
