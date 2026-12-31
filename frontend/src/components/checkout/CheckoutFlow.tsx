"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Loader2,
  MapPin,
  PackageCheck,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";
import type { Address, Cart, Order, PaymentConfig, User } from "@/types";
import { api, apiMessage } from "@/lib/api";
import { formatINR } from "@/lib/utils";
import { addressSchema, type AddressValues } from "@/lib/validators";
import { useMe } from "@/hooks/useAuth";
import { useMounted } from "@/hooks/useMounted";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/States";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

const FREE_SHIPPING = 1499;
const LOCAL_POLLACHI_FEE = 149;
const STANDARD_FEE = 499;
const EXPRESS_FEE = 999;

const steps = [
  { id: 1, label: "Details" },
  { id: 2, label: "Delivery" },
  { id: 3, label: "Payment" },
];

interface CouponPreview {
  code: string;
  discount: number;
  message: string;
}

interface RazorpayOrderInfo {
  demoMode?: boolean;
  demoPaymentId?: string;
  demoSignature?: string;
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  orderNumber: string;
  name: string;
  description: string;
  prefill: { name: string; email: string; contact: string };
}

export default function CheckoutFlow() {
  const mounted = useMounted();
  const { data: user, isLoading: userLoading } = useMe();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [step, setStep] = useState(1);
  const [addressId, setAddressId] = useState("");
  const [useNewAddress, setUseNewAddress] = useState(false);
  const [saveAddress, setSaveAddress] = useState(true);
  const [deliveryMethod, setDeliveryMethod] = useState<
    "pickup" | "local_pollachi" | "standard" | "express"
  >("pickup");
  const [paymentMethod, setPaymentMethod] = useState<"cod" | "razorpay">("cod");
  const [isBookingAdvance, setIsBookingAdvance] = useState(false);
  const [isB2B, setIsB2B] = useState(false);
  const [buyerCompanyName, setBuyerCompanyName] = useState("");
  const [buyerGstin, setBuyerGstin] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState<CouponPreview | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [customerNote, setCustomerNote] = useState("");

  const { data: cart, isLoading: cartLoading } = useQuery<Cart>({
    queryKey: ["cart"],
    queryFn: () => api<Cart>("/cart"),
    enabled: Boolean(user),
  });

  const { data: profile } = useQuery<{ user: User; addresses: Address[] }>({
    queryKey: ["profile"],
    queryFn: () => api<{ user: User; addresses: Address[] }>("/users/profile"),
    enabled: Boolean(user),
  });

  const { data: paymentConfig } = useQuery<PaymentConfig>({
    queryKey: ["payment-config"],
    queryFn: () => api<PaymentConfig>("/payments/config"),
    staleTime: 5 * 60_000,
  });

  const addresses = useMemo(() => profile?.addresses ?? [], [profile]);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: { country: "India", label: "Home", isDefault: false },
  });

  useEffect(() => {
    if (!profile) return;
    if (addresses.length > 0) {
      if (!addressId) {
        setAddressId(addresses.find((address) => address.isDefault)?.id ?? addresses[0].id);
      }
      setUseNewAddress(false);
    } else {
      setUseNewAddress(true);
    }
  }, [addresses, addressId, profile]);

  const codMax = paymentConfig?.codMaxOrderValue ?? 10000;
  const advancePercent = paymentConfig?.bookingAdvancePercent ?? 20;
  const onlineAvailable = Boolean(paymentConfig?.onlineEnabled || paymentConfig?.demoMode);

  const subtotal = cart?.subtotal ?? 0;
  const shipping =
    deliveryMethod === "pickup"
      ? 0
      : deliveryMethod === "local_pollachi"
        ? subtotal >= FREE_SHIPPING
          ? 0
          : LOCAL_POLLACHI_FEE
        : deliveryMethod === "express"
          ? EXPRESS_FEE
          : subtotal >= FREE_SHIPPING
            ? 0
            : STANDARD_FEE;
  const discount = coupon?.discount ?? 0;
  const total = Math.max(0, subtotal - discount + shipping);
  const codAllowed = deliveryMethod === "pickup" || total <= codMax;
  const payableNow =
    paymentMethod === "razorpay" && isBookingAdvance && total > codMax
      ? Math.round((total * advancePercent) / 100)
      : total;

  useEffect(() => {
    if (!codAllowed && paymentMethod === "cod" && onlineAvailable) {
      setPaymentMethod("razorpay");
    }
  }, [codAllowed, paymentMethod, onlineAvailable]);

  const deliveryDate = useMemo(() => {
    const date = new Date();
    const days =
      deliveryMethod === "pickup" || deliveryMethod === "local_pollachi"
        ? 1
        : deliveryMethod === "express"
          ? 2
          : 5;
    date.setDate(date.getDate() + days);
    return date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "long" });
  }, [deliveryMethod]);

  const goNext = async () => {
    if (step === 1) {
      if (useNewAddress) {
        const valid = await handleSubmit(() => true)();
        if (!valid) return;
      } else if (!addressId) {
        toast.error("Choose a delivery address");
        return;
      }
    }
    setStep((current) => Math.min(3, current + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const result = await api<CouponPreview>("/coupons/validate", {
        method: "POST",
        body: JSON.stringify({ code: couponCode.trim() }),
      });
      setCoupon(result);
      toast.success(result.message);
    } catch (error) {
      setCoupon(null);
      toast.error(apiMessage(error));
    } finally {
      setCouponLoading(false);
    }
  };

  const placeOrder = async () => {
    if (!cart || cart.items.length === 0) {
      toast.error("Your cart is empty");
      return;
    }
    setPlacing(true);
    try {
      if (isB2B) {
        if (!buyerCompanyName.trim() || !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(buyerGstin.trim().toUpperCase())) {
          toast.error("Enter a valid company name and 15-character GSTIN for B2B GST billing");
          return;
        }
      }
      const values = getValues();
      const payload = {
        ...(deliveryMethod === "pickup" && !useNewAddress && !addressId
          ? {}
          : useNewAddress || !addressId
            ? {
                shippingAddress: {
                  label: values.label || "Home",
                  fullName: values.fullName,
                  phone: values.phone,
                  addressLine1: values.addressLine1,
                  addressLine2: values.addressLine2 || "",
                  city: values.city,
                  state: values.state,
                  postalCode: values.postalCode,
                  country: values.country || "India",
                },
                saveAddress,
              }
            : { addressId }),
        deliveryMethod,
        paymentMethod,
        isBookingAdvance: paymentMethod === "razorpay" && isBookingAdvance && total > codMax,
        isB2B,
        buyerCompanyName: isB2B ? buyerCompanyName.trim() : "",
        buyerGstin: isB2B ? buyerGstin.trim().toUpperCase() : "",
        couponCode: coupon?.code || "",
        customerNote: customerNote.trim() || undefined,
      };

      const order = await api<Order>("/orders", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      queryClient.invalidateQueries({ queryKey: ["cart"] });
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["profile"] });

      if (paymentMethod === "cod") {
        setPlacedOrder(order);
        router.push(`/account/orders/${order.id}?placed=1`);
        return;
      }

      await startOnlinePayment(order);
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setPlacing(false);
    }
  };

  const startOnlinePayment = async (order: Order) => {
    setPaymentProcessing(true);
    try {
      const rzpOrder = await api<RazorpayOrderInfo>("/payments/razorpay/order", {
        method: "POST",
        body: JSON.stringify({ orderId: order.id }),
      });

      if (rzpOrder.demoMode && rzpOrder.demoPaymentId && rzpOrder.demoSignature) {
        await api(`/payments/razorpay/verify`, {
          method: "POST",
          body: JSON.stringify({
            orderId: order.id,
            razorpay_order_id: rzpOrder.razorpayOrderId,
            razorpay_payment_id: rzpOrder.demoPaymentId,
            razorpay_signature: rzpOrder.demoSignature,
          }),
        });
        toast.success("Test/Demo payment verified on server — order confirmed");
        router.push(`/account/orders/${order.id}?placed=1`);
        return;
      }

      await loadRazorpayScript();

      await new Promise<void>((resolve, reject) => {
        if (!window.Razorpay) {
          reject(new Error("Payment gateway failed to load"));
          return;
        }
        const razorpay = new window.Razorpay({
          key: rzpOrder.keyId,
          amount: rzpOrder.amount,
          currency: rzpOrder.currency,
          name: rzpOrder.name,
          description: rzpOrder.description,
          order_id: rzpOrder.razorpayOrderId,
          prefill: rzpOrder.prefill,
          theme: { color: "#0B0F0E" },
          handler: async (response: {
            razorpay_order_id: string;
            razorpay_payment_id: string;
            razorpay_signature: string;
          }) => {
            try {
              await api(`/payments/razorpay/verify`, {
                method: "POST",
                body: JSON.stringify({
                  orderId: order.id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                }),
              });
              toast.success("Payment verified — order confirmed");
              resolve();
              router.push(`/account/orders/${order.id}?placed=1`);
            } catch (error) {
              reject(error);
              toast.error(apiMessage(error));
              router.push(`/account/orders/${order.id}?payment=pending`);
            }
          },
          modal: {
            ondismiss: () => {
              toast.message("Payment not completed. Your order is saved as pending.");
              resolve();
              router.push(`/account/orders/${order.id}?payment=pending`);
            },
          },
        });
        razorpay.open();
      });
    } catch (error) {
      toast.error(apiMessage(error));
      router.push(`/account/orders/${order.id}?payment=pending`);
    } finally {
      setPaymentProcessing(false);
    }
  };

  if (!mounted || userLoading || cartLoading) {
    return (
      <div className="container-x grid gap-6 py-12 lg:grid-cols-[1.5fr_1fr]">
        <Skeleton className="h-96 w-full rounded-3xl" />
        <Skeleton className="h-80 w-full rounded-3xl" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container-x py-16">
        <EmptyState
          title="Sign in to check out"
          description="Your cart and addresses are saved to your account for a faster checkout."
          action={
            <Link href="/account/login?next=/checkout" className="btn-primary">
              Sign in <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      </div>
    );
  }

  if (!placedOrder && cart && cart.items.length === 0) {
    return (
      <div className="container-x py-16">
        <EmptyState
          title="Your cart is empty"
          description="Add a bicycle to your cart before checking out."
          action={
            <Link href="/products" className="btn-primary">
              Browse bicycles
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="container-x py-8 lg:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">Secure checkout</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Complete your order
          </h1>
        </div>
        <Link href="/cart" className="flex items-center gap-1.5 text-sm font-medium text-ink-500 hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to cart
        </Link>
      </div>

      <ol className="mt-6 flex items-center gap-2 text-xs sm:gap-3">
        {steps.map((item, index) => (
          <li key={item.id} className="flex flex-1 items-center gap-2 sm:flex-none">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-bold ${
                step === item.id
                  ? "bg-ink text-paper"
                  : step > item.id
                    ? "bg-lime text-ink"
                    : "bg-ink/[0.06] text-ink-400"
              }`}
            >
              {step > item.id ? <Check className="h-3.5 w-3.5" /> : item.id}
            </span>
            <span className={step === item.id ? "font-semibold text-ink" : "text-ink-400"}>{item.label}</span>
            {index < steps.length - 1 ? <span className="mx-1 hidden h-px w-12 bg-ink/15 sm:block" /> : null}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
          {step === 1 ? (
            <div>
              <h2 className="font-display text-xl font-semibold">Contact & address</h2>
              <p className="mt-1 text-xs text-ink-400">
                We will use these details for delivery updates. You can edit them later.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl bg-paper p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Name</p>
                  <p className="mt-1 text-sm font-medium">{user.name}</p>
                </div>
                <div className="rounded-xl bg-paper p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-400">Email</p>
                  <p className="mt-1 truncate text-sm font-medium">{user.email}</p>
                </div>
              </div>

              {addresses.length > 0 ? (
                <div className="mt-6">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Delivery address</p>
                    <button
                      onClick={() => setUseNewAddress((value) => !value)}
                      className="text-xs font-semibold underline"
                    >
                      {useNewAddress ? "Use a saved address" : "+ Add new address"}
                    </button>
                  </div>

                  {!useNewAddress ? (
                    <div className="mt-3 space-y-2.5">
                      {addresses.map((address) => (
                        <label
                          key={address.id}
                          className={`flex cursor-pointer gap-3 rounded-2xl border p-4 transition ${
                            addressId === address.id
                              ? "border-ink bg-paper/70"
                              : "border-ink/10 hover:border-ink/30"
                          }`}
                        >
                          <input
                            type="radio"
                            name="address"
                            checked={addressId === address.id}
                            onChange={() => setAddressId(address.id)}
                            className="mt-1 h-4 w-4 accent-ink"
                          />
                          <div className="text-sm">
                            <p className="font-semibold">
                              {address.fullName}{" "}
                              {address.label ? (
                                <span className="ml-1 rounded-full bg-ink/[0.06] px-2 py-0.5 text-[10px] font-medium text-ink-500">
                                  {address.label}
                                </span>
                              ) : null}
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-ink-500">
                              {address.addressLine1}
                              {address.addressLine2 ? `, ${address.addressLine2}` : ""}, {address.city},{" "}
                              {address.state} {address.postalCode}, {address.country}
                            </p>
                            <p className="mt-1 text-xs text-ink-400">{address.phone}</p>
                          </div>
                        </label>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {useNewAddress ? (
                <div className="mt-4 rounded-2xl border border-ink/10 p-4">
                  <p className="mb-3 flex items-center gap-2 text-sm font-semibold">
                    <MapPin className="h-4 w-4" /> New delivery address
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input label="Full name" {...register("fullName")} error={errors.fullName?.message} />
                    <Input label="Phone" {...register("phone")} error={errors.phone?.message} />
                    <div className="sm:col-span-2">
                      <Input label="Address line 1" {...register("addressLine1")} error={errors.addressLine1?.message} />
                    </div>
                    <div className="sm:col-span-2">
                      <Input label="Address line 2 (optional)" {...register("addressLine2")} />
                    </div>
                    <Input label="City" {...register("city")} error={errors.city?.message} />
                    <Input label="State" {...register("state")} error={errors.state?.message} />
                    <Input label="Postal code" {...register("postalCode")} error={errors.postalCode?.message} />
                    <Input label="Country" {...register("country")} error={errors.country?.message} />
                  </div>
                  <label className="mt-3 flex items-center gap-2 text-xs text-ink-600">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(event) => setSaveAddress(event.target.checked)}
                      className="h-4 w-4 accent-ink"
                    />
                    Save this address to my account
                  </label>
                </div>
              ) : null}

              <div className="mt-6 flex justify-end">
                <Button onClick={goNext} size="lg">
                  Continue to delivery <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div>
              <h2 className="font-display text-xl font-semibold">Fulfillment &amp; delivery</h2>
              <p className="mt-1 text-xs text-ink-400">
                Choose ready-to-ride pickup in Pollachi or pan-India courier delivery.
              </p>
              <div className="mt-4 space-y-3">
                {[
                  {
                    id: "pickup" as const,
                    title: "Free Ready-to-Ride Pickup — Maharaja Cycle Stores, Pollachi",
                    time: "Ready within 24 hours",
                    price: 0,
                    note: "Fully assembled & tuned by our workshop mechanics · Pay at Store available",
                  },
                  {
                    id: "local_pollachi" as const,
                    title: "Local Pollachi Ready-to-Ride Delivery",
                    time: "1–2 days",
                    price: subtotal >= FREE_SHIPPING ? 0 : LOCAL_POLLACHI_FEE,
                    note: subtotal >= FREE_SHIPPING ? "Free above ₹1,499" : "Same/next-day local van",
                  },
                  {
                    id: "standard" as const,
                    title: "Standard Pan-India Shipping",
                    time: "4–6 working days",
                    price: subtotal >= FREE_SHIPPING ? 0 : STANDARD_FEE,
                    note:
                      subtotal >= FREE_SHIPPING
                        ? "Free accessory shipping above ₹1,499"
                        : "85% semi-assembled in protective bike box",
                  },
                  {
                    id: "express" as const,
                    title: "Express Pan-India Courier",
                    time: "1–2 working days",
                    price: EXPRESS_FEE,
                    note: "Priority dispatch · 85% semi-assembled bike box",
                  },
                ].map((option) => (
                  <label
                    key={option.id}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                      deliveryMethod === option.id ? "border-ink bg-paper/70" : "border-ink/10 hover:border-ink/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      checked={deliveryMethod === option.id}
                      onChange={() => setDeliveryMethod(option.id)}
                      className="h-4 w-4 accent-ink"
                    />
                    <Truck className="h-5 w-5 shrink-0 text-ink-400" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold">{option.title}</p>
                      <p className="text-xs text-ink-400">
                        {option.time} · {option.note}
                      </p>
                    </div>
                    <span className="text-sm font-semibold">
                      {option.price === 0 ? "Free" : formatINR(option.price)}
                    </span>
                  </label>
                ))}
              </div>
              {(deliveryMethod === "standard" || deliveryMethod === "express") && (
                <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <strong>Semi-Assembled Boxed Shipping:</strong> Full bicycles ship 85% assembled
                  for transit safety. You only need to fit the front wheel, handlebar, seatpost, and
                  pedals (assembly checklist included).
                </div>
              )}
              <div className="mt-4 rounded-2xl bg-paper p-4 text-xs text-ink-500">
                Estimated ready/arrival date: <strong className="text-ink">{deliveryDate}</strong>
              </div>
              <div className="mt-6 flex justify-between">
                <Button variant="ghost" onClick={() => setStep(1)}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button onClick={goNext} size="lg">
                  Continue to payment <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div>
              <h2 className="font-display text-xl font-semibold">Payment &amp; GST Billing</h2>
              <p className="mt-1 text-xs text-ink-400">
                All prices are MRP inclusive of GST. Online payments are verified exclusively via
                server-side signature verification.
              </p>

              <div className="mt-4 space-y-3">
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                    paymentMethod === "cod" ? "border-ink bg-paper/70" : "border-ink/10 hover:border-ink/30"
                  } ${!codAllowed ? "opacity-55" : ""}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "cod"}
                    disabled={!codAllowed}
                    onChange={() => {
                      setPaymentMethod("cod");
                      setIsBookingAdvance(false);
                    }}
                    className="h-4 w-4 accent-ink"
                  />
                  <Wallet className="h-5 w-5 shrink-0 text-ink-400" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">
                      {deliveryMethod === "pickup"
                        ? "Pay at Store / Reserve (Pollachi Pickup)"
                        : "Cash on Delivery"}
                    </p>
                    <p className="text-xs text-ink-400">
                      {codAllowed
                        ? deliveryMethod === "pickup"
                          ? "Reserve your bicycle now and pay by cash, UPI, or card when you pick it up."
                          : `Available for orders up to ${formatINR(codMax)}.`
                        : `COD is capped at ${formatINR(codMax)} for shipped orders. Pay online, choose a ${advancePercent}% Booking Advance, or select Free Store Pickup.`}
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
                    paymentMethod === "razorpay"
                      ? "border-ink bg-paper/70"
                      : "border-ink/10 hover:border-ink/30"
                  } ${!onlineAvailable ? "opacity-60" : ""}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === "razorpay"}
                    onChange={() => setPaymentMethod("razorpay")}
                    disabled={!onlineAvailable}
                    className="h-4 w-4 accent-ink"
                  />
                  <CreditCard className="h-5 w-5 shrink-0 text-ink-400" />
                  <div className="flex-1">
                    <p className="text-sm font-semibold">
                      Pay Online — UPI / Cards / Net Banking / EMI
                    </p>
                    <p className="text-xs text-ink-400">
                      {paymentConfig?.onlineEnabled
                        ? "Secured by Razorpay. Supports UPI, Visa, Mastercard, RuPay, Net Banking & EMI."
                        : paymentConfig?.demoMode
                          ? "Local Test/Demo Payment Fallback active (server-signed verification). Add Razorpay keys for live checkout."
                          : "Online payment is not configured."}
                    </p>
                  </div>
                </label>

                {paymentMethod === "razorpay" && total > codMax && (
                  <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-ink/15 bg-paper/60 p-4">
                    <input
                      type="checkbox"
                      checked={isBookingAdvance}
                      onChange={(e) => setIsBookingAdvance(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-ink"
                    />
                    <div className="text-xs">
                      <p className="font-semibold text-ink">
                        Pay {advancePercent}% Booking Advance ({formatINR(Math.round((total * advancePercent) / 100))})
                      </p>
                      <p className="mt-0.5 text-ink-500">
                        Reserve your bicycle online today and pay the remaining{" "}
                        {formatINR(total - Math.round((total * advancePercent) / 100))} at delivery
                        or store pickup.
                      </p>
                    </div>
                  </label>
                )}
              </div>

              <div className="mt-5 rounded-2xl border border-ink/10 p-4">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={isB2B}
                    onChange={(e) => setIsB2B(e.target.checked)}
                    className="h-4 w-4 accent-ink"
                  />
                  Request B2B GST Tax Invoice (Input Tax Credit)
                </label>
                {isB2B && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Input
                      label="Company / Business Name"
                      placeholder="e.g. Pollachi Cycling Club Pvt Ltd"
                      value={buyerCompanyName}
                      onChange={(e) => setBuyerCompanyName(e.target.value)}
                    />
                    <Input
                      label="15-Digit GSTIN"
                      placeholder="e.g. 33AABCU9603R1ZM"
                      value={buyerGstin}
                      onChange={(e) => setBuyerGstin(e.target.value.toUpperCase())}
                      maxLength={15}
                    />
                  </div>
                )}
              </div>

              <div className="mt-5 rounded-2xl border border-ink/10 p-4">
                <p className="text-sm font-semibold">Coupon</p>
                <div className="mt-2 flex gap-2">
                  <input
                    value={couponCode}
                    onChange={(event) => setCouponCode(event.target.value.toUpperCase())}
                    placeholder="Enter code"
                    className="h-10 w-full rounded-xl border border-ink/15 bg-white px-3 text-sm uppercase outline-none focus:border-ink"
                  />
                  <Button
                    onClick={applyCoupon}
                    loading={couponLoading}
                    variant="outline"
                    className="shrink-0"
                    type="button"
                  >
                    Apply
                  </Button>
                </div>
                {coupon ? (
                  <p className="mt-2 flex items-center justify-between text-xs text-emerald-700">
                    <span className="flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" /> {coupon.code} applied
                    </span>
                    <button onClick={() => setCoupon(null)} className="text-ink-400 underline">
                      Remove
                    </button>
                  </p>
                ) : (
                  <p className="mt-2 text-[11px] text-ink-400">
                    Try WELCOME10 (sample coupon, 10% off up to ₹1,000).
                  </p>
                )}
              </div>

              <label className="mt-4 block">
                <span className="mb-1.5 block text-[13px] font-semibold text-ink-700">
                  Order note (optional)
                </span>
                <Textarea
                  placeholder="Delivery instructions, gate code, etc."
                  rows={2}
                  value={customerNote}
                  onChange={(event) => setCustomerNote(event.target.value)}
                />
              </label>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
                <Button variant="ghost" onClick={() => setStep(2)} disabled={placing || paymentProcessing}>
                  <ArrowLeft className="h-4 w-4" /> Back
                </Button>
                <Button
                  onClick={placeOrder}
                  size="lg"
                  loading={placing || paymentProcessing}
                  disabled={placedOrder !== null}
                  className="min-w-48"
                >
                  {paymentProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Opening payment…
                    </>
                  ) : (
                    <>
                      {paymentMethod === "cod"
                        ? deliveryMethod === "pickup"
                          ? "Reserve for Pickup"
                          : "Place order"
                        : isBookingAdvance
                          ? "Pay Advance"
                          : "Pay securely"}{" "}
                      · {formatINR(payableNow)}
                    </>
                  )}
                </Button>
              </div>
              <p className="mt-3 flex items-center gap-1.5 text-[11px] text-ink-400">
                <ShieldCheck className="h-3.5 w-3.5" /> By placing an order you agree to our{" "}
                <Link href="/policies/terms" className="underline">
                  terms
                </Link>{" "}
                and{" "}
                <Link href="/policies/returns" className="underline">
                  returns policy
                </Link>
                .
              </p>
            </div>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-24">
          <div className="rounded-3xl border border-ink/10 bg-white p-5">
            <h2 className="font-display text-lg font-semibold">Order summary</h2>
            <ul className="mt-4 space-y-3">
              {(cart?.items ?? []).map((item) => (
                <li key={item.id} className="flex gap-3">
                  <div className="relative h-14 w-16 shrink-0 overflow-hidden rounded-lg bg-paper">
                    {item.product.image ? (
                      <Image src={item.product.image} alt="" fill sizes="64px" className="object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold">{item.product.name}</p>
                    <p className="text-[10px] text-ink-400">
                      {item.variant.size} · {item.variant.color} × {item.quantity}
                    </p>
                  </div>
                  <span className="text-xs font-semibold">{formatINR(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t border-ink/10 pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-500">Subtotal</dt>
                <dd>{formatINR(subtotal)}</dd>
              </div>
              {discount > 0 ? (
                <div className="flex justify-between text-emerald-700">
                  <dt>Coupon ({coupon?.code})</dt>
                  <dd>−{formatINR(discount)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between">
                <dt className="text-ink-500">Shipping</dt>
                <dd>{shipping === 0 ? "Free" : formatINR(shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-ink/10 pt-2.5 text-base">
                <dt className="font-semibold">Total</dt>
                <dd className="font-display text-xl font-semibold">{formatINR(total)}</dd>
              </div>
            </dl>
            <div className="mt-4 space-y-2 rounded-2xl bg-paper p-3 text-[11px] text-ink-500">
              <p className="flex items-center gap-1.5">
                <PackageCheck className="h-3.5 w-3.5" /> Workshop assembled and checked
              </p>
              <p className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5" /> Arrives around {deliveryDate}
              </p>
              <p className="flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5" /> Secure, server-verified payments
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function loadRazorpayScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.Razorpay) {
      resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load the payment gateway"));
    document.body.appendChild(script);
  });
}
