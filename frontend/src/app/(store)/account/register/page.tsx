"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { registerSchema, type RegisterValues } from "@/lib/validators";
import type { User } from "@/types";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { AuthShell } from "@/components/account/AuthShell";

export default function RegisterPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (values: RegisterValues) => {
    try {
      const data = await api<{ user: User }>("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: values.name,
          email: values.email,
          phone: values.phone || undefined,
          password: values.password,
        }),
      });
      queryClient.setQueryData(["me"], data.user);
      toast.success("Account created — welcome to Bumsonthesaddle");
      router.push("/account/profile");
      router.refresh();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <AuthShell
      eyebrow="Join Bumsonthesaddle"
      title="Create an account"
      subtitle="Faster checkout, order tracking and a wishlist that follows you."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/account/login" className="font-semibold text-ink underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
        <Input label="Full name" autoComplete="name" placeholder="Your name" {...register("name")} error={errors.name?.message} />
        <Input
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...register("email")}
          error={errors.email?.message}
        />
        <Input
          label="Phone (optional)"
          type="tel"
          autoComplete="tel"
          placeholder="+91 00000 00000"
          {...register("phone")}
          error={errors.phone?.message}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          {...register("password")}
          error={errors.password?.message}
        />
        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          placeholder="Repeat your password"
          {...register("confirmPassword")}
          error={errors.confirmPassword?.message}
        />
        <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
          Create account <ArrowRight className="h-4 w-4" />
        </Button>
        <p className="text-[11px] leading-relaxed text-ink-400">
          By creating an account you agree to our{" "}
          <Link href="/policies/terms" className="underline">
            terms
          </Link>{" "}
          and{" "}
          <Link href="/policies/privacy" className="underline">
            privacy policy
          </Link>
          .
        </p>
      </form>
    </AuthShell>
  );
}
