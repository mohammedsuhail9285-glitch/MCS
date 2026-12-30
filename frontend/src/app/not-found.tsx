import Link from "next/link";
import Image from "next/image";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-6 text-center">
      <Image src="/logo/logo.svg" alt="Maharaja Cycle Stores" width={180} height={30} className="h-9 w-auto" />
      <p className="mt-10 font-display text-7xl font-semibold tracking-tighter text-ink/10">404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">Wrong turn.</h1>
      <p className="mt-2 max-w-sm text-sm text-ink-500">
        This page has taken a different route. Let&apos;s get you back to the good stuff.
      </p>
      <div className="mt-6 flex gap-2">
        <Link href="/" className="btn-primary">
          Back home
        </Link>
        <Link href="/products" className="btn-outline">
          Shop bicycles
        </Link>
      </div>
    </div>
  );
}
