import { useState, useSyncExternalStore } from "react";
import MapComponent from "../components/MapComponent";
import TicketsComponent from "../components/TicketsComponent";
import RoomsComponent from "../components/RoomsComponent";
import { authStorage } from "../api/authStorage";

export default function MapPage() {
  const [mobileTab, setMobileTab] = useState<"tickets" | "map">("map");

  const isLoggedIn = useSyncExternalStore(
    authStorage.subscribe,
    authStorage.isLoggedIn,
    () => false,
  );

  return (
    <div className="flex flex-col md:flex-row h-full w-full bg-white">
      {/* Mobile Tabs */}
      <div className="flex md:hidden border-b border-gray-300 bg-white shrink-0 z-10">
        <button
          onClick={() => setMobileTab("tickets")}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            mobileTab === "tickets"
              ? "border-b-2 border-[#F05B43] text-[#F05B43]"
              : "text-gray-600 hover:bg-gray-50"
          }`}
        >
          {isLoggedIn ? "TICKETS" : "ROOMS"}
        </button>
        <button
          onClick={() => setMobileTab("map")}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            mobileTab === "map"
              ? "border-b-2 border-[#F05B43] text-[#F05B43]"
              : "text-gray-600 hover:bg-gray-50"
          }`}
        >
          MAP
        </button>
      </div>

      <div
        className={`w-full md:w-1/2 h-full overflow-y-auto border-gray-300 md:border-l bg-gray-50 ${
          mobileTab === "tickets" ? "block" : "hidden md:block"
        }`}
      >
        {isLoggedIn ? <TicketsComponent /> : <RoomsComponent />}
      </div>

      <div
        className={`w-full md:w-1/2 h-full relative ${
          mobileTab === "map" ? "block" : "hidden md:block"
        }`}
      >
        <MapComponent />
      </div>
    </div>
  );
}
