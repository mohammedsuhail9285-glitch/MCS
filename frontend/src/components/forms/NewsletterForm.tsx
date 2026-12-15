"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { newsletterSchema } from "@/lib/validators";
import type { z } from "zod";

type Values = z.infer<typeof newsletterSchema>;

export function NewsletterForm({ compact = false }: { compact?: boolean }) {
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(newsletterSchema) });

  const onSubmit = async (values: Values) => {
    try {
      await api("/newsletter", { method: "POST", body: JSON.stringify(values) });
      setDone(true);
      reset();
      toast.success("You're on the list. Welcome to the ride.");
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  if (done) {
    return (
      <div className="flex items-center gap-2 rounded-full bg-lime/20 px-4 py-3 text-sm font-medium text-ink">
        <Check className="h-4 w-4" /> Subscribed — see you out there.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={compact ? "" : "max-w-md"}>
      <div className="flex overflow-hidden rounded-full border border-ink/15 bg-white p-1">
        <input
          type="email"
          placeholder="Your email address"
          aria-label="Email address"
          className="h-10 w-full bg-transparent px-4 text-sm outline-none placeholder:text-ink-300"
          {...register("email")}
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-10 shrink-0 items-center gap-2 rounded-full bg-ink px-4 text-xs font-semibold text-paper disabled:opacity-60 sm:px-5"
        >
          {isSubmitting ? "Joining…" : "Subscribe"}
          <ArrowRight className="hidden h-3.5 w-3.5 sm:block" />
        </button>
      </div>
      {errors.email ? <p className="mt-1 pl-4 text-xs text-rose-600">{errors.email.message}</p> : null}
    </form>
  );
}
