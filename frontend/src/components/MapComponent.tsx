import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import init, { setLogLevel, MapView } from "@mithe24/map-engine";

import { authStorage } from "../api/authStorage";
import { issueService } from "../api/services/issueService";
import { roomService } from "../api/services/roomService";

type RoomClickInfo = {
  roomId: string;
  ordinal: number;
  /** Position relative to main in CSS pixels */
  x: number;
  y: number;
};

type PopupIssue = {
  subject: string;
  category: string;
  status: string;
  // Id needed for clickable link, and only for staff
  id?: number;
};

type RoomPopupState = RoomClickInfo & {
  issues: PopupIssue[];
  count: number;
  loading: boolean;
  error: string | null;
  reportToken?: string;
};

function attentionLevel(count: number): "low" | "med" | "high" | null {
  if (count <= 0) return null;
  if (count === 1) return "low";
  if (count === 2) return "med";
  return "high";
}

function buildAttentionBatch(
  counts: Map<string, number>,
): Array<[string, "low" | "med" | "high" | null]> {
  return Array.from(counts.entries()).map(([roomId, count]) => [
    roomId,
    attentionLevel(count),
  ]);
}

export default function MapComponent() {
  const ZOOMFACTOR = 0.25;

  const navigate = useNavigate();
  const location = useLocation();

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLElement>(null);
  const popupElRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MapView | null>(null);

  const lastPointerRef = useRef<{ x: number; y: number } | null>(null);
  const justOpenedRef = useRef(false);
  const fetchAbortRef = useRef<AbortController | null>(null);
  const reportFetchAbortRef = useRef<AbortController | null>(null);

  const [isLoggedIn, setIsLoggedIn] = useState(() => authStorage.isLoggedIn());
  const isLoggedInRef = useRef(isLoggedIn);
  useEffect(() => {
    isLoggedInRef.current = isLoggedIn;
  }, [isLoggedIn]);

  const [levels, setLevels] = useState<number[]>([]);
  const [activeLevel, setActiveLevel] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [popup, setPopup] = useState<RoomPopupState | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [hasRoute, setHasRoute] = useState(false);

  const popupRef = useRef<RoomPopupState | null>(null);
  useEffect(() => {
    popupRef.current = popup;
  }, [popup]);

  function closePopup() {
    fetchAbortRef.current?.abort();
    fetchAbortRef.current = null;
    reportFetchAbortRef.current?.abort();
    reportFetchAbortRef.current = null;
    setPopup(null);
  }

  function fetchReportToken(roomId: string) {
    reportFetchAbortRef.current?.abort();
    const controller = new AbortController();
    reportFetchAbortRef.current = controller;

    roomService
      .searchRooms({ search: roomId, limit: 1 })
      .then(({ items }) => {
        if (controller.signal.aborted) return;
        const match = items.find((r) => r.code === roomId);
        if (!match) return;
        setPopup((prev) =>
          prev && prev.roomId === roomId
            ? { ...prev, reportToken: match.qr_token }
            : prev,
        );
      })
      .catch(() => {});
  }

  function loadIssues(roomId: string) {
    fetchAbortRef.current?.abort();
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    setPopup((prev) =>
      prev && prev.roomId === roomId
        ? { ...prev, issues: [], count: 0, loading: true, error: null }
        : prev,
    );

    const request = isLoggedInRef.current
      ? issueService
          .listIssues({ room: roomId, status: ["open", "in_progress"] })
          .then(({ items, count }) => ({
            issues: items.map((i): PopupIssue => ({
              id: i.id,
              subject: i.subject,
              category: i.category,
              status: i.status,
            })),
            count,
          }))
      : issueService
          .mapIssues({ room: roomId, status: ["open", "in_progress"] })
          .then((items) => ({
            issues: items.map((i): PopupIssue => ({
              subject: i.subject,
              category: i.category,
              status: i.status,
            })),
            count: items.length,
          }));

    request
      .then(({ issues, count }) => {
        if (controller.signal.aborted) return;
        setPopup((prev) =>
          prev && prev.roomId === roomId
            ? { ...prev, issues, count, loading: false }
            : prev,
        );
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof Error && err.message === "Session expired") {
          setPopup((prev) =>
            prev && prev.roomId === roomId
              ? { ...prev, issues: [], count: 0, loading: false, error: null }
              : prev,
          );
          return;
        }
        setPopup((prev) =>
          prev && prev.roomId === roomId
            ? {
                ...prev,
                loading: false,
                error:
                  err instanceof Error ? err.message : "Failed to load issues",
              }
            : prev,
        );
      });
  }

  const refreshRoomAttention = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    const request = isLoggedInRef.current
      ? issueService
          .listIssues({
            status: ["open", "in_progress"],
          })
          .then(({ items }) => items.map((i) => i.room.code))
      : issueService
          .mapIssues({ status: ["open", "in_progress"] })
          .then((items) => items.map((i) => i.room.code));

    request
      .then((roomCodes) => {
        const counts = new Map<string, number>();
        for (const code of roomCodes) {
          counts.set(code, (counts.get(code) ?? 0) + 1);
        }
        try {
          map.setRoomAttentionBatch(buildAttentionBatch(counts));
        } catch (err) {
          console.warn("Room attention batch rejected:", err);
          for (const [roomId, count] of counts) {
            try {
              map.setRoomAttention(roomId, attentionLevel(count));
            } catch {
              // unknown room
            }
          }
        }
      })
      .catch((err) => {
        if (err instanceof Error && err.message === "Session expired") {
          map.setRoomAttentionBatch([]);
          return;
        }
        console.error("Failed to refresh room attention:", err);
      });
  }, []);

  useEffect(() => {
    return authStorage.subscribe(() => {
      const nowLoggedIn = authStorage.isLoggedIn();
      setIsLoggedIn(nowLoggedIn);
      isLoggedInRef.current = nowLoggedIn;

      refreshRoomAttention();

      const p = popupRef.current;
      if (p) {
        loadIssues(p.roomId);
        if (!nowLoggedIn && !p.reportToken) {
          fetchReportToken(p.roomId);
        }
      }
    });
  }, [refreshRoomAttention]);

  // Init map
  useEffect(() => {
    let cancelled = false;
    let roomSub: number | null = null;
    let removePointerDown: (() => void) | null = null;

    (async () => {
      try {
        await init();
        if (cancelled || !canvasRef.current) return;

        setLogLevel("trace");

        const map = await MapView.create(canvasRef.current);
        if (cancelled) return;

        mapRef.current = map;

        const canvas = canvasRef.current;
        const onPointerDown = (e: PointerEvent) => {
          const container = containerRef.current;
          if (!container) return;
          const rect = container.getBoundingClientRect();
          lastPointerRef.current = {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
          };
        };
        canvas.addEventListener("pointerdown", onPointerDown);
        removePointerDown = () =>
          canvas.removeEventListener("pointerdown", onPointerDown);

        roomSub = map.onRoomClick(({ roomId, ordinal }: RoomClickInfo) => {
          const pos = lastPointerRef.current ?? {
            x: (containerRef.current?.clientWidth ?? 0) / 2,
            y: (containerRef.current?.clientHeight ?? 0) / 2,
          };

          justOpenedRef.current = true;
          queueMicrotask(() => {
            justOpenedRef.current = false;
          });

          reportFetchAbortRef.current?.abort();
          reportFetchAbortRef.current = null;

          setPopup({
            roomId,
            ordinal,
            x: pos.x,
            y: pos.y,
            issues: [],
            count: 0,
            loading: false,
            error: null,
          });

          loadIssues(roomId);

          if (!isLoggedInRef.current) {
            fetchReportToken(roomId);
          }
        });

        const res = await fetch("/maps/routing/map.geojson");
        if (!res.ok) throw new Error(`Failed to load GeoJSON: ${res.status}`);

        map.setImdf([await res.text()]);
        map.centerOn(0, 0, 220);

        setLevels(Array.from(map.levels()));
        setActiveLevel(map.level());
        setMapReady(true);
      } catch (err) {
        if (cancelled) return;
        console.error("Map init failed:", err);
        setError(err instanceof Error ? err.message : "Unknown error");
      }
    })();

    return () => {
      cancelled = true;
      if (mapRef.current && roomSub !== null) {
        mapRef.current.offRoomClick(roomSub);
      }
      removePointerDown?.();
      fetchAbortRef.current?.abort();
      reportFetchAbortRef.current?.abort();
      mapRef.current = null;
      setMapReady(false);
      setHasRoute(false);
    };
  }, []);

  // Add pins once map ready
  useEffect(() => {
    if (!mapReady) return;
    refreshRoomAttention();
  }, [mapReady, refreshRoomAttention]);

  // Handle route url params from ticket page
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    const params = new URLSearchParams(location.search);
    const routeFrom = params.get("routeFrom");
    const routeTo = params.get("routeTo");
    if (!routeFrom || !routeTo) return;

    try {
      map.routeBetweenRooms(routeFrom, routeTo);
      setActiveLevel(map.level());
      setHasRoute(true);
    } catch (err) {
      console.error("Routing failed:", err);
      setError(err instanceof Error ? err.message : "Failed to draw route");
    }
    navigate("/", { replace: true });
  }, [location.search, mapReady, navigate]);

  // Close on click off
  useEffect(() => {
    if (!popup) return;

    const onOutsidePointerDown = (e: PointerEvent) => {
      if (justOpenedRef.current) return;
      const target = e.target as Node | null;
      if (target && popupElRef.current?.contains(target)) return;
      closePopup();
    };

    window.addEventListener("pointerdown", onOutsidePointerDown, true);
    return () =>
      window.removeEventListener("pointerdown", onOutsidePointerDown, true);
  }, [popup]);

  // Close on Escape
  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closePopup();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [popup]);

  // Resize observer
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = canvas?.parentElement;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      mapRef.current?.resize?.();
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  function changeLevel(level: number) {
    mapRef.current?.setLevel(level);
    setActiveLevel(level);
  }

  function zoomIn() {
    mapRef.current?.setZoom?.(1 + ZOOMFACTOR);
    mapRef.current?.resize?.();
  }

  function zoomOut() {
    mapRef.current?.setZoom?.(1 - ZOOMFACTOR);
    mapRef.current?.resize?.();
  }

  function clearRoute() {
    const map = mapRef.current;
    if (!map) return;
    try {
      map.clearRoute();
      setHasRoute(false);
    } catch (err) {
      console.error("Failed to clear route:", err);
    }
  }

  return (
    <main
      ref={containerRef}
      className="relative w-full h-full min-w-0 min-h-0 overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-none select-none"
      />

      {/* popup */}
      {popup && (
        <div
          ref={popupElRef}
          className="absolute z-30 bg-yale-blue/95 backdrop-blur-sm text-lavender-veil shadow-lg rounded-lg px-3 py-2 text-sm min-w-48 max-w-96"
          style={{
            left: popup.x,
            top: popup.y,
            transform:
              popup.y < 220
                ? "translate(12px, 12px)"
                : "translate(12px, -100%)",
          }}
        >
          <button
            onClick={closePopup}
            aria-label="Close room info"
            className="absolute top-1 right-1 w-6 h-6 flex items-center justify-center text-lavender-veil hover:text-white hover:bg-white/10 rounded"
          >
            x
          </button>

          <div className="font-semibold pr-6">
            Room{" "}
            {popup.count > 0 && (
              <span className="text-xs font-normal opacity-80">
                · {popup.count} issue{popup.count === 1 ? "" : "s"}
              </span>
            )}
          </div>
          <div className="text-xs opacity-80 break-all">{popup.roomId}</div>
          <div className="text-xs opacity-80 mb-2">Level {popup.ordinal}</div>

          <div className="border-t border-white/15 pt-2">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold uppercase tracking-wide opacity-70">
                Issues
              </span>
            </div>

            {popup.loading && (
              <div className="text-xs opacity-70 italic">Loading…</div>
            )}

            {popup.error && (
              <div className="text-xs text-red-300">{popup.error}</div>
            )}

            {!popup.loading && !popup.error && popup.issues.length === 0 && (
              <div className="text-xs opacity-70 italic">
                No issues reported.
              </div>
            )}

            {popup.issues.length > 0 && (
              <ul className="flex flex-col gap-1 max-h-56 overflow-y-auto pr-1">
                {popup.issues.map((issue, idx) => {
                  const content = (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium truncate flex-1">
                          {isLoggedIn && issue.id !== undefined
                            ? `ID: ${issue.id}: ${issue.subject}`
                            : issue.subject}
                        </span>
                        <span className="text-[10px] uppercase opacity-70 shrink-0">
                          {issue.status}
                        </span>
                      </div>
                      <div className="text-[10px] opacity-70 mt-0.5">
                        {issue.category}
                      </div>
                    </>
                  );

                  return (
                    <li key={issue.id ?? idx}>
                      {isLoggedIn && issue.id !== undefined ? (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/issue/${issue.id}`, {
                              state:
                                location.pathname === "/"
                                  ? { background: location }
                                  : undefined,
                            })
                          }
                          className="block w-full text-left rounded px-2 py-1 hover:bg-white/10 transition-colors cursor-pointer"
                        >
                          {content}
                        </button>
                      ) : (
                        <div className="block rounded px-2 py-1">{content}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {!isLoggedIn && popup.reportToken && (
            <div className="border-t border-white/15 pt-2 mt-2">
              <a
                href={`/report/${popup.reportToken}`}
                className="block w-full text-center rounded px-3 py-1.5 text-xs font-semibold uppercase tracking-wide bg-soft-periwinkle text-white hover:bg-soft-periwinkle/80 transition-colors"
              >
                Report
              </a>
            </div>
          )}
        </div>
      )}

      {/* Clear route button */}
      {hasRoute && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30">
          <button
            onClick={clearRoute}
            className="px-4 py-2 bg-yale-blue/95 backdrop-blur-sm text-lavender-veil text-sm font-semibold rounded-lg shadow-lg hover:bg-white/10 hover:text-white transition-colors"
          >
            Clear route
          </button>
        </div>
      )}

      {/* Desktop zoom buttons */}
      <div className="hidden md:flex fixed z-20 flex-col gap-2 bottom-6 right-6">
        <button
          onClick={zoomIn}
          aria-label="Zoom in"
          className="w-10 h-10 flex items-center justify-center bg-yale-blue/95 backdrop-blur-sm text-lavender-veil hover:bg-white/10 hover:text-white transition-colors text-xl font-semibold leading-none"
        >
          +
        </button>
        <button
          onClick={zoomOut}
          aria-label="Zoom out"
          className="w-10 h-10 flex items-center justify-center bg-yale-blue/95 backdrop-blur-sm text-lavender-veil hover:bg-white/10 hover:text-white transition-colors text-xl font-semibold leading-none"
        >
          -
        </button>
      </div>

      {/* Levels buttons */}
      {levels.length > 0 && (
        <div
          className="
            fixed z-20 flex gap-2 p-1.5 bg-yale-blue/95 backdrop-blur-sm
            bottom-6 left-1/2 -translate-x-1/2 flex-row
            md:inset-auto md:top-1/2 md:right-0 md:-translate-y-1/2 md:flex-col
        "
        >
          {levels.map((level) => {
            const isActive = activeLevel === level;
            return (
              <button
                key={level}
                onClick={() => changeLevel(level)}
                aria-pressed={isActive}
                className={`px-3 py-2 md:px-5 md:py-2 text-xs md:text-sm font-semibold transition-colors ${
                  isActive
                    ? "bg-soft-periwinkle text-white shadow-sm"
                    : "text-lavender-veil hover:bg-white/10 hover:text-white"
                }`}
              >
                Lvl {level}
              </button>
            );
          })}
        </div>
      )}

      {/* Error message */}
      {error && (
        <div className="absolute top-6 right-6 bg-red-100 border border-red-300 text-red-800 px-4 py-2 rounded-lg text-sm z-50">
          {error}
        </div>
      )}
    </main>
  );
}
