import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { useTheme } from "./lib/theme";
import { AppShell } from "./layouts/AppShell";
import { ProtectedRoute } from "./features/auth/ProtectedRoute";
import { DashboardPage } from "./pages/DashboardPage";
import { SubjectPage } from "./pages/SubjectPage";
import { ITPage } from "./pages/ITPage";
import { BcsReportPage, ItReportPage } from "./pages/ReportsPage";
import { LoginPage } from "./pages/LoginPage";
import { StudyLogPage } from "./pages/StudyLogPage";
import { StudyTimeReportPage } from "./pages/StudyTimeReportPage";
import { NotesPage, NotesRedirect } from "./pages/NotesPage";
import { ExamsPage } from "./pages/ExamsPage";
import { StudyMaterialsPage } from "./pages/StudyMaterialsPage";
import { SharedShell } from "./layouts/SharedShell";
import { env } from "./config/env";

export default function App() {
  const theme = useTheme((s) => s.theme);
  return (
    <BrowserRouter>
      <Toaster theme={theme} position="top-center" richColors closeButton />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        {env.serverAuth && (
          <Route element={<ProtectedRoute allow={["owner", "shared"]} />}>
            <Route element={<SharedShell />}>
              <Route path="shared-drive" element={<NotesPage drive="SHARED_NOTES" />} />
            </Route>
          </Route>
        )}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="subject/:subjectId" element={<SubjectPage />} />
            <Route path="it" element={<ITPage />} />
            <Route path="log" element={<StudyLogPage />} />
            <Route path="drive" element={<NotesPage />} />
            <Route path="exams" element={<ExamsPage />} />
            <Route path="materials/*" element={<StudyMaterialsPage />} />
            {/* Old address — keeps bookmarks working. */}
            <Route path="notes" element={<NotesRedirect />} />
            <Route path="reports" element={<Navigate to="/reports/bcs" replace />} />
            <Route path="reports/bcs" element={<BcsReportPage />} />
            <Route path="reports/it" element={<ItReportPage />} />
            <Route path="reports/time" element={<StudyTimeReportPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
