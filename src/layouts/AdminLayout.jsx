import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";

import Header from "@/components/layout/header/Header";
import Sidebar from "@/components/layout/sidebar/Sidebar";
import { cn } from "@/lib/utils";

// Design AdminNavStates: below 900px the sidebar becomes a drawer.
const MOBILE_QUERY = "(max-width: 899px)";

export default function AdminLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE_QUERY).matches);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const handleChange = (event) => {
      setIsMobile(event.matches);
      setIsDrawerOpen(false);
    };

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  useEffect(() => {
    if (!isDrawerOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsDrawerOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDrawerOpen]);

  const toggleSidebar = () => {
    if (isMobile) setIsDrawerOpen((prev) => !prev);
    else setIsSidebarCollapsed((prev) => !prev);
  };

  const closeDrawer = () => setIsDrawerOpen(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {isMobile ? (
        <>
          <div
            aria-hidden="true"
            onClick={closeDrawer}
            className={cn(
              "fixed inset-0 z-40 bg-[rgba(19,48,110,.45)] transition-opacity duration-200",
              isDrawerOpen ? "opacity-100" : "pointer-events-none opacity-0"
            )}
          />
          <div
            id="admin-sidebar"
            inert={!isDrawerOpen}
            className={cn(
              "fixed inset-y-0 left-0 z-50 w-[288px] shadow-[12px_0_40px_rgba(19,48,110,.25)] transition-transform duration-200 ease-[ease]",
              isDrawerOpen ? "translate-x-0" : "-translate-x-full shadow-none"
            )}
          >
            <Sidebar isDrawer onNavigate={closeDrawer} />
          </div>
        </>
      ) : (
        <div
          id="admin-sidebar"
          className={cn(
            "relative z-10 shrink-0 border-r-[1.5px] border-sidebar-border transition-[width] duration-200 ease-[ease]",
            isSidebarCollapsed ? "w-[72px]" : "w-[248px]"
          )}
        >
          <Sidebar isCollapsed={isSidebarCollapsed} />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onToggleSidebar={toggleSidebar}
          isSidebarOpen={isMobile ? isDrawerOpen : !isSidebarCollapsed}
        />

        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
