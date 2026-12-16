"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { api, apiMessage } from "@/lib/api";
import { contactSchema, type ContactValues } from "@/lib/validators";
import { Input, Textarea } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export function ContactForm() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({ resolver: zodResolver(contactSchema) });

  const onSubmit = async (values: ContactValues) => {
    try {
      await api("/contact", { method: "POST", body: JSON.stringify(values) });
      toast.success("Message sent. We will reply within one working day.");
      reset();
    } catch (error) {
      toast.error(apiMessage(error));
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3 sm:grid-cols-2">
      <Input label="Your name" {...register("name")} error={errors.name?.message} />
      <Input label="Email address" type="email" {...register("email")} error={errors.email?.message} />
      <Input label="Phone (optional)" type="tel" {...register("phone")} error={errors.phone?.message} />
      <Input label="Subject" {...register("subject")} error={errors.subject?.message} />
      <div className="sm:col-span-2">
        <Textarea
          label="How can we help?"
          rows={5}
          placeholder="Tell us about the bicycle you are looking for, or the order you need help with."
          {...register("message")}
          error={errors.message?.message}
        />
      </div>
      <div className="sm:col-span-2">
        <Button type="submit" loading={isSubmitting} size="lg">
          <Send className="h-4 w-4" /> Send message
        </Button>
      </div>
    </form>
  );
}
