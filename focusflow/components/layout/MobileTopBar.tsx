"use client";

import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard, FileText, CheckSquare, Calendar, Grid2x2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Logo } from "@/components/Logo";
import { SidebarContent } from "./Sidebar";
import { useAppStore, type SurfaceScreen } from "@/store/useAppStore";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/cn";

const OPEN_MENU = "ff:open-menu";

/** Mobile chrome: a glass top bar plus the slide-in drawer with the full nav. */
export function MobileTopBar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_MENU, onOpen);
    return () => window.removeEventListener(OPEN_MENU, onOpen);
  }, []);

  return (
    <>
      <header className="glass fixed inset-x-0 top-0 z-50 flex items-center justify-between rounded-none border-x-0 border-t-0 px-3 pb-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] md:hidden">
        <button
          onClick={() => setOpen(true)}
          aria-label="Open menu"
          className="grid h-10 w-10 place-items-center rounded-full text-text-parchment hover:bg-background-tertiary"
        >
          <Menu size={22} strokeWidth={1.9} />
        </button>
        <Logo />
        <span className="w-10" />
      </header>

      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-[55] md:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              className="scrim absolute inset-0"
            />
            <motion.nav
              initial={{ x: "-108%" }}
              animate={{ x: 0 }}
              exit={{ x: "-108%" }}
              transition={SPRING}
              // Swipe left to close. A pan gesture, not `drag`: drag pins x, and
              // the pinned value stopped the exit animation from ever finishing,
              // leaving an invisible full-screen layer that swallowed every tap.
              onPanEnd={(_, info) => {
                if (info.offset.x < -70 || info.velocity.x < -400) setOpen(false);
              }}
              style={{ touchAction: "pan-y" }}
              className="glass absolute bottom-2 left-2 top-2 flex w-[284px] max-w-[86vw] flex-col rounded-[28px] px-3 pb-4 pt-[max(1rem,env(safe-area-inset-top))]"
            >
              <button
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="absolute right-3 top-[max(0.75rem,env(safe-area-inset-top))] z-10 grid h-9 w-9 place-items-center rounded-full text-text-bone hover:bg-background-tertiary hover:text-text-parchment"
              >
                <X size={18} />
              </button>
              <SidebarContent onNavigate={() => setOpen(false)} glide={false} />
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

const TABS: { id: SurfaceScreen; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Home", icon: LayoutDashboard },
  { id: "notes", label: "Notes", icon: FileText },
  { id: "tasks", label: "Tasks", icon: CheckSquare },
  { id: "calendar", label: "Calendar", icon: Calendar },
];

/** Floating glass tab bar (iOS style); "More" opens the full drawer. */
export function MobileTabBar() {
  const activeScreen = useAppStore((s) => s.activeScreen);
  const setScreen = useAppStore((s) => s.setScreen);
  const inTabs = TABS.some((t) => t.id === activeScreen);

  return (
    <>
    {/* Scroll edge: content fades out beneath the floating bar instead of colliding with it. */}
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 h-28 bg-gradient-to-t from-background-primary/80 via-background-primary/40 to-transparent md:hidden"
    />
    <nav
      aria-label="Primary"
      className="glass fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex items-center justify-between rounded-full p-1.5 md:hidden"
    >
      {TABS.map(({ id, label, icon: Icon }) => {
        const on = activeScreen === id;
        return (
          <TabButton key={id} label={label} on={on} onClick={() => setScreen(id)}>
            <Icon size={20} strokeWidth={on ? 2 : 1.75} />
          </TabButton>
        );
      })}
      <TabButton label="More" on={!inTabs} onClick={() => window.dispatchEvent(new Event(OPEN_MENU))}>
        <Grid2x2 size={20} strokeWidth={!inTabs ? 2 : 1.75} />
      </TabButton>
    </nav>
    </>
  );
}

function TabButton({
  label,
  on,
  onClick,
  children,
}: {
  label: string;
  on: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-current={on ? "page" : undefined}
      className={cn(
        "relative flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[10px] font-medium transition-colors",
        on ? "text-accent-primary" : "text-text-bone",
      )}
    >
      {on && (
        <motion.span
          layoutId="tab-active"
          transition={SPRING}
          className="absolute inset-0 rounded-full bg-accent-soft"
        />
      )}
      <span className="relative">{children}</span>
      <span className="relative">{label}</span>
    </button>
  );
}
