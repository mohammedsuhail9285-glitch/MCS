"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Mail, Save, ShieldCheck, Users } from "lucide-react";
import { api, apiMessage, apiWithMeta } from "@/lib/api";
import type { ServiceBooking, StoreSettings } from "@/types";
import { formatDate } from "@/lib/utils";
import { PageHeader, AdminTable, thClass, tdClass, AdminBadge } from "@/components/admin/ui";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/States";

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
  status: "NEW" | "READ" | "RESOLVED";
  createdAt: string;
}

interface NewsletterRow {
  id: string;
  email: string;
  isActive: boolean;
  subscribedAt: string;
}

interface AuditRow {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  createdAt: string;
  user: { name: string; email: string } | null;
}

const tabs = [
  { id: "store", label: "Store details" },
  { id: "messages", label: "Messages" },
  { id: "services", label: "Workshop Services" },
  { id: "newsletter", label: "Newsletter" },
  { id: "audit", label: "Audit log" },
] as const;

const emptySettings: StoreSettings = {
  storeName: "Maharaja Cycle Stores",
  supportEmail: "",
  supportPhone: "",
  address: "",
  city: "",
  state: "",
  postalCode: "",
  country: "India",
  gstin: "33AADPH1991A1ZA",
  codMaxOrderValue: "10000",
  freeShippingThreshold: "1499",
  bookingAdvancePercent: "20",
  currency: "INR",
  announcement: "",
  instagram: "",
  facebook: "",
  youtube: "",
};

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("store");
  const [form, setForm] = useState<StoreSettings>(emptySettings);

  const { data: settings, isLoading } = useQuery<StoreSettings>({
    queryKey: ["admin-settings"],
    queryFn: () => api<StoreSettings>("/admin/settings"),
  });

  const { data: messages } = useQuery({
    queryKey: ["admin-messages"],
    queryFn: () => apiWithMeta<ContactMessage[]>("/admin/contact-messages?limit=50"),
    enabled: tab === "messages",
  });

  const { data: serviceBookings } = useQuery({
    queryKey: ["admin-service-bookings"],
    queryFn: () => apiWithMeta<ServiceBooking[]>("/admin/service-bookings?limit=50"),
    enabled: tab === "services",
  });

  const { data: newsletter } = useQuery({
    queryKey: ["admin-newsletter"],
    queryFn: () => apiWithMeta<NewsletterRow[]>("/admin/newsletter?limit=100"),
    enabled: tab === "newsletter",
  });

  const { data: audit } = useQuery({
    queryKey: ["admin-audit"],
    queryFn: () => apiWithMeta<AuditRow[]>("/admin/audit-logs?limit=100"),
    enabled: tab === "audit",
  });

  useEffect(() => {
    if (settings) setForm({ ...emptySettings, ...settings });
  }, [settings]);

  const save = useMutation({
    mutationFn: () => api<StoreSettings>("/admin/settings", { method: "PATCH", body: JSON.stringify(form) }),
    onSuccess: () => {
      toast.success("Settings saved");
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      queryClient.invalidateQueries({ queryKey: ["store-settings"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const updateMessage = useMutation({
    mutationFn: (input: { id: string; status: string }) =>
      api(`/admin/contact-messages/${input.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: input.status }),
      }),
    onSuccess: () => {
      toast.success("Message updated");
      queryClient.invalidateQueries({ queryKey: ["admin-messages"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const updateBooking = useMutation({
    mutationFn: (input: { id: string; status: string }) =>
      api(`/admin/service-bookings/${input.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: input.status }),
      }),
    onSuccess: () => {
      toast.success("Service booking updated");
      queryClient.invalidateQueries({ queryKey: ["admin-service-bookings"] });
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Configuration"
        title="Settings"
        description="Store details shown on the storefront, contact messages, newsletter subscribers and the administrative audit trail."
      />

      <div className="mb-4 flex flex-wrap gap-1 rounded-full border border-ink/10 bg-white p-1">
        {tabs.map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
              tab === item.id ? "bg-ink text-paper" : "text-ink-500 hover:text-ink"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "store" ? (
        isLoading ? (
          <Skeleton className="h-96 rounded-2xl" />
        ) : (
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <div className="rounded-2xl border border-ink/10 bg-white p-5">
              <h2 className="font-display text-lg font-semibold">Store details</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Input label="Store name" value={form.storeName} onChange={(event) => setForm({ ...form, storeName: event.target.value })} />
                <Input label="Support email" type="email" value={form.supportEmail} onChange={(event) => setForm({ ...form, supportEmail: event.target.value })} />
                <Input label="Support phone" value={form.supportPhone} onChange={(event) => setForm({ ...form, supportPhone: event.target.value })} />
                <Select label="Currency" value={form.currency} onChange={(event) => setForm({ ...form, currency: event.target.value })}>
                  <option value="INR">INR — Indian Rupee</option>
                </Select>
                <div className="sm:col-span-2">
                  <Textarea label="Address" rows={2} value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} />
                </div>
                <Input label="City" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} />
                <Input label="State" value={form.state} onChange={(event) => setForm({ ...form, state: event.target.value })} />
                <Input label="Postal code" value={form.postalCode} onChange={(event) => setForm({ ...form, postalCode: event.target.value })} />
                <Input label="Country" value={form.country} onChange={(event) => setForm({ ...form, country: event.target.value })} />
                <Input label="Store GSTIN" value={form.gstin ?? ""} onChange={(event) => setForm({ ...form, gstin: event.target.value.toUpperCase() })} />
                <Input label="COD max order value (₹)" type="number" value={form.codMaxOrderValue ?? "10000"} onChange={(event) => setForm({ ...form, codMaxOrderValue: event.target.value })} />
                <Input label="Free shipping threshold (₹)" type="number" value={form.freeShippingThreshold ?? "1499"} onChange={(event) => setForm({ ...form, freeShippingThreshold: event.target.value })} />
                <Input label="Booking advance (%)" type="number" value={form.bookingAdvancePercent ?? "20"} onChange={(event) => setForm({ ...form, bookingAdvancePercent: event.target.value })} />
                <div className="sm:col-span-2">
                  <Textarea label="Announcement bar text" rows={2} value={form.announcement} onChange={(event) => setForm({ ...form, announcement: event.target.value })} />
                </div>
                <Input label="Instagram URL" value={form.instagram ?? ""} onChange={(event) => setForm({ ...form, instagram: event.target.value })} />
                <Input label="Facebook URL" value={form.facebook ?? ""} onChange={(event) => setForm({ ...form, facebook: event.target.value })} />
                <Input label="YouTube URL" value={form.youtube ?? ""} onChange={(event) => setForm({ ...form, youtube: event.target.value })} />
              </div>
              <Button className="mt-4" onClick={() => save.mutate()} loading={save.isPending}>
                <Save className="h-4 w-4" /> Save settings
              </Button>
            </div>
            <div className="space-y-4">
              <div className="rounded-2xl border border-ink/10 bg-white p-5">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                  <ShieldCheck className="h-4 w-4" /> Security notes
                </h2>
                <ul className="mt-3 space-y-2 text-[11px] leading-relaxed text-ink-500">
                  <li>• Store details configured here are displayed live in the storefront header, footer, and contact page.</li>
                  <li>• Payment keys, JWT secrets and database credentials live only in backend environment variables — never here.</li>
                  <li>• Every administrative mutation is written to the audit log with the acting user.</li>
                  <li>• Create real administrators with <code className="rounded bg-paper px-1">npm run admin:create</code>.</li>
                </ul>
              </div>
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-[11px] leading-relaxed text-amber-900">
                <p className="font-semibold">Before going live</p>
                <p className="mt-1">
                  Rotate development secrets, configure Razorpay live/test keys, Cloudinary and email,
                  then replace all sample products, reviews and policies with real business content.
                </p>
              </div>
            </div>
          </div>
        )
      ) : null}

      {tab === "messages" ? (
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs text-ink-500">
            <Mail className="h-4 w-4" /> {messages?.meta?.total ?? 0} messages received
          </div>
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>From</th>
                <th className={thClass}>Subject</th>
                <th className={thClass}>Message</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Date</th>
                <th className={thClass}>Update</th>
              </tr>
            </thead>
            <tbody>
              {(messages?.data ?? []).map((message) => (
                <tr key={message.id} className="hover:bg-paper/50">
                  <td className={tdClass}>
                    <p className="text-xs font-semibold text-ink">{message.name}</p>
                    <p className="text-[10px] text-ink-400">{message.email}</p>
                    {message.phone ? <p className="text-[10px] text-ink-400">{message.phone}</p> : null}
                  </td>
                  <td className={tdClass}>{message.subject}</td>
                  <td className={`${tdClass} max-w-sm`}>
                    <p className="line-clamp-3 text-[11px]">{message.message}</p>
                  </td>
                  <td className={tdClass}>
                    <AdminBadge tone={message.status === "RESOLVED" ? "success" : message.status === "READ" ? "warning" : "neutral"}>
                      {message.status}
                    </AdminBadge>
                  </td>
                  <td className={tdClass}>{formatDate(message.createdAt, true)}</td>
                  <td className={tdClass}>
                    <select
                      value={message.status}
                      onChange={(event) => updateMessage.mutate({ id: message.id, status: event.target.value })}
                      className="h-8 rounded-lg border border-ink/15 bg-white px-2 text-[11px]"
                    >
                      <option value="NEW">New</option>
                      <option value="READ">Read</option>
                      <option value="RESOLVED">Resolved</option>
                    </select>
                  </td>
                </tr>
              ))}
              {!messages?.data.length ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-ink-400">
                    No contact messages yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </AdminTable>
        </div>
      ) : null}

      {tab === "services" ? (
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs text-ink-500">
            {serviceBookings?.meta?.total ?? 0} workshop service bookings
          </div>
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Bicycle &amp; Service</th>
                <th className={thClass}>Preferred Date</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Update</th>
              </tr>
            </thead>
            <tbody>
              {(serviceBookings?.data ?? []).map((booking) => (
                <tr key={booking.id} className="hover:bg-paper/50">
                  <td className={tdClass}>
                    <p className="text-xs font-semibold text-ink">{booking.name}</p>
                    <p className="text-[10px] text-ink-400">{booking.phone}</p>
                    {booking.email ? <p className="text-[10px] text-ink-400">{booking.email}</p> : null}
                  </td>
                  <td className={tdClass}>
                    <p className="text-xs font-semibold">{booking.serviceType}</p>
                    <p className="text-[11px] text-ink-500">
                      {[booking.bikeBrand, booking.bikeModel].filter(Boolean).join(" ") || "Bicycle"}
                    </p>
                    {booking.notes ? <p className="mt-0.5 text-[10px] text-ink-400">{booking.notes}</p> : null}
                  </td>
                  <td className={tdClass}>{formatDate(booking.preferredDate)}</td>
                  <td className={tdClass}>
                    <AdminBadge tone={booking.status === "COMPLETED" ? "lime" : "neutral"}>
                      {booking.status}
                    </AdminBadge>
                  </td>
                  <td className={tdClass}>
                    <select
                      aria-label="Update service booking status"
                      value={booking.status}
                      onChange={(e) => updateBooking.mutate({ id: booking.id, status: e.target.value })}
                      className="rounded-lg border border-ink/15 bg-white px-2 py-1 text-xs"
                    >
                      <option value="NEW">NEW</option>
                      <option value="CONFIRMED">CONFIRMED</option>
                      <option value="IN_PROGRESS">IN_PROGRESS</option>
                      <option value="COMPLETED">COMPLETED</option>
                      <option value="CANCELLED">CANCELLED</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </AdminTable>
        </div>
      ) : null}

      {tab === "newsletter" ? (
        <div>
          <div className="mb-3 flex items-center gap-2 text-xs text-ink-500">
            <Users className="h-4 w-4" /> {newsletter?.meta?.total ?? 0} subscribers
          </div>
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>Email</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Subscribed</th>
              </tr>
            </thead>
            <tbody>
              {(newsletter?.data ?? []).map((subscriber) => (
                <tr key={subscriber.id} className="hover:bg-paper/50">
                  <td className={tdClass}>{subscriber.email}</td>
                  <td className={tdClass}>
                    <AdminBadge tone={subscriber.isActive ? "success" : "neutral"}>
                      {subscriber.isActive ? "Active" : "Unsubscribed"}
                    </AdminBadge>
                  </td>
                  <td className={tdClass}>{formatDate(subscriber.subscribedAt, true)}</td>
                </tr>
              ))}
              {!newsletter?.data.length ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-sm text-ink-400">
                    No subscribers yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </AdminTable>
        </div>
      ) : null}

      {tab === "audit" ? (
        <div>
          <p className="mb-3 text-[11px] text-ink-500">
            Sensitive administrative actions are recorded automatically. Request bodies are not stored.
          </p>
          <AdminTable>
            <thead>
              <tr>
                <th className={thClass}>When</th>
                <th className={thClass}>Admin</th>
                <th className={thClass}>Action</th>
                <th className={thClass}>Entity</th>
              </tr>
            </thead>
            <tbody>
              {(audit?.data ?? []).map((entry) => (
                <tr key={entry.id} className="hover:bg-paper/50">
                  <td className={tdClass}>{formatDate(entry.createdAt, true)}</td>
                  <td className={tdClass}>
                    <p className="text-xs font-medium">{entry.user?.name ?? "System"}</p>
                    <p className="text-[10px] text-ink-400">{entry.user?.email}</p>
                  </td>
                  <td className={`${tdClass} font-mono text-[10px]`}>{entry.action}</td>
                  <td className={tdClass}>
                    {entry.entity}
                    {entry.entityId ? <span className="block font-mono text-[9px] text-ink-300">{entry.entityId}</span> : null}
                  </td>
                </tr>
              ))}
              {!audit?.data.length ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-sm text-ink-400">
                    No administrative actions recorded yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </AdminTable>
        </div>
      ) : null}
    </div>
  );
}
