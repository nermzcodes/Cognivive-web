import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import { Menu } from "lucide-react";

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.add("h-full");
    document.body.classList.add("h-full");
    const root = document.getElementById("root");
    if (root) root.classList.add("h-full");
    return () => {
      document.documentElement.classList.remove("h-full");
      document.body.classList.remove("h-full");
      const r = document.getElementById("root");
      if (r) r.classList.remove("h-full");
    };
  }, []);

  return (
    <div className="min-h-screen text-ink bg-[radial-gradient(900px_circle_at_15%_0%,rgba(167,139,250,0.35),transparent_60%),radial-gradient(900px_circle_at_90%_18%,rgba(244,114,182,0.18),transparent_55%),radial-gradient(900px_circle_at_50%_120%,rgba(99,102,241,0.20),transparent_60%)]">


      <div className="lg:hidden flex items-center px-4 pt-4 pb-2">
        <button
          onClick={() => setMobileOpen(true)}
          className="h-10 w-10 rounded-2xl bg-white/70 backdrop-blur shadow grid place-items-center"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5 text-gray-700" />
        </button>
      </div>


      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}


      <div className={[
        "lg:hidden fixed top-0 left-0 h-full z-50 transition-transform duration-300 p-4",
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      ].join(" ")}>
        <Sidebar onNavigate={() => setMobileOpen(false)} />
      </div>

      <div className="w-full px-4 sm:px-6 lg:px-8 py-8 min-h-[100svh]">
        <div className="mx-auto w-full max-w-[1560px] min-h-[calc(100svh-4rem)]">
          <div className="grid grid-cols-1 lg:grid-cols-[auto_minmax(0,1fr)] gap-6 min-h-[calc(100svh-4rem)] items-stretch">


            <div className="hidden lg:block sticky top-8 self-start">
              <Sidebar />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-6 min-w-0 items-stretch min-h-[calc(100svh-4rem)]">
              <Outlet />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}