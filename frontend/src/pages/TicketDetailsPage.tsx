import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import type { IssueOut, IssueDetailOut } from "../api/types/issue";
import type { StaffRole, Me } from "../api/types/auth";
import { issueService } from "../api/services/issueService";
import { authService } from "../api/services/authService";
import { IssueLogComponent } from "../components/IssueLogComponent";
import RoomSelector from "../components/RoomSelectorComponent";
import type { RoomSearchOut } from "../api/types/room";

export default function TicketDetailsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams<{ id: string }>();

  const [issue, setIssue] = useState<IssueDetailOut | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [me, setMe] = useState<Me | null>(null);
  const [workers, setWorkers] = useState<Me[]>([]);
  const [isReassigning, setIsReassigning] = useState(false);
  const [isChangingStatus, setIsChangingStatus] = useState(false);

  const [photoUrls, setPhotoUrls] = useState<Record<number, string>>({});

  const [pendingStatus, setPendingStatus] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState("");
  const [statusError, setStatusError] = useState<string | null>(null);

  const [noteText, setNoteText] = useState("");
  const [isAddingNote, setIsAddingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  const [routeFrom, setRouteFrom] = useState<RoomSearchOut | null>(null);

  const state = location.state as { background?: Location } | null;
  const isForeground = state?.background?.pathname === "/";

  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const close = () => {
    navigate(-1);
  };

  useEffect(() => {
    let ignore = false;
    (async () => {
      try {
        setIsLoading(true);
        const [issueRes, meRes] = await Promise.all([
          issueService.getIssue(Number(id)),
          authService.getMe(),
        ]);
        if (!ignore) {
          setIssue(issueRes);
          setMe(meRes);
        }
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Failed to load issue");
        }
      } finally {
        if (!ignore) setIsLoading(false);
      }
    })();
    return () => {
      ignore = true;
    };
  }, [id]);

  useEffect(() => {
    if (!me) return;
    const role = me.role;
    if (role === "admin" || role === "superadmin") {
      authService
        .listUsers()
        .then(setWorkers)
        .catch(() => {});
    }
  }, [me]);

  useEffect(() => {
    if (!issue || issue.photos.length === 0) return;
    let cancelled = false;

    (async () => {
      const entries = await Promise.all(
        issue.photos.map(async (photo) => {
          try {
            const blob = await issueService.getPhoto(issue.id, photo.id);
            return [photo.id, URL.createObjectURL(blob)] as const;
          } catch {
            return null;
          }
        }),
      );

      if (cancelled) return;

      const next: Record<number, string> = {};
      for (const entry of entries) {
        if (entry) next[entry[0]] = entry[1];
      }
      setPhotoUrls(next);
    })();

    return () => {
      cancelled = true;
    };
  }, [issue]);

  useEffect(() => {
    return () => {
      Object.values(photoUrls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [photoUrls]);

  const role: StaffRole | undefined = me?.role;
  const isAdmin = role === "admin" || role === "superadmin";
  const isAssignee = me?.id === issue?.assignee?.id;
  const canChangeStatus = isAdmin || isAssignee;
  const notes = issue?.events?.filter((e) => e.kind === "note") ?? [];

  const handleReassign = async (assigneeId: string) => {
    if (!issue) return;

    setIsReassigning(true);
    try {
      const updated =
        assigneeId === ""
          ? await issueService.updateIssue(issue.id, { assignee_id: null })
          : await issueService.updateIssue(issue.id, {
              assignee_id: Number(assigneeId),
            });

      setIssue((prev) => (prev ? { ...prev, ...updated } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reassign");
    } finally {
      setIsReassigning(false);
    }
  };

  const handleClaim = async () => {
    if (!issue) return;

    setIsReassigning(true);
    try {
      const updated = await issueService.claimIssue(issue.id);
      setIssue((prev) => (prev ? { ...prev, ...updated } : prev));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to claim issue");
    } finally {
      setIsReassigning(false);
    }
  };

  const applyStatusChange = async (status: string, note?: string) => {
    if (!issue) return;
    setIsChangingStatus(true);
    setError(null);
    setStatusError(null);
    try {
      const updated = await issueService.updateIssue(issue.id, {
        status: status as IssueOut["status"],
        note,
      });
      setIssue((prev) => (prev ? { ...prev, ...updated } : prev));
      setPendingStatus(null);
      setStatusNote("");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to change status";
      setStatusError(message);
      setError(message);
    } finally {
      setIsChangingStatus(false);
    }
  };

  const handleStatusChange = async (status: string) => {
    if (!issue || !status) return;
    if (status === "resolved" || status === "rejected") {
      setPendingStatus(status);
      setStatusNote("");
      setStatusError(null);
      return;
    }
    await applyStatusChange(status);
  };

  const confirmPendingStatus = async () => {
    if (!pendingStatus) return;
    if (!statusNote.trim()) {
      setStatusError("A note is required for this status change.");
      return;
    }
    await applyStatusChange(pendingStatus, statusNote.trim());
  };

  const cancelPendingStatus = () => {
    setPendingStatus(null);
    setStatusNote("");
    setStatusError(null);
  };

  const handleAddNote = async () => {
    if (!issue || !noteText.trim()) return;
    setIsAddingNote(true);
    setNoteError(null);
    try {
      await issueService.addNote(issue.id, { note: noteText.trim() });
      const updated = await issueService.getIssue(issue.id);
      setIssue(updated);
      setNoteText("");
    } catch (err) {
      setNoteError(err instanceof Error ? err.message : "Failed to add note");
    } finally {
      setIsAddingNote(false);
    }
  };

  const sidebarControls = (
    <>
      <div className="p-4 border-b border-gray-300 text-center">
        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
          Route from
        </p>
        <RoomSelector value={routeFrom} onChange={setRouteFrom} />
        <button
          type="button"
          onClick={() => {
            if (!routeFrom || !issue) return;
            const params = new URLSearchParams({
              routeFrom: routeFrom.code,
              routeTo: issue.room.code,
            });
            navigate(`/?${params.toString()}`);
          }}
          disabled={!routeFrom || !issue}
          className="mt-2 bg-gray-700 hover:bg-gray-800 text-white text-xs py-1 px-4 rounded w-full disabled:opacity-50"
        >
          Show route
        </button>
      </div>
      <div className="p-4 border-b border-gray-300 text-center">
        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
          Assigned
        </p>
        <p className="font-medium text-gray-800 mb-2">
          {issue?.assignee?.username || "Unassigned"}
        </p>
        {isAdmin && (
          <select
            value={issue?.assignee?.id || ""}
            onChange={(e) => handleReassign(e.target.value)}
            disabled={isReassigning}
            className="w-full rounded border border-gray-400 bg-white px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-400 disabled:opacity-50"
          >
            <option value="">Unassigned</option>
            {workers.map((w) => (
              <option key={w.id} value={w.id}>
                {w.username}
              </option>
            ))}
          </select>
        )}
        {!issue?.assignee && me && (
          <button
            type="button"
            onClick={handleClaim}
            disabled={isReassigning}
            className="mt-2 bg-gray-700 hover:bg-gray-800 text-white text-xs py-1 px-4 rounded w-full disabled:opacity-50"
          >
            {isReassigning ? "Assigning..." : "Assign to me"}
          </button>
        )}
      </div>

      <div className="p-4 border-b border-gray-300 text-center">
        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">
          Status
        </p>
        <p className="text-sm text-gray-800 mb-2">{issue?.status || ""}</p>
        {canChangeStatus ? (
          <select
            value={issue?.status || ""}
            onChange={(e) => handleStatusChange(e.target.value)}
            disabled={isChangingStatus}
            className="w-full rounded border border-gray-400 bg-white px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-400 disabled:opacity-50"
          >
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="rejected">Rejected</option>
          </select>
        ) : (
          <button className="bg-gray-700 hover:bg-gray-800 text-white text-xs py-1 px-4 rounded w-full opacity-50 cursor-not-allowed">
            Change
          </button>
        )}
      </div>

      <div className="p-4 flex-1 md:overflow-y-auto">
        <p className="text-xs font-semibold text-gray-500 uppercase text-center mb-2">
          Internal Notes
        </p>

        {notes.length === 0 ? (
          <p className="text-xs text-gray-500 text-center mb-3">
            No notes yet.
          </p>
        ) : (
          <ul className="list-disc list-outside pl-5 space-y-2 mb-3">
            {notes.map((n) => (
              <li key={n.id} className="text-xs text-gray-800 leading-relaxed">
                <div className="whitespace-pre-wrap break-words">{n.note}</div>
                <div className="text-[10px] text-gray-500">
                  {n.actor?.username ?? "Unknown"} ·{" "}
                  {new Date(n.created_at).toLocaleString()}
                </div>
              </li>
            ))}
          </ul>
        )}

        <textarea
          className="w-full rounded border border-gray-400 px-2 py-1 text-xs text-gray-800 focus:outline-none focus:ring-1 focus:ring-gray-400"
          rows={3}
          value={noteText}
          onChange={(e) => {
            setNoteText(e.target.value);
            setNoteError(null);
          }}
          placeholder="Add a note..."
        />
        {noteError && <p className="text-xs text-red-600 mt-1">{noteError}</p>}
        <button
          type="button"
          onClick={handleAddNote}
          disabled={isAddingNote || !noteText.trim()}
          className="mt-2 bg-gray-700 hover:bg-gray-800 text-white text-xs py-1 px-4 rounded w-full disabled:opacity-50"
        >
          {isAddingNote ? "Saving..." : "Add note"}
        </button>
      </div>
    </>
  );

  const layout = (
    <div className="flex flex-col bg-white h-full">
      <div className="flex items-center justify-between border-b border-gray-400 p-4 shrink-0">
        <h2 className="text-lg font-semibold uppercase tracking-wide truncate pr-4 min-w-0 flex-1">
          {issue ? `ISSUE SUBJECT: ${issue.subject}` : `ISSUE #${id}`}
        </h2>
        {isForeground && (
          <button
            onClick={close}
            className="border border-black px-3 py-1 text-sm hover:bg-gray-100 shrink-0 whitespace-nowrap ml-4"
          >
            Close
          </button>
        )}
      </div>

      <div className="flex flex-col md:flex-row flex-1">
        <div className="flex-1 flex flex-col min-w-0 border-r border-gray-400">
          {isMobile && (
            <div className="border-b border-gray-400 bg-gray-50 shrink-0">
              {sidebarControls}
            </div>
          )}

          <div className="flex justify-between items-center p-3 border-b border-gray-300 bg-gray-50">
            <span className="text-sm font-medium text-gray-700">
              Room {issue?.room?.code || "N/A"}
            </span>
            <span className="text-xs text-gray-500">
              {issue ? new Date(issue.created_at).toLocaleString() : ""}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {isLoading && <p className="text-sm text-gray-500">Loading...</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}

            {issue && (
              <>
                <div className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                  {issue.description}
                </div>

                {issue.photos.length > 0 ? (
                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-gray-600">
                      Attached Images:
                    </p>
                    <div className="flex gap-4 overflow-x-auto pb-2">
                      {issue.photos.map((photo) => (
                        <img
                          key={photo.id}
                          src={photoUrls[photo.id]}
                          alt="Attached"
                          className="h-24 w-32 object-cover border border-gray-300 shrink-0"
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">No attached images</p>
                )}
              </>
            )}
          </div>

          <div className="border-t border-gray-400 h-48 flex flex-col shrink-0">
            {issue ? (
              <IssueLogComponent issueId={issue.id} />
            ) : (
              <div className="flex-1 flex items-center justify-center text-sm text-gray-500 bg-gray-50">
                Loading log...
              </div>
            )}
          </div>
        </div>

        {!isMobile && (
          <div className="w-full md:w-64 bg-gray-50 flex flex-col shrink-0">
            {sidebarControls}
          </div>
        )}
      </div>

      {pendingStatus && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white border border-black shadow-xl w-full max-w-md"
          >
            <div className="border-b border-gray-400 p-4">
              <h3 className="text-sm font-semibold uppercase tracking-wide">
                {pendingStatus === "resolved" ? "Resolve" : "Reject"} issue
              </h3>
            </div>
            <div className="p-4 space-y-3">
              <textarea
                className="w-full rounded border border-gray-400 px-2 py-1 text-sm text-gray-800 focus:outline-none focus:ring-1 focus:ring-gray-400"
                rows={4}
                value={statusNote}
                onChange={(e) => {
                  setStatusNote(e.target.value);
                  setStatusError(null);
                }}
                placeholder="Enter a note..."
              />
              {statusError && (
                <p className="text-xs text-red-600">{statusError}</p>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-gray-400 p-3">
              <button
                onClick={cancelPendingStatus}
                disabled={isChangingStatus}
                className="rounded border border-gray-400 px-3 py-1 text-xs text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={confirmPendingStatus}
                disabled={isChangingStatus || !statusNote.trim()}
                className="rounded bg-gray-700 px-3 py-1 text-xs text-white hover:bg-gray-800 disabled:opacity-50"
              >
                {isChangingStatus ? "Saving..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (!isForeground) {
    return (
      <div className="absolute inset-0 bg-white flex flex-col z-10">
        {layout}
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="absolute inset-0 bg-white flex flex-col z-10">
        {layout}
      </div>
    );
  }

  return (
    <div
      onClick={close}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white border border-black shadow-xl w-full max-w-5xl h-[85vh] flex flex-col overflow-hidden"
      >
        {layout}
      </div>
    </div>
  );
}
