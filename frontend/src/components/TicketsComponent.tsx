import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import type { IssueOut } from "../api/types/issue";
import type { Me } from "../api/types/auth";
import { issueService } from "../api/services/issueService";
import { authService } from "../api/services/authService";
import { SearchableListComponent } from "./SearchableListComponent";

type TicketsComponentProps = {
  personalOnly?: boolean;
};

export default function TicketsComponent({
  personalOnly = false,
}: TicketsComponentProps) {
  const navigate = useNavigate();
  const location = useLocation();

  const [me, setMe] = useState<Me | null>(null);
  const [issues, setIssues] = useState<IssueOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [shouldShowClosed, setShouldShowClosed] = useState(true);

  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        setLoading(true);
        const response = await issueService.listIssues({});
        if (!ignore) {
          setIssues(response.items);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : "Failed to load tickets.",
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  useEffect(() => {
    if (!personalOnly) return;

    let ignore = false;

    (async () => {
      try {
        const meData = await authService.getMe();
        if (!ignore) setMe(meData);
      } catch {
        if (!ignore) setMe(null);
      }
    })();

    return () => {
      ignore = true;
    };
  }, [personalOnly]);

  const displayIssues = issues
    .filter((issue) =>
      shouldShowClosed
        ? true
        : issue.status !== "resolved" && issue.status !== "rejected",
    )
    .filter((issue) =>
      personalOnly ? me !== null && issue.assignee?.id === me.id : true,
    );

  return (
    <div className="h-full p-4">
      <SearchableListComponent
        title="TICKETS"
        items={displayIssues}
        query={search}
        onQueryChange={setSearch}
        loading={loading || (personalOnly && me === null)}
        error={error}
        emptyText="No tickets found."
        noMatchText="No tickets matched your search."
        matches={(issue, q) => {
          const searchable = `issue ${issue.id}`;
          return (
            issue.id.toString().includes(q) ||
            issue.subject.toLowerCase().includes(q) ||
            issue.description.toLowerCase().includes(q) ||
            issue.room.code.toLowerCase().includes(q) ||
            issue.status.toLowerCase().includes(q) ||
            searchable.includes(q)
          );
        }}
        headerRight={
          <label className="flex items-center gap-1.5 whitespace-nowrap text-xs text-gray-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={shouldShowClosed}
              onChange={(e) => setShouldShowClosed(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-gray-400 text-[#F05B43] focus:ring-[#F05B43] cursor-pointer"
            />
            Show closed
          </label>
        }
        renderItem={(issue) => {
          const dateStr = new Date(issue.created_at).toLocaleString([], {
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
          });

          const assigneeInitial =
            issue.assignee?.username.charAt(0).toUpperCase() || "?";

          return (
            <li
              key={issue.id}
              className="border border-black bg-white p-3 mb-2 hover:bg-gray-50 cursor-pointer transition-colors"
              onClick={() =>
                navigate(`/issue/${issue.id}`, {
                  state:
                    location.pathname === "/"
                      ? { background: location }
                      : undefined,
                })
              }
            >
              <div className="flex justify-between items-baseline border-b border-gray-400 pb-1 mb-2">
                <span className="font-semibold text-gray-900 tracking-wide uppercase truncate mr-2">
                  Issue {issue.id}: {issue.subject}
                </span>
                <div className="flex gap-3 text-xs text-gray-600 whitespace-nowrap">
                  <span>{dateStr}</span>
                  <span className="font-medium text-gray-800">
                    {issue.room.code}
                  </span>
                </div>
              </div>

              <div className="flex justify-between items-center gap-3">
                <p className="text-sm text-gray-700 truncate flex-1">
                  {issue.description}
                </p>

                <div className="flex items-center gap-2 whitespace-nowrap">
                  <span className="text-sm text-gray-500 capitalize">
                    {issue.status.replace("_", " ")}
                  </span>
                  <div className="flex items-center justify-center w-7 h-7 border border-gray-500 text-sm font-semibold text-gray-700 bg-white">
                    {assigneeInitial}
                  </div>
                </div>
              </div>
            </li>
          );
        }}
      />
    </div>
  );
}
