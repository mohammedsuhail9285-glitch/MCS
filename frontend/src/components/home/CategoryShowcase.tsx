import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type ShowcaseCard = {
  label: string;
  href: string;
  image: string;
  note?: string;
};

const columnClasses: Record<number, string> = {
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
  6: "lg:grid-cols-6",
};

export function CategoryShowcase({
  title,
  description,
  cards,
  columns = 4,
}: {
  title: string;
  description: React.ReactNode;
  cards: ShowcaseCard[];
  columns?: 4 | 5 | 6;
}) {
  if (!cards.length) return null;

  return (
    <section className="border-t border-black/10 py-10 md:py-14">
      <div className="container-x">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-black uppercase tracking-tight md:text-3xl">{title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-gray-500">{description}</p>
          </div>
          <Link
            href="/products"
            className="group flex items-center gap-1 text-sm font-bold uppercase tracking-wide transition hover:text-ruby"
          >
            View All
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
          </Link>
        </div>

        <div
          className={cn(
            "mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4",
            columnClasses[columns],
          )}
        >
          {cards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="group relative block aspect-[4/3] overflow-hidden rounded-md bg-zinc-900"
            >
              <Image
                src={card.image}
                alt={card.label}
                fill
                sizes="(max-width: 768px) 50vw, (max-width: 1280px) 33vw, 17vw"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
              {card.note ? (
                <span className="absolute left-3 top-3 bg-ruby px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                  {card.note}
                </span>
              ) : null}
              <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 p-3 md:p-4">
                <span className="truncate text-sm font-bold uppercase leading-tight tracking-wide text-white md:text-base">
                  {card.label}
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-black transition group-hover:bg-ruby group-hover:text-white">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
