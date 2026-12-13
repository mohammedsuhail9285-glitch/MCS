"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { resetPasswordSchema } from "@/lib/validators";
import type { z } from "zod";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { AuthShell } from "@/components/account/AuthShell";

type Values = z.infer<typeof resetPasswordSchema>;

function ResetForm() {
  const params = useSearchParams();
  const router = useRouter();
  const [done, setDone] = useState(false);
  const token = params.get("token") || "";
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(resetPasswordSchema) });

  const onSubmit = async (values: Values) => {
    if (!token) {
      toast.error("This reset link is missing its token");
      return;
    }
    try {
      await api("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, password: values.password }),
      });
      setDone(true);
      toast.success("Password updated. Please sign in.");
      setTimeout(() => router.push("/account/login"), 1500);
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <AuthShell
      eyebrow="Account recovery"
      title="Choose a new password"
      subtitle="Use at least 8 characters with a letter and a number."
      footer={
        <Link href="/account/login" className="font-semibold text-ink underline">
          Back to sign in
        </Link>
      }
    >
      {!token ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          This link is missing a reset token. Request a new link from the{" "}
          <Link href="/account/forgot-password" className="underline">
            forgot password
          </Link>{" "}
          page.
        </div>
      ) : done ? (
        <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
          Password updated. Redirecting you to sign in…
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            {...register("password")}
            error={errors.password?.message}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            {...register("confirmPassword")}
            error={errors.confirmPassword?.message}
          />
          <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
            Update password <ArrowRight className="h-4 w-4" />
          </Button>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="container-x py-16">Loading…</div>}>
      <ResetForm />
    </Suspense>
  );
}
