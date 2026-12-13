"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight, MailCheck } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { forgotPasswordSchema } from "@/lib/validators";
import type { z } from "zod";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { AuthShell } from "@/components/account/AuthShell";

type Values = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [devLink, setDevLink] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = async (values: Values) => {
    try {
      const data = await api<{ delivered: boolean; resetUrl?: string | null }>(
        "/auth/forgot-password",
        { method: "POST", body: JSON.stringify(values) },
      );
      setSent(true);
      setDevLink(data.resetUrl ?? null);
      toast.success("Check your inbox for the reset link");
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Forgot your password?"
      subtitle="Enter the email on your account and we will send a secure reset link."
      footer={
        <Link href="/account/login" className="font-semibold text-ink underline">
          Back to sign in
        </Link>
      }
    >
      {sent ? (
        <div className="space-y-3">
          <div className="flex items-start gap-3 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800">
            <MailCheck className="mt-0.5 h-5 w-5 shrink-0" />
            <p>
              If an account exists for that email, a reset link has been sent. It expires in one
              hour.
            </p>
          </div>
          {devLink ? (
            <div className="rounded-xl border border-dashed border-ink/15 bg-paper p-3 text-[11px]">
              <p className="font-semibold">Email is not configured (development mode).</p>
              <Link href={devLink} className="mt-1 block break-all text-ink underline">
                {devLink}
              </Link>
            </div>
          ) : null}
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            {...register("email")}
            error={errors.email?.message}
          />
          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            Send reset link <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
