"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  Flag,
  LayoutDashboard,
  Menu,
  Settings,
  Timer,
  X,
} from "lucide-react";
import { JarvisCoreIcon } from "@/components/layout/JarvisCoreIcon";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: ReadonlyArray<NavItem> = [
  { href: "/", label: "Quadro", icon: LayoutDashboard },
  { href: "/objetivos", label: "Objetivos", icon: Flag },
  { href: "/painel", label: "Painel", icon: BarChart3 },
  { href: "/foco", label: "Foco", icon: Timer },
  { href: "/configuracoes", label: "Configurações", icon: Settings },
];

function isRouteActive(pathname: string, href: string): boolean {
  if (href === "/") {
    return pathname === "/";
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({
  pathname,
  onNavigate,
}: {
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="flex flex-col gap-6">
        {/* Brand Mark */}
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 px-2 pt-1 rounded-sm group"
        >
          <JarvisCoreIcon size={36} active />
          <div className="flex flex-col">
            <span className="font-headline text-lg font-semibold text-on-surface leading-none tracking-tight">
              JARVIS
            </span>
            <span className="font-mono text-xs text-primary mt-1 leading-none">
              Organizador
            </span>
          </div>
        </Link>

        {/* Primary Nav */}
        <nav aria-label="Navegação principal" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-sm text-sm font-medium transition-colors duration-100 ease-out",
                  active
                    ? "bg-primary/15 text-primary border border-primary/40"
                    : "text-on-surface-variant border border-transparent hover:bg-surface-container-low hover:text-on-surface",
                )}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Profile & Telemetry Status */}
      <div className="pt-4 border-t border-outline-variant flex items-center gap-3 px-1">
        <div className="w-9 h-9 rounded-full bg-primary/15 border border-primary/40 flex items-center justify-center shrink-0">
          <span className="font-mono text-[13px] font-medium text-primary">
            EL
          </span>
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-medium text-on-surface truncate">
            Elias
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full bg-success shrink-0"
              aria-hidden="true"
            />
            <span className="font-mono text-xs text-on-surface-variant">
              HUD Ativo
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface text-on-surface">
      {/* Mobile / Tablet Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 h-14 bg-surface-container-lowest/95 backdrop-blur-sm border-b border-outline-variant px-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <JarvisCoreIcon size={28} active />
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-base font-semibold text-on-surface leading-none">
              JARVIS
            </span>
            <span className="font-mono text-[11px] text-primary leading-none">
              Organizador
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menu de navegação"
          aria-expanded={mobileMenuOpen}
          className="inline-flex items-center justify-center w-9 h-9 rounded-sm bg-surface-container-low border border-outline-variant text-on-surface hover:border-primary/50 transition-colors cursor-pointer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 sticky top-0 h-screen bg-surface-container-lowest border-r border-outline-variant flex-col">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileMenuOpen ? (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setMobileMenuOpen(false);
            }
          }}
        >
          <div
            className="fixed inset-0 bg-scrim/75"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
            className="relative z-10 w-64 max-w-[82vw] h-full bg-surface-container-lowest border-r border-outline-variant flex flex-col"
          >
            <div className="flex items-center justify-end px-4 pt-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu de navegação"
                className="inline-flex items-center justify-center w-8 h-8 rounded-sm bg-surface-container-low border border-outline-variant text-on-surface-variant hover:text-on-surface cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <SidebarContent
                pathname={pathname}
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </div>
          </aside>
        </div>
      ) : null}

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 hud-dot-grid">{children}</main>
    </div>
  );
}
