import type { Metadata } from "next";
import Image from "next/image";
import { sendMessage } from "@/actions/shop";
import { seo } from "@/lib/seo";
import { ActionForm, Field } from "@/components/form";

export const metadata: Metadata = seo({
  title: "Contact Us",
  description: "Ask about an order, a listing or your account on Tech.com, the used electronics shop in Bangladesh.",
  path: "/contact",
});

export default function Contact() {
  return (
    <div className="wrap grid items-stretch gap-10 pt-4 pb-28 lg:grid-cols-2 lg:gap-20">
      <div className="relative min-h-72 overflow-hidden rounded-3xl bg-night text-white">
        <Image src="/images/scenes/desk.jpg" alt="" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="settle object-cover opacity-75" />
        <div className="absolute inset-0 bg-linear-to-t from-night via-night/50 to-transparent" />
        <div className="absolute inset-x-6 bottom-6 sm:inset-x-10 sm:bottom-10">
          <h1 className="display font-light">Ask us anything</h1>
          <p className="mt-4 max-w-sm text-lg text-white/85">Questions about an order, a listing or your account. Name the device if it is about one.</p>
        </div>
      </div>
      <div className="self-center lg:py-20">
        <ActionForm action={sendMessage} submit="Send message">
          <Field name="name" label="Name" autoComplete="name" />
          <Field name="email" label="Email" type="email" autoComplete="email" />
          <Field name="message" label="Message" multiline />
        </ActionForm>
      </div>
    </div>
  );
}
