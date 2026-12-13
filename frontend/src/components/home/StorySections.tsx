import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bike, RotateCcw, ShieldCheck, Truck } from "lucide-react";

const values = [
  {
    icon: Bike,
    title: "Built by riders",
    text: "Every bicycle is assembled, torqued and safety-checked in our workshop before dispatch.",
  },
  {
    icon: Truck,
    title: "Delivered ready",
    text: "Free standard shipping over ₹4,999. Express options available at checkout.",
  },
  {
    icon: RotateCcw,
    title: "30-day returns",
    text: "Ride it, live with it. If it is not right, return it within 30 days in original condition.",
  },
  {
    icon: ShieldCheck,
    title: "Secure payments",
    text: "Razorpay UPI and card payments, verified server-side. Cash on Delivery also available.",
  },
];

export function ValueProps() {
  return (
    <section className="section">
      <div className="container-x">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_1.4fr] lg:items-center">
          <div>
            <p className="eyebrow">Why Cadence</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              A shop that treats a bicycle like a bicycle.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-ink-500">
              No warehouses pretending to be bike shops. We build, tune and stand behind every
              bicycle we sell — and we are here long after the box is opened.
            </p>
            <Link href="/about" className="btn-outline mt-6">
              Our story <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {values.map(({ icon: Icon, title, text }, index) => (
              <div
                key={title}
                className={`rounded-3xl border border-ink/10 p-5 ${
                  index === 0 ? "bg-ink text-paper" : "bg-white"
                }`}
              >
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-full ${
                    index === 0 ? "bg-lime text-ink" : "bg-paper text-ink"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-base font-semibold">{title}</h3>
                <p className={`mt-1.5 text-xs leading-relaxed ${index === 0 ? "text-paper/60" : "text-ink-500"}`}>
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function EditorialSection() {
  return (
    <section className="bg-ink text-paper">
      <div className="grid lg:grid-cols-2">
        <div className="relative min-h-[340px] lg:min-h-[560px]">
          <Image
            src="/images/banners/workshop.jpg"
            alt="Mechanic working on a bicycle in the Cadence workshop"
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-ink/20 lg:bg-gradient-to-r lg:from-transparent lg:to-ink/40" />
        </div>
        <div className="flex items-center px-6 py-14 sm:px-12 lg:px-16">
          <div className="max-w-lg">
            <p className="eyebrow !text-lime">The workshop</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-paper sm:text-4xl">
              Built, not boxed.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-paper/65">
              A bicycle is only as good as its build. Our mechanics check wheel tension, gear
              indexing, brake alignment and torque every single time — whether you choose a
              first kids&apos; bike or a carbon race machine.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-paper/65">
              Need a fit, a service or honest advice? Walk in, call, or email. A real rider will
              answer.
            </p>
            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
              {[
                { value: "12", label: "point safety check" },
                { value: "30", label: "day returns" },
                { value: "4.8", label: "sample rating" },
              ].map((stat) => (
                <div key={stat.label}>
                  <p className="font-display text-3xl font-semibold text-lime">{stat.value}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.14em] text-paper/45">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
            <Link href="/contact" className="btn mt-8 h-11 rounded-full bg-paper px-6 text-sm text-ink hover:bg-white">
              Talk to the shop <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
