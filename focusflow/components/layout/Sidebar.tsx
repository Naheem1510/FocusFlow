"use client";

import { useState } from "react";
import {
  LayoutDashboard,
  FileText,
  CheckSquare,
  Calendar,
  Timer,
  Activity,
  Receipt,
  Settings,
  LifeBuoy,
  Plus,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Logo } from "@/components/Logo";
import { useAppStore, type SurfaceScreen } from "@/store/useAppStore";
import { useNotesStore } from "@/store/useNotesStore";
import { useTasksStore } from "@/store/useTasksStore";
import { useSettingsStore } from "@/store/useSettingsStore";
import { cn } from "@/lib/cn";
import { useDismiss } from "@/hooks/useDismiss";
import { SPRING } from "@/lib/motion";

const NAV: { id: SurfaceScreen; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "notes", label: "Notes", icon: FileText },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "calendar", label: "Calendar", icon: Calendar },
  { id: "focus", label: "Focus", icon: Timer },
  { id: "habits", label: "Habits", icon: Activity },
  { id: "expenses", label: "Expenses", icon: Receipt },
];

const FOOTER_NAV: { id: SurfaceScreen; label: string; icon: typeof Settings }[] = [
  { id: "settings", label: "Settings", icon: Settings },
  { id: "support", label: "Support", icon: LifeBuoy },
];

/** Shared nav body used by both the desktop sidebar and the mobile drawer. */
/**
 * `glide` animates the active pill between rows (shared layoutId). The mobile
 * drawer turns it off: a layout animation running while the drawer exits kept
 * AnimatePresence from ever removing it, leaving an invisible layer over the app.
 */
export function SidebarContent({ onNavigate, glide = true }: { onNavigate?: () => void; glide?: boolean }) {
  const activeScreen = useAppStore((s) => s.activeScreen);
  const isVaultActive = useAppStore((s) => s.isVaultActive);
  const setScreen = useAppStore((s) => s.setScreen);
  const createNote = useNotesStore((s) => s.createNote);
  const createTask = useTasksStore((s) => s.createTask);
  const { profileName } = useSettingsStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useDismiss<HTMLDivElement>(menuOpen, () => setMenuOpen(false));

  const go = (id: SurfaceScreen) => {
    setScreen(id);
    onNavigate?.();
  };

  const quickActions = [
    { label: "Note", icon: FileText, run: () => { createNote(); go("notes"); } },
    { label: "Task", icon: CheckSquare, run: () => { createTask({ title: "New task", column: "todo" }); go("tasks"); } },
    { label: "Event", icon: Calendar, run: () => go("calendar") },
    { label: "Habit", icon: Activity, run: () => go("habits") },
    { label: "Scan Receipt", icon: Receipt, run: () => go("expenses") },
  ];

  return (
    <>
      <div className="mb-6 px-2 pt-1">
        <Logo />
      </div>

      <div className="mb-5 flex items-center gap-3 rounded-[16px] px-2 py-2">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-background-tertiary ring-1 ring-inset ring-border-ash">
          <span className="text-sm font-medium text-text-parchment">
            {(profileName || "You").charAt(0).toUpperCase()}
          </span>
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-text-parchment">
            {profileName || "Set your name"}
          </div>
          
        </div>
      </div>

      <div ref={menuRef} className="relative mb-6">
        <button
          onClick={() => setMenuOpen((o) => !o)}
          aria-expanded={menuOpen}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-accent-primary px-4 py-2.5 text-sm font-semibold text-on-accent shadow-lg transition-colors hover:bg-accent-hover"
        >
          <motion.span animate={{ rotate: menuOpen ? 45 : 0 }} transition={SPRING} className="grid">
            <Plus size={18} strokeWidth={2.25} />
          </motion.span>
          New
        </button>
        <AnimatePresence>
          {menuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.12 } }}
                transition={SPRING}
                style={{ transformOrigin: "top center" }}
                className="glass absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-[18px] p-1.5"
              >
                {quickActions.map(({ label, icon: Icon, run }) => (
                  <button
                    key={label}
                    onClick={() => { run(); setMenuOpen(false); }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-text-parchment transition-colors hover:bg-background-tertiary"
                  >
                    <Icon size={16} strokeWidth={1.75} className="text-text-stone" /> {label}
                  </button>
                ))}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      <div className="custom-scrollbar -mx-1 flex-1 space-y-0.5 overflow-y-auto px-1">
        {NAV.map(({ id, label, icon: Icon }) => (
          <NavItem key={id} label={label} icon={Icon} glide={glide} active={!isVaultActive && activeScreen === id} onClick={() => go(id)} />
        ))}
      </div>

      <div className="mt-auto space-y-0.5 border-t border-border-ash pt-3">
        {FOOTER_NAV.map(({ id, label, icon: Icon }) => (
          <NavItem key={id} label={label} icon={Icon} glide={glide} active={!isVaultActive && activeScreen === id} onClick={() => go(id)} />
        ))}
      </div>
    </>
  );
}

/** One nav row. The active row's tinted pill glides between items (shared layoutId). */
function NavItem({
  label,
  icon: Icon,
  active,
  glide,
  onClick,
}: {
  label: string;
  icon: typeof LayoutDashboard;
  active: boolean;
  glide: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "relative flex w-full items-center gap-3 rounded-[16px] px-3 py-2 text-[15px] transition-colors",
        active ? "text-text-parchment" : "text-text-bone hover:bg-background-tertiary hover:text-text-parchment",
      )}
    >
      {active &&
        (glide ? (
          <motion.span
            layoutId="nav-active"
            transition={SPRING}
            className="absolute inset-0 rounded-[16px] bg-accent-soft"
          />
        ) : (
          <span className="absolute inset-0 rounded-[16px] bg-accent-soft" />
        ))}
      <Icon size={18} strokeWidth={1.75} className={cn("relative", active ? "text-accent-primary" : "text-text-stone")} />
      <span className={cn("relative", active && "font-medium")}>{label}</span>
    </button>
  );
}

export function Sidebar() {
  return (
    <nav className="glass glass-static fixed bottom-3 left-3 top-3 z-40 hidden w-[248px] flex-col rounded-[28px] px-3 py-4 md:flex">
      <SidebarContent />
    </nav>
  );
}
