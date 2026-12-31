"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Boxes,
  ChevronRight,
  ExternalLink,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Package,
  Percent,
  Settings,
  Star,
  Tags,
  Users,
  X,
} from "lucide-react";
import { useMe, useLogout } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/States";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ListOrdered },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/coupons", label: "Coupons", icon: Percent },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: user, isLoading } = useMe();
  const logout = useLogout();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isLoading) {
      if (!user) router.replace("/account/login?next=/admin");
      else if (user.role !== "ADMIN") router.replace("/account/profile");
    }
  }, [isLoading, user, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen bg-paper">
        <div className="hidden w-60 bg-ink p-5 lg:block">
          <Skeleton className="h-9 w-32 bg-white/10" />
          <Skeleton className="mt-8 h-64 w-full bg-white/10" />
        </div>
        <div className="flex-1 p-8">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="mt-6 h-80 w-full" />
        </div>
      </div>
    );
  }

  if (!user || user.role !== "ADMIN") return null;

  return (
    <div className="min-h-screen bg-[#F3F1EA]">
      {open ? (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-64 bg-ink p-4 text-paper">
            <div className="flex items-center justify-between">
              <Image src="/logo/logo-light.svg" alt="Maharaja Cycle Stores" width={160} height={26} className="h-7 w-auto" />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarNav pathname={pathname} />
          </div>
        </div>
      ) : null}

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col bg-ink p-4 text-paper lg:flex">
        <div className="px-2 py-2">
          <Image src="/logo/logo-light.svg" alt="Maharaja Cycle Stores" width={160} height={26} className="h-7 w-auto" />
          <p className="mt-2 text-[9px] font-bold uppercase tracking-[0.25em] text-lime/70">
            Admin console
          </p>
        </div>
        <SidebarNav pathname={pathname} />
        <div className="mt-auto space-y-1 border-t border-white/10 pt-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-paper/60 hover:bg-white/5 hover:text-paper"
          >
            <ExternalLink className="h-4 w-4" /> View storefront
          </Link>
          <button
            onClick={() => {
              queryClient.setQueryData(["me"], null);
              logout.mutate();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] text-paper/60 hover:bg-white/5 hover:text-paper"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
          <div className="flex items-center gap-2 px-3 py-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lime text-[10px] font-bold text-ink">
              {user.name.charAt(0)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold">{user.name}</p>
              <p className="truncate text-[9px] text-paper/40">{user.email}</p>
            </div>
          </div>
        </div>
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink/10 bg-[#F3F1EA]/90 px-4 backdrop-blur lg:px-8">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setOpen(true)}
              className="rounded-lg p-2 hover:bg-ink/[0.05] lg:hidden"
              aria-label="Open admin menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-1 text-[11px] text-ink-400">
              <span>Admin</span>
              <ChevronRight className="h-3 w-3" />
              <span className="font-semibold text-ink">
                {pathname === "/admin"
                  ? "Overview"
                  : nav.find((item) => item.href !== "/admin" && pathname.startsWith(item.href))?.label ??
                    "Console"}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-ink-500 sm:inline">
              Sample data · development
            </span>
            <Link href="/" className="rounded-full border border-ink/15 px-3 py-1.5 text-[11px] font-semibold">
              Store
            </Link>
          </div>
        </header>
        <main className="p-4 pb-16 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

function SidebarNav({ pathname }: { pathname: string }) {
  return (
    <nav className="mt-6 flex-1 space-y-0.5">
      {nav.map(({ href, label, icon: Icon }) => {
        const active = href === "/admin" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition",
              active ? "bg-lime text-ink" : "text-paper/65 hover:bg-white/5 hover:text-paper",
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
