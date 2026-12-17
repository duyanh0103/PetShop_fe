import { NavLink, matchPath, useLocation } from "react-router-dom";

import logoSmall from "@/assets/brand/logo-128.webp";
import { BRAND_NAME } from "@/components/brand/BrandLogo";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { sidebarMenu } from "@/data/menu";
import useRemoteData from "@/hooks/useRemoteData";
import { cn } from "@/lib/utils";
import adminService from "@/services/adminService";
import useAuthStore from "@/store/authStore";

const ORDERS_PATH = "/admin/orders";

// Spec: design "Cục Meow — Thiết kế website", artboard AdminNavStates.
export default function Sidebar({ isCollapsed = false, isDrawer = false, onNavigate }) {
  const currentUserRole = useAuthStore((state) => state.user?.role);
  const { pathname } = useLocation();

  // shortcut: pending count loads once when the admin layout mounts, not live; poll if staff need it fresh.
  const { data: summary } = useRemoteData("sidebar-pending-orders", () =>
    adminService.getDashboardSummary()
  );
  const newOrders = summary?.ordersByStatus?.PENDING ?? 0;

  const filteredMenu = sidebarMenu.filter((item) => {
    if (!item.roles) return true;
    return item.roles.includes(currentUserRole);
  });

  const groupedMenu = filteredMenu.reduce((acc, item) => {
    const group = item.group || "OTHER";
    if (!acc[group]) acc[group] = [];
    acc[group].push(item);
    return acc;
  }, {});

  const renderItem = (item) => {
    const Icon = item.icon;
    const badge = item.path === ORDERS_PATH && newOrders > 0 ? newOrders : null;
    const status = item.soon ? "Sắp có" : badge ? `${badge} đơn mới` : null;
    const hasDot = Boolean(item.soon || badge);
    const end = item.path === "/admin/dashboard";
    // Computed here, not via NavLink's className function: Radix Slot (TooltipTrigger asChild) stringifies functions.
    const isActive = Boolean(matchPath({ path: item.path, end }, pathname));

    const link = (
      <NavLink
        to={item.path}
        end={end}
        onClick={onNavigate}
        aria-label={status && badge ? `${item.title}, ${status}` : item.title}
        className={cn(
          "group relative flex items-center rounded-xl text-[15px] font-bold text-sidebar-foreground transition-colors hover:bg-accent",
          isCollapsed ? "mx-auto min-h-11 w-12 justify-center p-0" : "gap-3 px-3",
          !isCollapsed && (isDrawer ? "min-h-[46px]" : "min-h-[42px]"),
          item.soon && "opacity-70",
          isActive && "bg-sidebar-accent text-sidebar-accent-foreground hover:bg-sidebar-accent"
        )}
      >
        {Icon && <Icon size={20} className="shrink-0" />}

        {isCollapsed ? (
          hasDot && (
            <span
              aria-hidden="true"
              className="absolute right-[7px] top-[7px] size-2 rounded-full border-[1.5px] border-white bg-highlight group-hover:opacity-0"
            />
          )
        ) : (
          <>
            <span className="truncate">{item.title}</span>
            {item.soon && (
              <span className="ml-auto text-[11px] font-bold text-muted-foreground">Sắp có</span>
            )}
            {badge && (
              <span className="ml-auto rounded-full bg-highlight px-[7px] py-px text-[11px] font-bold text-[#13306E]">
                {badge}
              </span>
            )}
          </>
        )}
      </NavLink>
    );

    if (!isCollapsed) return <div key={item.path}>{link}</div>;

    return (
      <Tooltip key={item.path}>
        <TooltipTrigger asChild>{link}</TooltipTrigger>
        <TooltipContent
          side="right"
          sideOffset={12}
          className="pointer-events-none z-30 whitespace-nowrap rounded-[10px] border-0 bg-[#13306E] px-3 py-[7px] text-[13px] font-bold text-white shadow-[0_8px_24px_rgba(19,48,110,.25)] dark:bg-[#FFD54A] dark:text-[#13306E]"
        >
          {status ? `${item.title} · ${status}` : item.title}
        </TooltipContent>
      </Tooltip>
    );
  };

  return (
    <aside
      aria-label="Điều hướng quản trị"
      className="flex h-full w-full flex-col overflow-y-auto bg-sidebar px-3 py-3.5 custom-scroll"
    >
      <NavLink
        to="/admin/dashboard"
        onClick={onNavigate}
        className={cn(
          "flex shrink-0 items-center gap-2 pb-2.5 pt-1",
          isCollapsed ? "justify-center" : "px-1.5"
        )}
      >
        <img src={logoSmall} alt={BRAND_NAME} width={40} height={40} className="size-10 shrink-0 object-contain" />
        {!isCollapsed && (
          <span className="truncate font-heading text-[22px] font-extrabold text-sidebar-primary">
            {BRAND_NAME}
          </span>
        )}
      </NavLink>

      <TooltipProvider delayDuration={0}>
        <nav className="flex flex-col gap-0.5">
          {Object.entries(groupedMenu).map(([group, items]) => (
            <div key={group} className="flex flex-col gap-0.5">
              {isCollapsed ? (
                <div aria-hidden="true" className="mx-2 my-2.5 h-[1.5px] bg-[#E1ECF9] dark:bg-sidebar-border" />
              ) : (
                <p className="px-3 pb-1.5 pt-3.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-muted-foreground">
                  {group}
                </p>
              )}
              {items.map(renderItem)}
            </div>
          ))}
        </nav>
      </TooltipProvider>
    </aside>
  );
}
