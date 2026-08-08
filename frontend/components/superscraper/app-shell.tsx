import {
  AlertTriangle,
  BookOpen,
  Database,
  Eye,
  ListChecks,
  Play,
  Search,
  SearchCode,
  Settings,
  WalletCards,
  Bell,
  Plus,
} from "lucide-react";
import Link from "next/link";
import type { ChangeEvent } from "react";

import { cn } from "@/lib/utils";

const navItems = [
  { href: "/", label: "Run", icon: Play },
  { href: "/sources", label: "Sources", icon: Database },
  { href: "/studio", label: "Recipes", icon: ListChecks },
  { href: "/watches", label: "Watches", icon: Eye },
  { href: "/research", label: "Research", icon: SearchCode },
  { href: "/evidence", label: "Evidence", icon: BookOpen },
  { href: "/failures", label: "Failures", icon: AlertTriangle },
];

type AppShellProps = {
  active: "Run" | "Sources" | "Recipes" | "Watches" | "Research" | "Evidence" | "Failures" | "Settings";
  title: string;
  searchPlaceholder: string;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  children: React.ReactNode;
};

export function AppShell({ active, title, searchPlaceholder, searchValue, onSearchChange, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed left-0 top-0 z-20 flex h-full w-64 flex-col gap-3 border-r border-outline-variant bg-surface py-4">
        <div className="px-4">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            <span className="text-base font-bold">SuperScraper</span>
          </div>
          <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">v0.1.0-dev</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.label === active;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded px-3 py-2 text-sm transition-colors",
                  isActive
                    ? "border-r-4 border-primary bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-surface-container-low hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/settings"
            className="mt-auto flex items-center gap-3 rounded px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-surface-container-low hover:text-foreground"
          >
            <Settings className="h-4 w-4" />
            Settings
          </Link>
        </nav>
        <div className="border-t border-outline-variant px-4 pt-4">
          <Link
            href="/"
            className="inline-flex h-8 w-full items-center justify-center gap-2 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <Plus className="h-4 w-4" />
            New Extraction
          </Link>
        </div>
      </aside>

      <header className="fixed left-64 right-0 top-0 z-10 flex h-14 items-center justify-between border-b border-outline-variant bg-surface px-4">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold">{title}</h1>
          <div className="relative w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="h-9 w-full rounded-full border-0 bg-surface-container pl-9 pr-4 text-sm outline-none ring-0 focus:ring-2 focus:ring-primary/40"
              placeholder={searchPlaceholder}
              {...(onSearchChange
                ? {
                    value: searchValue ?? "",
                    onChange: (event: ChangeEvent<HTMLInputElement>) => onSearchChange(event.target.value),
                  }
                : {})}
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="rounded-full border border-secondary/20 bg-secondary-container px-3 py-1 text-xs font-bold text-secondary">
            Production
          </span>
          <Link
            href="/settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-surface-container-low"
            aria-label="Usage"
          >
            <WalletCards className="h-4 w-4" />
          </Link>
          <Link
            href="/failures"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md hover:bg-surface-container-low"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
          </Link>
          <div className="h-8 w-8 rounded-full border border-outline-variant bg-surface-container" />
        </div>
      </header>

      <main className="ml-64 mt-14 h-[calc(100vh-3.5rem)] overflow-hidden">{children}</main>
    </div>
  );
}
