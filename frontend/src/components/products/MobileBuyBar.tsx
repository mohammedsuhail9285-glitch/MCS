"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { formatINR } from "@/lib/utils";

export function MobileBuyBar({ productName, price }: { productName: string; price: number }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const buyPanel = document.getElementById("buy");
      const pastPanel = buyPanel ? buyPanel.getBoundingClientRect().bottom < 0 : window.scrollY > 700;
      setVisible(pastPanel);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-paper/95 p-3 backdrop-blur transition-transform duration-300 lg:hidden ${
        visible ? "translate-y-0" : "translate-y-full"
      }`}
      aria-hidden={!visible}
    >
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold">{productName}</p>
          <p className="text-sm font-bold">{formatINR(price)}</p>
        </div>
        <Link
          href="#buy"
          className="flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-xs font-semibold text-paper"
        >
          Choose options <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
