"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  Activity,
  BarChart3,
  ExternalLink,
  HeartPulse,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { Button } from "@/src/components/ui/button";
import { postApi } from "@/src/lib/api/client";
import { z } from "zod";
import { cn } from "@/src/lib/utils";

const logoutSchema = z.object({ loggedOut: z.boolean() });
const subscribeToHydration = () => () => {};
const getHydrationSnapshot = () => true;
const getServerHydrationSnapshot = () => false;

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/horoscopes", label: "Horoscope Management", icon: Moon },
  { href: "/admin/generation", label: "AI Generation", icon: Sparkles },
  { href: "/admin/panjika", label: "Panjika", icon: HeartPulse },
  { href: "/admin/health", label: "System Health", icon: Activity },
  { href: "/admin/activity", label: "Activity Logs", icon: Activity },
] as const;

function NavList({
  onNavigate,
  cardsLabel,
}: {
  onNavigate?: () => void;
  cardsLabel: string;
}) {
  const pathname = usePathname();
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerHydrationSnapshot,
  );
  const items = [
    ...navItems,
    { href: "/admin/cards", label: cardsLabel, icon: Images },
  ];

  return (
    <nav className="flex flex-col gap-1" aria-label="Admin navigation">
      {items.map((item) => {
        const active =
          hydrated &&
          (item.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(item.href));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
          >
            <Icon size={18} aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarFooter({ email }: { email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      await postApi("/api/admin/logout", logoutSchema, "en", {});
    } catch {
      // Session may already be invalid; still return to login.
    } finally {
      router.replace("/admin/login");
      router.refresh();
    }
  }

  return (
    <div className="mt-auto border-t border-border pt-4">
      <p className="truncate px-3 text-xs text-muted-foreground" title={email}>
        {email}
      </p>
      <div className="mt-2 flex flex-col gap-1">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <ExternalLink size={18} aria-hidden />
          Visit Public Website
        </Link>
        <button
          type="button"
          onClick={logout}
          disabled={busy}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50"
        >
          <LogOut size={18} aria-hidden />
          {busy ? "Signing out…" : "Logout"}
        </button>
      </div>
    </div>
  );
}

export function AdminShell({
  user,
  cardsLabel,
  children,
}: {
  user: { email: string; name: string | null };
  cardsLabel: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-border bg-card px-4 py-6 md:flex">
        <div className="mb-8 px-2">
          <p className="text-lg font-bold tracking-tight text-foreground">
            RashiKotha
          </p>
          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Admin Console
          </p>
        </div>
        <NavList cardsLabel={cardsLabel} />
        <SidebarFooter email={user.email} />
      </aside>

      {open ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-foreground/40"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col border-r border-border bg-card px-4 py-6">
            <div className="mb-6 flex items-center justify-between px-2">
              <div>
                <p className="text-lg font-bold text-foreground">RashiKotha</p>
                <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                  Admin Console
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close navigation"
                onClick={() => setOpen(false)}
              >
                <X size={18} />
              </Button>
            </div>
            <NavList
              cardsLabel={cardsLabel}
              onNavigate={() => setOpen(false)}
            />
            <SidebarFooter email={user.email} />
          </aside>
        </div>
      ) : null}

      <div className="md:pl-60">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur md:hidden">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Open navigation"
            onClick={() => setOpen(true)}
          >
            <Menu size={18} />
          </Button>
          <p className="text-sm font-semibold text-foreground">
            RashiKotha Admin
          </p>
        </header>
        <main className="mx-auto w-full max-w-6xl px-4 py-6 md:px-8 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
