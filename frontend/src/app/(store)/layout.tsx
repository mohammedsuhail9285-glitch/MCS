import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { serverFetch } from "@/lib/server";
import type { StoreSettings } from "@/types";

export const revalidate = 120;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await serverFetch<Record<string, string>>("/store/public", 120);
  const store = settings as unknown as Partial<StoreSettings> | null;
  const announcement =
    store?.announcement || "Riding With India Since 2006 · Free shipping over ₹1,499 · 30-day easy returns";

  return (
    <div className="flex min-h-screen flex-col">
      <Header announcement={announcement} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer settings={store} />
    </div>
  );
}
