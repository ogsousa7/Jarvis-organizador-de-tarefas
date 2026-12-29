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
import { JarvisAvatar } from "@/components/layout/JarvisAvatar";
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
      <div className="flex flex-col gap-7">
        {/* Brand Mark */}
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 px-2 pt-1.5 rounded-[10px] group"
        >
          <JarvisAvatar size={40} />
          <div className="flex flex-col">
            <span className="font-headline text-[17px] font-semibold text-on-surface leading-none tracking-tight">
              JARVIS
            </span>
            <span className="text-xs text-on-surface-variant mt-1 leading-none">
              Organizador
            </span>
          </div>
        </Link>

        {/* Primary Nav — macOS Sidebar List */}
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
                  "flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[14px] transition-all duration-150",
                  active
                    ? "bg-white/[0.11] text-on-surface font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    : "text-on-surface-variant font-medium hover:bg-white/[0.06] hover:text-on-surface",
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0 transition-colors",
                    active ? "text-primary" : "text-outline",
                  )}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      {/* User Profile & Status */}
      <div className="pt-4 border-t border-separator flex items-center gap-3 px-2">
        <div className="w-9 h-9 rounded-full bg-white/[0.08] border border-white/[0.12] flex items-center justify-center shrink-0">
          <span className="text-xs font-semibold text-on-surface tracking-tight">
            EL
          </span>
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-medium text-on-surface truncate leading-snug">
            Elias
          </span>
          <div className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full bg-success shrink-0"
              aria-hidden="true"
            />
            <span className="text-xs text-on-surface-variant leading-none">
              JARVIS pronto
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
    <div className="min-h-screen flex flex-col lg:flex-row text-on-surface">
      {/* Mobile / Tablet Liquid Glass Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 h-14 liquid-glass-sidebar border-b border-separator px-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <JarvisAvatar size={32} />
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-base font-semibold text-on-surface leading-none tracking-tight">
              JARVIS
            </span>
            <span className="text-xs text-on-surface-variant leading-none">
              Organizador
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Abrir menu de navegação"
          aria-expanded={mobileMenuOpen}
          className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/[0.08] border border-white/[0.12] text-on-surface hover:bg-white/[0.14] transition-colors cursor-pointer"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </header>

      {/* Desktop Persistent Liquid Glass Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 sticky top-0 h-screen liquid-glass-sidebar border-r border-separator flex-col">
        <SidebarContent pathname={pathname} />
      </aside>

      {/* Mobile / Tablet Slide-over Liquid Glass Drawer */}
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
            className="fixed inset-0 bg-black/60 backdrop-blur-[4px]"
            aria-hidden="true"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu de navegação"
            className="relative z-10 w-68 max-w-[82vw] h-full liquid-glass-sidebar border-r border-separator flex flex-col"
          >
            <div className="flex items-center justify-end px-4 pt-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu de navegação"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-white/[0.08] text-on-surface-variant hover:bg-white/[0.14] hover:text-on-surface transition-colors cursor-pointer"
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

      {/* Main Content Layer — Calm macOS Dark Mode */}
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
