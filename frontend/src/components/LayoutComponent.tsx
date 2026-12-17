import { Outlet } from "react-router-dom";
import NavbarComponent from "./NavbarComponent";

export default function LayoutComponent() {
  return (
    <div className="flex h-screen flex-col bg-white text-gray-800">
      <NavbarComponent />
      <main className="flex-1 min-h-0 relative">
        <Outlet />
      </main>
    </div>
  );
}
