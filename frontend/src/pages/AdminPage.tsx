import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import type { StaffRole, Me } from "../api/types/auth";
import type { PagedStaffRoomOut } from "../api/types/room";
import type { PagedLogEventOut } from "../api/types/issue";
import { authService } from "../api/services/authService";
import { roomService } from "../api/services/roomService";
import { issueService } from "../api/services/issueService";

import { SearchableListComponent } from "../components/SearchableListComponent";

// Mobile nav tabs
type Tab = "log" | "workers" | "rooms" | "superadmin";

export default function AdminPage() {
  const navigate = useNavigate();

  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [workerList, setWorkerList] = useState<Me[] | null>(null);
  const [roomList, setRoomList] = useState<PagedStaffRoomOut>();
  const [logList, setLogList] = useState<PagedLogEventOut>();

  const [logRefreshing, setLogRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("log");

  // List searches
  const [logSearch, setLogSearch] = useState("");
  const [workerSearch, setWorkerSearch] = useState("");
  const [roomSearch, setRoomSearch] = useState("");

  // QR code
  const [qrRoomId, setQrRoomId] = useState("");
  const [qrImage, setQrImage] = useState<string | null>(null);
  const [qrLoading, setQrLoading] = useState(false);
  const [qrError, setQrError] = useState<string | null>(null);

  // Grant/Ungrant admin
  const [roleUserId, setRoleUserId] = useState("");
  const [roleUpdating, setRoleUpdating] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [roleSuccess, setRoleSuccess] = useState<string | null>(null);

  // Create worker
  const [newWorker, setNewWorker] = useState({ username: "", password: "" });
  const [creatingWorker, setCreatingWorker] = useState(false);
  const [createWorkerError, setCreateWorkerError] = useState<string | null>(
    null,
  );
  const [createWorkerSuccess, setCreateWorkerSuccess] = useState(false);

  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        const me = await authService.getMe();
        if (!ignore) setMe(me);
      } catch (err) {
        if (!ignore) {
          setError(err instanceof Error ? err.message : "Failed to load user.");
        }
      }
    })();

    return () => {
      ignore = true;
    };
  }, []);

  const role: StaffRole | undefined = me?.role;
  const isSuperadmin = role === "superadmin";

  useEffect(() => {
    if (!me) return;
    let ignore = false;

    (async () => {
      setLoading(true);
      setError(null);

      try {
        const [workers, rooms, log] = await Promise.all([
          authService.listUsers(),
          roomService.listRooms({}),
          issueService.getEvents({}),
        ]);
        if (ignore) return;
        setWorkerList(workers);
        setRoomList(rooms);
        setLogList(log);
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : "Failed to load admin data.",
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    })();

    return () => {
      ignore = true;
    };
  }, [me]);

  // Revoke the object URL whenever it is replaced or on unmount
  useEffect(() => {
    return () => {
      if (qrImage) URL.revokeObjectURL(qrImage);
    };
  }, [qrImage]);

  const refreshLog = async () => {
    setLogRefreshing(true);
    setError(null);
    try {
      const log = await issueService.getEvents({});
      setLogList(log);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh log.");
    } finally {
      setLogRefreshing(false);
    }
  };

  const refreshWorkers = async () => {
    setError(null);
    try {
      const workers = await authService.listUsers();
      setWorkerList(workers);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh workers.",
      );
    }
  };

  const generateQr = async () => {
    if (!qrRoomId) return;
    setQrLoading(true);
    setQrError(null);

    try {
      const blob = await roomService.getRoomQr(Number(qrRoomId));
      setQrImage(URL.createObjectURL(blob));
    } catch (err) {
      setQrError(
        err instanceof Error ? err.message : "Failed to generate QR code",
      );
    } finally {
      setQrLoading(false);
    }
  };

  const setRole = async (target: StaffRole) => {
    if (!roleUserId) return;
    setRoleUpdating(true);
    setRoleError(null);
    setRoleSuccess(null);

    try {
      await authService.changeRole(Number(roleUserId), { role: target });
      await refreshWorkers();
      setRoleSuccess(`Role updated to ${target}.`);
    } catch (err) {
      setRoleError(
        err instanceof Error ? err.message : "Failed to update role",
      );
    } finally {
      setRoleUpdating(false);
    }
  };

  const createWorker = async () => {
    setCreatingWorker(true);
    setCreateWorkerError(null);
    setCreateWorkerSuccess(false);

    try {
      await authService.createWorker({
        username: newWorker.username,
        password: newWorker.password,
      });
      await refreshWorkers();
      setNewWorker({ username: "", password: "" });
      setCreateWorkerSuccess(true);
    } catch (err) {
      setCreateWorkerError(
        err instanceof Error ? err.message : "Failed to create worker",
      );
    } finally {
      setCreatingWorker(false);
    }
  };

  const inputClass =
    "mt-1 w-full rounded border border-white/40 bg-white/10 px-2 py-1 text-xs text-white placeholder-white/60 focus:outline-none focus:ring-1 focus:ring-white";

  const tabLabel = (t: Tab) => t.toUpperCase();

  const logPanel = (
    <SearchableListComponent
      title="LOG"
      items={logList?.items}
      query={logSearch}
      onQueryChange={setLogSearch}
      loading={loading}
      error={error}
      emptyText="No events."
      noMatchText="No events matched."
      matches={(e, q) =>
        String(e.issue_id).toLowerCase().includes(q) ||
        e.kind.toLowerCase().includes(q) ||
        (e.actor?.username ?? "").toLowerCase().includes(q) ||
        (e.old_value ?? "").toLowerCase().includes(q) ||
        (e.new_value ?? "").toLowerCase().includes(q)
      }
      renderItem={(e) => (
        <li
          key={e.id}
          className="rounded bg-gray-600 px-2 py-1 text-white cursor-pointer"
          onClick={() => navigate(`/issue/${e.issue_id}`)}
        >
          <span className="font-semibold">Issue #{e.issue_id}</span>{" "}
          <span className="ml-1">
            {e.actor?.username && (
              <>
                <span className="font-semibold">Worker:</span>{" "}
                {e.actor.username},{" "}
              </>
            )}
            <span className="font-semibold">{e.kind}</span>
            {e.old_value && e.new_value
              ? `: ${e.old_value} -> ${e.new_value}`
              : e.new_value
                ? `: ${e.new_value}`
                : e.old_value
                  ? `: ${e.old_value}`
                  : ""}
          </span>
        </li>
      )}
      footer={
        <div className="mt-2 flex justify-center">
          <button
            onClick={refreshLog}
            disabled={logRefreshing}
            className="rounded border border-gray-400 px-3 py-1 text-xs text-gray-700 hover:bg-gray-200 disabled:opacity-50"
          >
            {logRefreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      }
    />
  );

  const workersPanel = (
    <SearchableListComponent
      title="WORKERS"
      items={workerList ?? undefined}
      query={workerSearch}
      onQueryChange={setWorkerSearch}
      loading={loading}
      error={error}
      emptyText="No workers."
      noMatchText="No matched workers."
      matches={(w, q) =>
        w.username.toLowerCase().includes(q) || w.role.toLowerCase().includes(q)
      }
      renderItem={(w) => (
        <li key={w.id} className="rounded bg-gray-600 px-2 py-1 text-white">
          {w.username} - {w.role}
        </li>
      )}
      footer={
        <div className="mt-2 flex flex-col items-center gap-2">
          <hr className="w-full border-black" />
          <input
            className="w-full rounded border border-gray-400 bg-white px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-400"
            placeholder="Username"
            value={newWorker.username}
            onChange={(e) => {
              setNewWorker({ ...newWorker, username: e.target.value });
              setCreateWorkerError(null);
              setCreateWorkerSuccess(false);
            }}
          />
          <input
            type="password"
            className="w-full rounded border border-gray-400 bg-white px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-400"
            placeholder="Password"
            value={newWorker.password}
            onChange={(e) => {
              setNewWorker({ ...newWorker, password: e.target.value });
              setCreateWorkerError(null);
              setCreateWorkerSuccess(false);
            }}
          />
          <button
            type="button"
            onClick={createWorker}
            disabled={
              creatingWorker ||
              !newWorker.username.trim() ||
              !newWorker.password.trim()
            }
            className="rounded border border-gray-400 px-3 py-1 text-xs text-gray-700 hover:bg-gray-200 disabled:opacity-50"
          >
            {creatingWorker ? "Creating…" : "Create worker"}
          </button>
          {createWorkerError && (
            <p className="text-xs text-red-600">{createWorkerError}</p>
          )}
          {createWorkerSuccess && (
            <p className="text-xs text-green-700">Worker created.</p>
          )}
        </div>
      }
    />
  );

  const roomsPanel = (
    <SearchableListComponent
      title="ROOMS"
      items={roomList?.items}
      query={roomSearch}
      onQueryChange={setRoomSearch}
      loading={loading}
      error={error}
      emptyText="No rooms."
      noMatchText="No rooms matched."
      matches={(r, q) =>
        r.code.toLowerCase().includes(q) ||
        (r.name ?? "").toLowerCase().includes(q)
      }
      renderItem={(r) => (
        <li key={r.id} className="rounded bg-gray-600 px-2 py-1 text-white">
          <span className="font-semibold">{r.code}</span>
          {r.name ? <span className="ml-1">- {r.name}</span> : null}
        </li>
      )}
      footer={
        <div className="mt-2 flex flex-col items-center gap-2">
          <select
            value={qrRoomId}
            onChange={(e) => {
              setQrRoomId(e.target.value);
              setQrError(null);
              setQrImage(null);
            }}
            disabled={!roomList || roomList.items.length === 0}
            className="w-full rounded border border-gray-400 bg-white px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-gray-400 disabled:opacity-50"
          >
            <option value="">Select a room</option>
            {roomList?.items.map((r) => (
              <option key={r.id} value={r.id}>
                {r.code}
                {r.name ? ` - ${r.name}` : ""}
              </option>
            ))}
          </select>
          <button
            onClick={generateQr}
            disabled={qrLoading || !qrRoomId}
            className="rounded border border-gray-400 px-3 py-1 text-xs text-gray-700 hover:bg-gray-200 disabled:opacity-50"
          >
            {qrLoading ? "Generating..." : "Generate QR code"}
          </button>
          {qrError && <p className="text-xs text-red-600">{qrError}</p>}
          {qrImage && (
            <div className="flex flex-col items-center gap-1">
              <img
                src={qrImage}
                alt="Room QR code"
                className="h-40 w-40 object-contain"
              />
              <a
                href={qrImage}
                download={`room-${qrRoomId}-qr.png`}
                className="text-xs text-gray-700 underline"
              >
                Download
              </a>
            </div>
          )}
        </div>
      }
    />
  );

  const renderSuperadmin = () => {
    const editableUsers =
      workerList?.filter((w) => w.role !== "superadmin") ?? [];
    const selectedUser = workerList?.find((w) => String(w.id) === roleUserId);
    const isAdminSelected = selectedUser?.role === "admin";

    return (
      <aside className="rounded bg-[#F05B43] p-4 text-white">
        <h2 className="mb-3 text-center text-sm font-medium">SUPERADMIN</h2>

        <div className="space-y-2 border-t border-white/30 pt-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide">
            Admin status
          </h3>

          <label className="block text-xs">
            User
            <select
              className={inputClass}
              value={roleUserId}
              onChange={(e) => {
                setRoleUserId(e.target.value);
                setRoleError(null);
                setRoleSuccess(null);
              }}
              disabled={editableUsers.length === 0}
            >
              <option value="">Select a user</option>
              {editableUsers.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.username} ({w.role})
                </option>
              ))}
            </select>
          </label>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setRole("admin")}
              disabled={roleUpdating || !roleUserId || isAdminSelected}
              className="mt-1 flex-1 rounded bg-white px-3 py-1.5 text-xs font-semibold text-[#F05B43] hover:bg-white/90 disabled:opacity-50"
            >
              {roleUpdating ? "Granting..." : "Grant admin"}
            </button>
            <button
              type="button"
              onClick={() => setRole("worker")}
              disabled={roleUpdating || !roleUserId || !isAdminSelected}
              className="mt-1 flex-1 rounded bg-white px-3 py-1.5 text-xs font-semibold text-[#F05B43] hover:bg-white/90 disabled:opacity-50"
            >
              {roleUpdating ? "Ungranting..." : "Ungrant admin"}
            </button>
          </div>

          {roleError && <p className="text-xs text-white">{roleError}</p>}
          {roleSuccess && <p className="text-xs text-white">{roleSuccess}</p>}
        </div>
      </aside>
    );
  };

  const tabs: Tab[] = isSuperadmin
    ? ["log", "workers", "rooms", "superadmin"]
    : ["log", "workers", "rooms"];

  return (
    <div className="min-h-screen bg-white text-gray-800">
      <main className="p-2 md:p-4">
        {/* Mobile */}
        <div className="flex flex-col md:hidden">
          <nav className="mb-3 flex flex-col divide-y divide-gray-300 border-y border-gray-300">
            {tabs.map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`py-2 text-center text-base ${
                  activeTab === t
                    ? t === "superadmin"
                      ? "font-semibold text-[#F05B43]"
                      : "font-semibold text-gray-900"
                    : t === "superadmin"
                      ? "text-[#F05B43]"
                      : "text-gray-600"
                }`}
              >
                {tabLabel(t)}
              </button>
            ))}
          </nav>

          <div>
            {activeTab === "log" && logPanel}
            {activeTab === "workers" && workersPanel}
            {activeTab === "rooms" && roomsPanel}
            {activeTab === "superadmin" && isSuperadmin && renderSuperadmin()}
          </div>
        </div>

        {/* Desktop */}
        <div
          className={`hidden gap-4 md:grid ${
            isSuperadmin
              ? "grid-cols-[1fr_1fr_1fr_320px]"
              : "grid-cols-[1fr_1fr_1fr]"
          }`}
        >
          {logPanel}
          {workersPanel}
          {roomsPanel}
          {isSuperadmin && renderSuperadmin()}
        </div>
      </main>
    </div>
  );
}
