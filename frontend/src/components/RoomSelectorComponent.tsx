import { useEffect, useRef, useState } from "react";
import { roomService } from "../api/services/roomService";
import type { RoomSearchOut } from "../api/types/room";

interface Props {
  value: RoomSearchOut | null;
  onChange: (room: RoomSearchOut | null) => void;
}

export default function RoomSelector({ value, onChange }: Props) {
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<RoomSearchOut[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  // Gets all rooms if dropdown is open
  useEffect(() => {
    if (!open) return;
    const handle = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await roomService.searchRooms({
          search: query.trim() || undefined,
        });

        setOptions(response.items);
      } catch (err) {
        console.error("Room search failed:", err);
        setOptions([]);
      } finally {
        setLoading(false);
      }
    }, 200);
    return () => clearTimeout(handle);
  }, [query, open]);

  // Close dropdown on click outside
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const display = value ? `${value.code} — ${value.name}` : "";

  return (
    <div ref={boxRef} className="relative">
      <input
        className="mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm"
        placeholder="Search room code or name…"
        value={open ? query : display}
        onChange={(e) => {
          setQuery(e.target.value);
          if (value) onChange(null);
        }}
        onFocus={() => setOpen(true)}
      />
      {open && (
        <ul className="absolute z-40 mt-1 max-h-60 w-full overflow-auto rounded border border-gray-300 bg-white shadow">
          {loading && (
            <li className="px-3 py-2 text-xs text-gray-500">Loading…</li>
          )}
          {!loading && options.length === 0 && (
            <li className="px-3 py-2 text-xs text-gray-500">No rooms found</li>
          )}
          {options.map((res) => (
            <li key={res.qr_token}>
              <button
                type="button"
                onClick={() => {
                  onChange(res);
                  setQuery("");
                  setOpen(false);
                }}
                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-100"
              >
                <span className="font-medium">{res.code}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
