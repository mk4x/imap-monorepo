import { Link, useParams } from "react-router-dom";
import { useEffect, useState } from "react";

import { issueService } from "../api/services/issueService";
import type { IssueStatusOut, IssueCategory } from "../api/types/issue";

const CATEGORY: Record<IssueCategory, string> = {
  missing_equipment: "Missing equipment",
  broken_equipment: "Broken equipment",
  it_av: "IT / AV",
  cleaning: "Cleaning",
  other: "Other",
};

const STATUS: Record<IssueStatusOut["status"], string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  rejected: "Rejected",
};

export default function TrackerPage() {
  const { token } = useParams<{ token?: string }>();

  const [issue, setIssue] = useState<IssueStatusOut | null>(null);
  const [loading, setLoading] = useState(!!token);
  const [error, setError] = useState<string | null>(
    token ? null : "No tracking token. The link may be invalid.",
  );

  useEffect(() => {
    if (!token) return;

    const fetchIssue = async () => {
      await Promise.resolve();
      try {
        setLoading(true);
        const data = await issueService.trackIssue(token);
        setIssue(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load this ticket. The link may be invalid.",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchIssue();
  }, [token]);

  return (
    <div className="min-h-screen bg-white flex items-center justify-center p-2 sm:p-6">
      <div className="w-full max-w-2xl border border-gray-500">
        <header className="border-b border-gray-500 py-3 text-center">
          <div className="text-2xl text-gray-600">LOGO</div>
        </header>

        <div className="px-5 py-4 sm:px-10 sm:py-6">
          <h1 className="text-center text-lg font-bold mb-5">Issue Tracker</h1>

          {loading && (
            <p className="text-center text-sm text-gray-600">Loading...</p>
          )}

          {!loading && error && (
            <>
              <p className="text-center text-sm text-red-600 mb-4">{error}</p>
              <p className="text-center text-sm">
                <Link
                  to="/report"
                  className="text-blue-600 underline hover:text-blue-800"
                >
                  Report a new issue instead?
                </Link>
              </p>
            </>
          )}

          {!loading && issue && (
            <>
              <div className="border border-gray-500 rounded-md px-5 py-5">
                <h2 className="text-center text-base font-bold mb-1">
                  {CATEGORY[issue.category]}
                </h2>
                <p className="text-center text-sm text-gray-700 mb-4">
                  Room: {issue.room.code}
                </p>

                <p className="text-center text-sm text-gray-700 mb-1">
                  This Ticket is currently:
                </p>
                <p className="text-center text-sm font-semibold mb-2">
                  {STATUS[issue.status]}
                </p>

                <p className="text-center text-xs text-gray-500">
                  Last updated: {new Date(issue.updated_at).toLocaleString()}
                </p>
              </div>

              <p className="text-center text-sm text-gray-700 mt-4">
                Ticket number: {token}
              </p>
            </>
          )}

          <p className="text-center text-xs text-gray-500 mt-10">
            Issues? Contact{" "}
            <a className="underline hover:text-gray-700">
              example@imapmaintenance.com
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
