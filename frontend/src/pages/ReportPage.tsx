import { Link, useNavigate, useParams } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import type {
  IssueCategory,
  IssueReporterType,
  ReportIssueRequest,
  IssueCreated,
} from "../api/types/issue";

import type { RoomSearchOut } from "../api/types/room";
import { issueService } from "../api/services/issueService";
import { roomService } from "../api/services/roomService";
import RoomSelector from "../components/RoomSelectorComponent";

export default function ReportPage() {
  const { token } = useParams<{ token?: string }>();
  const navigate = useNavigate();

  const [selectedRoom, setSelectedRoom] = useState<RoomSearchOut | null>(null);
  const [fetchedRoomCode, setFetchedRoomCode] = useState<string>("");
  const [showRoomConfirm, setShowRoomConfirm] = useState(false);

  const [result, setResult] = useState<React.ReactNode>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const [values, setValues] = useState({
    category: "" as IssueCategory | "",
    subject: "",
    description: "",
    reporterType: "" as IssueReporterType | "",
    reporterEmail: "",
    files: Array(3).fill(null) as (File | null)[],
  });

  const previews = useMemo<(string | null)[]>(
    () => values.files.map((f) => (f ? URL.createObjectURL(f) : null)),
    [values.files],
  );

  // url token first, then selected token, otherwise empty
  const activeToken = token ?? selectedRoom?.qr_token ?? "";
  const roomCode = token ? fetchedRoomCode : (selectedRoom?.code ?? "");

  function _set(field: string, value: string | File | null) {
    setValues((v) => ({ ...v, [field]: value }));
  }

  function setFile(index: number, file: File | null) {
    setValues((v) => {
      const next = [...v.files];
      next[index] = file;
      return { ...v, files: next };
    });
  }

  // QR flow
  useEffect(() => {
    if (!token) return;
    const fetchRoom = async () => {
      try {
        const room = await roomService.getRoom(token);
        setFetchedRoomCode(room.code);
        setShowRoomConfirm(true);
      } catch (err) {
        console.error("Failed to fetch room:", err);
        // Fail, so selector takes precedence
        navigate("/report", { replace: true });
      }
    };
    fetchRoom();
  }, [token, navigate]);

  // Previews cleanup
  useEffect(() => {
    return () => {
      previews.forEach((u) => {
        if (u) URL.revokeObjectURL(u);
      });
    };
  }, [previews]);

  function confirmNo() {
    setShowRoomConfirm(false);
    if (token) {
      // QR flow: drop the token, fall back to manual selection
      navigate("/report", { replace: true });
    } else {
      // Manual flow: clear selection so they can pick again
      setSelectedRoom(null);
    }
  }

  async function submit(e: React.SubmitEvent) {
    e.preventDefault();

    if (
      !values.category ||
      !values.subject.trim() ||
      !values.description.trim() ||
      !values.reporterType
    ) {
      setError(true);
      setResult("Fill in all required fields");
      return;
    }

    if (!activeToken) {
      setError(true);
      setResult("Please select a room");
      return;
    }

    setLoading(true);
    setError(false);
    setResult("");

    try {
      const body: ReportIssueRequest = {
        category: values.category,
        subject: values.subject,
        description: values.description,
        reporter_type: values.reporterType,
        reporter_email: values.reporterEmail.trim() || null,
      };

      const response: IssueCreated = await issueService.reportIssue(
        activeToken,
        body,
      );

      const files = values.files.filter((f): f is File => f !== null);

      for (let i = 0; i < files.length; i++) {
        try {
          await issueService.uploadPhoto(response.tracking_token, {
            file: files[i],
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          setError(true);
          setResult(
            <>
              Report was submitted, but photo {i + 1} of {files.length} failed
              to upload ({msg}). The remaining photos were not attempted.{" "}
              <Link
                to={`/track/${response.tracking_token}`}
                className="text-blue-600 underline hover:text-blue-800"
              >
                Track issue
              </Link>
            </>,
          );
          return;
        }
      }

      setResult(
        <>
          Report successfully submitted!{" "}
          <Link
            to={`/track/${response.tracking_token}`}
            className="text-blue-600 underline hover:text-blue-800"
          >
            Track issue
          </Link>
        </>,
      );

      setValues({
        category: "",
        subject: "",
        description: "",
        reporterType: "",
        reporterEmail: "",
        files: Array(3).fill(null),
      });
      setSelectedRoom(null);
    } catch (err) {
      setError(true);
      setResult(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm";
  const labelClass = "block text-sm font-medium text-gray-700";

  return (
    <div className="min-h-screen bg-white p-2 sm:p-6">
      <div className="mx-auto max-w-2xl border border-gray-500">
        {showRoomConfirm && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-confirm-title"
          >
            <div className="w-full max-w-sm rounded-md bg-white p-6 shadow-lg">
              <h2
                id="room-confirm-title"
                className="text-center text-lg font-bold mb-3"
              >
                Confirm your room
              </h2>
              <p className="text-center text-sm text-gray-700 mb-5">
                You're reporting an issue in room{" "}
                <span className="font-semibold">{roomCode}</span>. Is this
                correct?
              </p>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowRoomConfirm(false)}
                  className="rounded bg-gray-700 hover:bg-gray-800 text-white text-xs px-5 py-2 cursor-pointer"
                >
                  Yes
                </button>
                <button
                  type="button"
                  onClick={confirmNo}
                  className="rounded border border-gray-500 text-gray-700 text-xs px-5 py-2 cursor-pointer"
                >
                  No
                </button>
              </div>
            </div>
          </div>
        )}

        <header className="border-b border-gray-500 py-3 text-center">
          <div className="text-2xl text-gray-600">LOGO</div>
        </header>

        <form onSubmit={submit} className="px-5 py-4 sm:px-10 sm:py-6">
          <h1 className="text-center text-lg font-bold mb-5">
            Report an issue
          </h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-4">
            <label>
              <span className={labelClass}>Category *</span>
              <select
                className={inputClass}
                value={values.category}
                onChange={(e) => _set("category", e.target.value)}
              >
                <option value="" disabled>
                  Select category
                </option>
                <option value="missing_equipment">Missing equipment</option>
                <option value="broken_equipment">Broken equipment</option>
                <option value="it_av">IT / AV</option>
                <option value="cleaning">Cleaning</option>
                <option value="other">Other</option>
              </select>
            </label>

            <div>
              <span className={labelClass}>Room *</span>
              {token ? (
                <div className={`${inputClass} bg-gray-100 text-gray-500`}>
                  {roomCode || "Loading..."}
                </div>
              ) : (
                <RoomSelector
                  value={selectedRoom}
                  onChange={(room) => {
                    setSelectedRoom(room);
                    if (!token && room) setShowRoomConfirm(true);
                  }}
                />
              )}
            </div>
          </div>

          <label className="block mb-4">
            <span className={labelClass}>
              Subject (No personal information) *
            </span>
            <input
              className={inputClass}
              value={values.subject}
              onChange={(e) => _set("subject", e.target.value)}
              placeholder="Subject"
              required
            />
          </label>

          <div className="mb-4">
            <span className={labelClass}>Description *</span>
            <div className="flex flex-col sm:flex-row gap-3">
              <textarea
                className={`${inputClass} min-h-28 sm:min-h-32 resize-none`}
                value={values.description}
                onChange={(e) => _set("description", e.target.value)}
                placeholder="Describe the issue..."
                required
              />
              <div className="flex flex-wrap gap-2 justify-center sm:justify-start shrink-0">
                {values.files.map((_, i) => (
                  <label
                    key={i}
                    className="flex items-center justify-center w-28 h-28 border border-gray-500 bg-gray-200 rounded-md cursor-pointer overflow-hidden relative"
                  >
                    {previews[i] ? (
                      <>
                        <img
                          src={previews[i]!}
                          alt={`Selected photo ${i + 1}`}
                          className="w-full h-full object-contain"
                        />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setFile(i, null);
                          }}
                          className="absolute top-1 right-1 bg-black/60 hover:bg-black/80 text-white text-xs leading-none rounded px-1.5 py-1 cursor-pointer"
                          aria-label={`Remove photo ${i + 1}`}
                        >
                          ×
                        </button>
                      </>
                    ) : (
                      <div className="text-center text-gray-500">
                        <p className="text-xs">Photo {i + 1}</p>
                      </div>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => setFile(i, e.target.files?.[0] ?? null)}
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          <label className="block mb-4">
            <span className={labelClass}>Reporter type*</span>
            <select
              className={inputClass}
              value={values.reporterType}
              onChange={(e) => _set("reporterType", e.target.value)}
            >
              <option value="" disabled>
                Select reporter type
              </option>
              <option value="student">Student</option>
              <option value="teacher">Teacher</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label className="block mb-5">
            <span className={labelClass}>Email</span>
            <input
              type="email"
              className={inputClass}
              value={values.reporterEmail}
              onChange={(e) => _set("reporterEmail", e.target.value)}
              placeholder="Email"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="block mx-auto w-32 rounded bg-gray-700 hover:bg-gray-800 text-white text-xs py-2 disabled:opacity-50 cursor-pointer"
          >
            {loading ? "Submitting..." : "Submit"}
          </button>

          {result && (
            <p
              className={`mt-4 text-center text-sm ${
                error ? "text-red-600" : "text-green-700"
              }`}
            >
              {" "}
              {result}{" "}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
