import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Split auth layout: white panel with curved right edge (form) on the left,
 * hero illustration on the right.
 */
export default function AuthSplitLayout({
  children,
  image = "/auth-hero.png",
}: {
  children: ReactNode;
  image?: string;
}) {
  return (
    <div className="grid min-h-svh bg-white lg:h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <div className="relative z-10 flex flex-col overflow-hidden bg-white lg:overflow-y-auto lg:rounded-r-[4.5rem] lg:shadow-[8px_0_40px_-12px_rgba(11,42,107,0.25)]">
        {/* soft decorative blobs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 size-80 rounded-full bg-[#dbe7fb] blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-32 -top-32 size-72 rounded-full bg-[#eef3fd]"
        />

        <div className="relative flex flex-1 items-center justify-center px-5 py-8 md:px-10">
          <div className="w-full max-w-[34rem]">
            <Link
              href="/"
              aria-label="BloodDonate home"
              className="mx-auto mb-4 block w-fit"
            >
              <Image
                src="/auth-logo.png"
                alt="BloodDonate - Give Blood, Save Lives"
                width={490}
                height={145}
                priority
                unoptimized
                className="h-auto w-64 mix-blend-multiply sm:w-80"
              />
            </Link>
            {children}
          </div>
        </div>
      </div>

      <div className="relative hidden lg:block">
        <Image
          src={image}
          alt=""
          fill
          priority
          unoptimized
          sizes="50vw"
          className="object-cover object-center"
        />
      </div>
    </div>
  );
}
