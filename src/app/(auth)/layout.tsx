import Image from "next/image";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-bg lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col px-5 py-6 sm:px-10">
        <Logo />
        <main id="main" className="m-auto w-full max-w-sm py-12">{children}</main>
      </div>
      <div className="relative m-3 hidden overflow-hidden rounded-3xl bg-night lg:block">
        <Image src="/images/scenes/auth.jpg" alt="" fill priority sizes="55vw" className="settle object-cover" />
        <p className="absolute inset-x-10 bottom-10 max-w-md font-display text-4xl leading-tight font-light tracking-tight text-white">Somebody is looking for the laptop you stopped using.</p>
      </div>
    </div>
  );
}
