import { useEffect, useState } from "react";
import type { RoomSearchOut } from "../api/types/room";
import { roomService } from "../api/services/roomService";
import { SearchableListComponent } from "./SearchableListComponent";

export default function RoomsComponent() {
  const [rooms, setRooms] = useState<RoomSearchOut[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let ignore = false;

    (async () => {
      try {
        setLoading(true);
        const response = await roomService.searchRooms({});
        if (!ignore) {
          setRooms(response.items);
        }
      } catch (err) {
        if (!ignore) {
          setError(
            err instanceof Error ? err.message : "Failed to load rooms.",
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

  return (
    <div className="h-full p-4">
      <SearchableListComponent
        title="ROOMS"
        items={rooms}
        query={search}
        onQueryChange={setSearch}
        loading={loading}
        error={error}
        emptyText="No rooms found."
        noMatchText="No rooms matched."

        matches={(room, q) =>
          room.code.toLowerCase().includes(q) ||
          (room.name && room.name.toLowerCase().includes(q)) ||
          room.building.toLowerCase().includes(q)
        }

        renderItem={(room) => (
          <li
            key={room.code}
            className="rounded bg-white p-2 border border-gray-200 shadow-sm"
          >
            <div className="flex justify-between items-center mb-1">
              <span className="font-semibold text-gray-800">{room.code}</span>
              <span className="text-gray-500">Floor {room.floor}</span>
            </div>
            {room.name && (
              <p className="font-medium text-gray-700">{room.name}</p>
            )}
            <p className="text-gray-500">Building: {room.building}</p>
          </li>
        )}
      />
    </div>
  );
}
