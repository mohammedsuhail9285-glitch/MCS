"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Package,
  UserRound,
} from "lucide-react";
import { useMe, useLogout } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/States";
import { cn } from "@/lib/utils";

const authPaths = ["/account/login", "/account/register", "/account/forgot-password", "/account/reset-password"];

const links = [
  { href: "/account/profile", label: "Profile", icon: UserRound },
  { href: "/account/orders", label: "Orders", icon: Package },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/wishlist", label: "Wishlist", icon: Heart },
];

export function AccountShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const isAuthPage = authPaths.includes(pathname);
  const { data: user, isLoading } = useMe();
  const logout = useLogout();

  useEffect(() => {
    if (!isAuthPage && !isLoading && !user) {
      router.replace(`/account/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthPage, isLoading, user, router, pathname]);

  if (isAuthPage) return <>{children}</>;

  if (isLoading) {
    return (
      <div className="container-x grid gap-6 py-12 lg:grid-cols-[220px_1fr]">
        <Skeleton className="h-64 rounded-2xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="container-x py-8 lg:py-12">
      <div className="grid items-start gap-6 lg:grid-cols-[230px_1fr]">
        <aside className="lg:sticky lg:top-24">
          <div className="rounded-2xl border border-ink/10 bg-white p-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-sm font-bold text-lime">
                {user.name.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{user.name}</p>
                <p className="truncate text-[11px] text-ink-400">{user.email}</p>
              </div>
            </div>
            <nav className="mt-4 space-y-0.5">
              {links.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition",
                    pathname === href || pathname.startsWith(`${href}/`)
                      ? "bg-ink text-paper"
                      : "text-ink-600 hover:bg-ink/[0.05]",
                  )}
                >
                  <Icon className="h-4 w-4" /> {label}
                </Link>
              ))}
              {user.role === "ADMIN" ? (
                <Link
                  href="/admin"
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-600 transition hover:bg-ink/[0.05]"
                >
                  <LayoutDashboard className="h-4 w-4" /> Admin dashboard
                </Link>
              ) : null}
              <button
                onClick={() => {
                  queryClient.setQueryData(["me"], null);
                  logout.mutate();
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-ink-400 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </nav>
          </div>
          <p className="mt-3 px-2 text-[10px] leading-relaxed text-ink-400">
            Need help with an order? Email {user.email ? "our support team" : "us"} from the contact
            page — we reply within one working day.
          </p>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
