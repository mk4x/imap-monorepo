import { Navigate, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import type { StaffRole } from "../api/types/auth";
import { authService } from "../api/services/authService";

type Props = {
  children: React.ReactNode;
  allowedRoles?: StaffRole[];
};

export default function ProtectedRouteComponent({
  children,
  allowedRoles,
}: Props) {
  const location = useLocation();
  const [status, setStatus] = useState<
    "loading" | "ok" | "unauth" | "forbidden"
  >("loading");

  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        const me = await authService.getMe();
        if (ignore) return;

        if (allowedRoles && !allowedRoles.includes(me.role)) {
          setStatus("forbidden");
        } else {
          setStatus("ok");
        }
      } catch {
        if (!ignore) setStatus("unauth");
      }
    })();

    return () => {
      ignore = true;
    };
  }, [allowedRoles]);

  if (status === "loading") {
    return <div className="p-6 text-sm text-gray-500">Checking login…</div>;
  }

  if (status === "unauth") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (status === "forbidden") {
    return (
      <div className="p-6 text-sm text-red-600">Incorrect permission.</div>
    );
  }

  return <>{children}</>;
}
