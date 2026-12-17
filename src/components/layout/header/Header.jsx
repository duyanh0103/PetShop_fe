import { Bell, Menu } from "lucide-react";
import { useLocation } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { sidebarMenu } from "@/data/menu";

import ThemeToggle from "./ThemeToggle";
import UserMenu from "./UserMenu";

export default function Header({ onToggleSidebar, isSidebarOpen }) {
  const { pathname } = useLocation();

  const currentMenu = sidebarMenu.find(
    (item) => pathname === item.path || pathname.startsWith(`${item.path}/`)
  );

  const pageTitle = currentMenu?.title || "PetShop";

  return (
    <header className="flex h-16 items-center justify-between border-b bg-background px-6">
      {/* Left */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label="Thu gọn hoặc mở rộng menu"
          aria-controls="admin-sidebar"
          aria-expanded={isSidebarOpen}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-sidebar-foreground transition-colors hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-ring"
        >
          <Menu size={22} />
        </button>

        <h1 className="text-xl font-semibold">{pageTitle}</h1>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        <ThemeToggle />

        <Button variant="ghost" size="icon">
          <Bell className="h-5 w-5" />
        </Button>

        <UserMenu />
      </div>
    </header>
  );
}