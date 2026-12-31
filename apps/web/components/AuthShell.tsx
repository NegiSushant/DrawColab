import { ReactNode } from "react";
import AppHeader from "./AppHeader";

/**
 * Shared frame for sign in and sign up. One column, one primary action,
 * and a way back to the landing page.
 */
export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-280 flex-col px-6">
      <AppHeader />

      <div className="flex flex-1 items-center justify-center py-12">
        <div className="w-full max-w-88">
          <h1 className="text-[1.5rem] font-semibold leading-tight tracking-[-0.02em]">
            {title}
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-ink-400">
            {subtitle}
          </p>

          <div className="mt-7">{children}</div>

          <p className="mt-6 text-[13px] text-ink-400">{footer}</p>
        </div>
      </div>
    </main>
  );
}
