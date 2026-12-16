"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { KeyRound, Save } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { profileSchema } from "@/lib/validators";
import type { z } from "zod";
import type { Address, User } from "@/types";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";
import { formatDate } from "@/lib/utils";

type ProfileValues = z.infer<typeof profileSchema>;

export default function ProfilePage() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changing, setChanging] = useState(false);

  const { data, isLoading } = useQuery<{ user: User; addresses: Address[] }>({
    queryKey: ["profile"],
    queryFn: () => api<{ user: User; addresses: Address[] }>("/users/profile"),
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileValues>({ resolver: zodResolver(profileSchema) });

  useEffect(() => {
    if (data?.user) {
      reset({ name: data.user.name, phone: data.user.phone ?? "" });
    }
  }, [data, reset]);

  const update = useMutation({
    mutationFn: (values: ProfileValues) =>
      api<{ user: User }>("/users/profile", {
        method: "PATCH",
        body: JSON.stringify(values),
      }),
    onSuccess: (result) => {
      queryClient.setQueryData(["me"], result.user);
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile updated");
    },
    onError: (error) => toast.error(apiMessage(error)),
  });

  const changePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    setChanging(true);
    try {
      await api("/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      toast.success("Password changed. Please sign in again.");
      queryClient.setQueryData(["me"], null);
      router.push("/account/login");
    } catch (error) {
      toast.error(apiMessage(error));
    } finally {
      setChanging(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="eyebrow">Your account</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-ink-400">
          Member since {formatDate(data?.user.createdAt)} · {data?.addresses.length ?? 0} saved
          address{data?.addresses.length === 1 ? "" : "es"}
        </p>
      </div>

      <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold">Personal details</h2>
        <form onSubmit={handleSubmit((values) => update.mutate(values))} className="mt-4 grid gap-3 sm:grid-cols-2">
          <Input label="Full name" {...register("name")} error={errors.name?.message} />
          <Input label="Phone" {...register("phone")} error={errors.phone?.message} />
          <div className="sm:col-span-2">
            <Input label="Email address" value={data?.user.email ?? ""} disabled hint="Email changes require support verification." />
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" loading={isSubmitting || update.isPending} disabled={!isDirty}>
              <Save className="h-4 w-4" /> Save changes
            </Button>
          </div>
        </form>
      </div>

      <div className="rounded-3xl border border-ink/10 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">Password</h2>
            <p className="text-xs text-ink-400">Choose a strong password you do not reuse elsewhere.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setShowPassword((value) => !value)}>
            <KeyRound className="h-4 w-4" /> {showPassword ? "Cancel" : "Change"}
          </Button>
        </div>
        {showPassword ? (
          <form onSubmit={changePassword} className="mt-4 grid gap-3 sm:grid-cols-3">
            <Input
              label="Current password"
              type="password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
            />
            <Input
              label="New password"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              minLength={8}
            />
            <Input
              label="Confirm new password"
              type="password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
            <div className="sm:col-span-3">
              <Button type="submit" loading={changing}>
                Update password
              </Button>
            </div>
          </form>
        ) : null}
      </div>
    </div>
  );
}
