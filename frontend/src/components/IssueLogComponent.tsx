import { useEffect, useState } from "react";
import type { PagedLogEventOut } from "../api/types/issue";
import { issueService } from "../api/services/issueService";

interface IssueLogComponentProps {
  issueId: number;
}

export function IssueLogComponent({ issueId }: IssueLogComponentProps) {
  const [logList, setLogList] = useState<PagedLogEventOut>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLog = async () => {
    setError(null);
    try {
      const log = await issueService.getEvents({});
      setLogList(log);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load log.");
    }
  };

  useEffect(() => {
    let ignore = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const log = await issueService.getEvents({});
        if (!ignore) setLogList(log);
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Failed to load log.");
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, [issueId]);

  const refresh = async () => {
    setRefreshing(true);
    await fetchLog();
    setRefreshing(false);
  };

  const events = (logList?.items ?? []).filter((e) => e.issue_id === issueId);

  const formatEvent = (e: PagedLogEventOut["items"][number]) => {
    const parts: string[] = [];

    if (e.actor?.username) {
      parts.push(e.actor.username);
    }

    parts.push(e.kind);

    if (e.old_value && e.new_value) {
      parts.push(`${e.old_value} -> ${e.new_value}`);
    } else if (e.new_value) {
      parts.push(e.new_value);
    } else if (e.old_value) {
      parts.push(e.old_value);
    }

    const base = parts.join(": ");
    return e.note ? `${base} - ${e.note}` : base;
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-3 py-1 bg-gray-100 border-b border-gray-200 shrink-0">
        <span className="text-xs font-semibold text-gray-700">Log</span>
        <button
          onClick={refresh}
          disabled={refreshing}
          className="text-xs text-gray-600 hover:text-gray-800 disabled:opacity-50"
        >
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 bg-gray-50 text-sm text-gray-600">
        {loading && <p className="text-xs text-gray-500">Loading log...</p>}
        {error && <p className="text-xs text-red-600">{error}</p>}

        {!loading &&
          !error &&
          logList &&
          (events.length === 0 ? (
            <p className="text-xs text-gray-500">No events.</p>
          ) : (
            <ul className="list-disc list-inside space-y-1">
              {events.map((e) => (
                <li key={e.id} className="text-xs leading-relaxed">
                  <span className="text-gray-500">
                    {new Date(e.created_at).toLocaleString()}
                  </span>{" "}
                  — {formatEvent(e)}
                </li>
              ))}
            </ul>
          ))}
      </div>
    </div>
  );
}
