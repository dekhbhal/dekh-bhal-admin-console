import {
  Activity,
  BadgeCheck,
  BadgePercent,
  BookOpenCheck,
  CalendarClock,
  CircleDollarSign,
  ClipboardCheck,
  LayoutDashboard,
  ScrollText,
  Siren,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  "/": LayoutDashboard,
  "/verification": ClipboardCheck,
  "/specialists": BadgeCheck,
  "/users": Users,
  "/bookings": CalendarClock,
  "/incidents": Siren,
  "/finance": CircleDollarSign,
  "/catalog": BookOpenCheck,
  "/offers": BadgePercent,
  "/approvals": ShieldCheck,
  "/staff": Activity,
  "/audit": ScrollText,
};

export function navIcon(href: string): LucideIcon {
  return ICONS[href] ?? LayoutDashboard;
}
