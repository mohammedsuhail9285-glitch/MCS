"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ProductImage } from "@/types";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, name }: { images: ProductImage[]; name: string }) {
  const [active, setActive] = useState(0);
  const gallery = images.length
    ? images
    : [{ id: "placeholder", url: "/images/categories/city.jpg", altText: name }];
  const current = gallery[Math.min(active, gallery.length - 1)];

  const move = (direction: 1 | -1) => {
    setActive((index) => (index + direction + gallery.length) % gallery.length);
  };

  return (
    <div>
      <div className="group relative aspect-[4/3] overflow-hidden rounded-3xl bg-white">
        <Image
          key={current.id}
          src={current.url}
          alt={current.altText || name}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 55vw"
          className="object-cover"
        />
        {gallery.length > 1 ? (
          <>
            <button
              onClick={() => move(-1)}
              className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 opacity-0 shadow-sm backdrop-blur transition group-hover:opacity-100"
              aria-label="Previous image"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => move(1)}
              className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 opacity-0 shadow-sm backdrop-blur transition group-hover:opacity-100"
              aria-label="Next image"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        ) : null}
        <span className="absolute bottom-3 right-3 rounded-full bg-ink/60 px-2.5 py-1 text-[10px] font-medium text-white backdrop-blur">
          {active + 1} / {gallery.length}
        </span>
      </div>

      {gallery.length > 1 ? (
        <div className="mt-3 grid grid-cols-4 gap-2.5">
          {gallery.map((image, index) => (
            <button
              key={image.id}
              onClick={() => setActive(index)}
              className={cn(
                "relative aspect-[4/3] overflow-hidden rounded-xl border-2 bg-white transition",
                active === index ? "border-ink" : "border-transparent opacity-70 hover:opacity-100",
              )}
              aria-label={`View image ${index + 1}`}
            >
              <Image src={image.url} alt="" fill sizes="120px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
