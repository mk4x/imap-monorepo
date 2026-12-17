import TestPageComponent from "./components/Testing/TestPageComponent";
import ProtectedRouteComponent from "./components/ProtectedRouteComponent";
import LayoutComponent from "./components/LayoutComponent";

import ReportPage from "./pages/ReportPage";
import LoginPage from "./pages/LoginPage";
import TrackerPage from "./pages/TrackerPage";
import AdminPage from "./pages/AdminPage";
import SupportPage from "./pages/SupportPage";
import MyTicketsPage from "./pages/MyTicketsPage";
import MapPage from "./pages/MapPage";
import TicketDetailsPage from "./pages/TicketDetailsPage";

import "./App.css";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";

function PageRoutes() {
  const location = useLocation();
  const state = location.state as { background?: Location } | null;
  const background =
    state?.background?.pathname === "/" ? state.background : undefined;

  return (
    <>
      <Routes location={background || location}>
        {/* No navbar */}
        {/* Public */}
        <Route path="/report/:token?" element={<ReportPage />} />
        <Route path="/track/:token" element={<TrackerPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Navbar */}
        <Route element={<LayoutComponent />}>
          {/* Public */}
          <Route path="/" element={<MapPage />} />
          <Route path="/support" element={<SupportPage />} />

          {/* Staff */}
          <Route
            path="/admin"
            element={
              <ProtectedRouteComponent allowedRoles={["admin", "superadmin"]}>
                <AdminPage />
              </ProtectedRouteComponent>
            }
          />
          <Route
            path="/test/*"
            element={
              <ProtectedRouteComponent>
                <TestPageComponent />
              </ProtectedRouteComponent>
            }
          />
          <Route
            path="/mytickets"
            element={
              <ProtectedRouteComponent>
                <MyTicketsPage />
              </ProtectedRouteComponent>
            }
          />

          <Route
            path="/issue/:id"
            element={
              <ProtectedRouteComponent>
                <TicketDetailsPage />
              </ProtectedRouteComponent>
            }
          />
        </Route>
      </Routes>

      {background && (
        <Routes>
          <Route
            path="/issue/:id"
            element={
              <ProtectedRouteComponent>
                <TicketDetailsPage />
              </ProtectedRouteComponent>
            }
          />
        </Routes>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <PageRoutes />
    </BrowserRouter>
  );
}
