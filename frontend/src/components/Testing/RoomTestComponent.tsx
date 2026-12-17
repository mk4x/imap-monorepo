import { useState } from "react";
import { roomService } from "../../api/services/roomService";
import {
  _checkIfNumber,
  _optionalString,
  _optionalNumber,
} from "./HelperFunctions";

type Service =
  | "searchRooms"
  | "getRoom"
  | "listRooms"
  | "createRoom"
  | "updateRoom"
  | "deleteRoom"
  | "getRoomQr"
  | "listBuildings";

export default function RoomTestComponent() {
  const [service, setService] = useState<Service>("searchRooms");
  const [values, setValues] = useState({
    token: "",
    id: "",
    search: "",
    building: "",
    limit: "",
    offset: "",
    code: "",
    name: "",
    floor: "",
  });

  const [result, setResult] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [qrImage, setQrImage] = useState<string | null>(null);

  // Necessary to keep the values state as one single dict
  function _set(field: string, value: string) {
    setValues({
      ...values,
      [field]: value,
    });
  }

  async function runTest() {
    setLoading(true);
    setResult("");
    setError(false);

    try {
      let response: unknown;

      switch (service) {
        case "searchRooms":
          response = await roomService.searchRooms({
            search: values.search,
            building: values.building || undefined,
            limit: _checkIfNumber(values.limit),
            offset: _checkIfNumber(values.offset),
          });
          break;

        case "getRoom":
          response = await roomService.getRoom(values.token.trim());
          break;

        case "listRooms":
          response = await roomService.listRooms({
            search: values.search || undefined,
            building: values.building || undefined,
            limit: _checkIfNumber(values.limit),
            offset: _checkIfNumber(values.offset),
          });
          break;

        case "createRoom":
          response = await roomService.createRoom({
            code: values.code,
            name: values.name || undefined,
            building: values.building,
            floor: Number(values.floor),
          });
          break;

        case "updateRoom": {
          response = await roomService.updateRoom(Number(values.id), {
            code: _optionalString(values.code),
            name: _optionalString(values.name),
            building: _optionalString(values.building),
            floor: _optionalNumber(values.floor),
          });
          break;
        }

        case "deleteRoom": {
          response = await roomService.deleteRoom(Number(values.id));
          break;
        }

        case "getRoomQr": {
          const blob = await roomService.getRoomQr(Number(values.id));

          const imageUrl = URL.createObjectURL(blob);

          setQrImage(imageUrl);

          response = "QR code retrieved";
          break;
        }

        case "listBuildings":
          response = await roomService.listBuildings();
          break;
      }

      setResult(
        response === undefined
          ? "Request went through."
          : JSON.stringify(response, null, 2),
      );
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
    <div className="mx-auto max-w-xl space-y-4 rounded-lg border bg-white p-5">
      <h2 className="text-xl font-semibold">Room service tester</h2>

      <label className={labelClass}>
        Service
        <select
          className={inputClass}
          value={service}
          onChange={(e) => {
            setService(e.target.value as Service);
            setResult("");
            setQrImage(null);
          }}
        >
          <option value="searchRooms">Search rooms (public)</option>
          <option value="getRoom">Get room (public)</option>
          <option value="listRooms">List rooms (staff)</option>
          <option value="createRoom">Create room (staff)</option>
          <option value="updateRoom">Update room (staff)</option>
          <option value="deleteRoom">Delete room (staff)</option>
          <option value="getRoomQr">Get room QR (staff)</option>
          <option value="listBuildings">List buildings (staff)</option>
        </select>
      </label>

      {(service === "searchRooms" || service === "listRooms") && (
        <>
          <label className={labelClass}>
            Search {service === "searchRooms" && "(required)"}
            <input
              className={inputClass}
              value={values.search}
              onChange={(e) => _set("search", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Building (optional)
            <input
              className={inputClass}
              value={values.building}
              onChange={(e) => _set("building", e.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelClass}>
              Limit (default = 100)
              <input
                type="number"
                className={inputClass}
                value={values.limit}
                onChange={(e) => _set("limit", e.target.value)}
              />
            </label>
            <label className={labelClass}>
              Offset (default = 0)
              <input
                type="number"
                className={inputClass}
                value={values.offset}
                onChange={(e) => _set("offset", e.target.value)}
              />
            </label>
          </div>
        </>
      )}

      {service === "getRoom" && (
        <label className={labelClass}>
          Room token
          <input
            className={inputClass}
            value={values.token}
            onChange={(e) => _set("token", e.target.value)}
          />
        </label>
      )}

      {(service === "updateRoom" ||
        service === "deleteRoom" ||
        service === "getRoomQr") && (
        <label className={labelClass}>
          Room ID
          <input
            type="number"
            className={inputClass}
            value={values.id}
            onChange={(e) => _set("id", e.target.value)}
          />
        </label>
      )}

      {(service === "createRoom" || service === "updateRoom") && (
        <>
          <label className={labelClass}>
            Code {service === "createRoom" && "(required)"}
            <input
              className={inputClass}
              value={values.code}
              onChange={(e) => _set("code", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Name
            <input
              className={inputClass}
              value={values.name}
              onChange={(e) => _set("name", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Building {service === "createRoom" && "(required)"}
            <input
              className={inputClass}
              value={values.building}
              onChange={(e) => _set("building", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Floor {service === "createRoom" && "(required)"}
            <input
              type="number"
              className={inputClass}
              value={values.floor}
              onChange={(e) => _set("floor", e.target.value)}
            />
          </label>
        </>
      )}

      <button
        type="button"
        onClick={runTest}
        disabled={loading}
        className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Running..." : "Run service"}
      </button>

      {result && (
        <pre
          className={`max-h-96 overflow-auto whitespace-pre-wrap break-words rounded p-3 text-sm ${
            error ? "bg-red-50 text-red-700" : "bg-gray-100 text-gray-800"
          }`}
        >
          {result}
        </pre>
      )}

      {service === "getRoomQr" && qrImage && (
        <div className="space-y-3 rounded-lg border p-4">
          <h3 className="font-semibold">Room QR Code</h3>

          <img
            src={qrImage}
            alt="Room QR Code"
            className="mx-auto h-64 w-64 object-contain"
          />

          <a
            href={qrImage}
            download={`room-${values.id}-qr.png`}
            className={inputClass}
          >
            Download QR Code
          </a>
        </div>
      )}
    </div>
  );
}
