"use client";

import { useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const PAGES = [
  { href: "/", label: "Site details" },
  { href: "/review", label: "Write a review" },
];

/** Menu button that opens a panel sliding in from the right. */
export function Menu() {
  const pathname = usePathname();
  const panelRef = useRef<HTMLDialogElement>(null);
  const close = () => panelRef.current?.close();

  return (
    <>
      <button
        type="button"
        onClick={() => panelRef.current?.showModal()}
        aria-label="Open menu"
        aria-haspopup="dialog"
        className="-mr-2 flex size-11 items-center justify-center rounded-lg outline-none hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-white"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7">
          <path
            d="M4 6h16M4 12h16M4 18h16"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <dialog
        ref={panelRef}
        aria-label="Menu"
        onClick={(event) => {
          // A click on the dialog itself, not its content, is the backdrop.
          if (event.target === event.currentTarget) close();
        }}
        className="mb-0 ml-auto mr-0 mt-0 h-dvh max-h-none w-72 max-w-[80vw] translate-x-full bg-surface text-foreground transition-[translate,display,overlay] transition-discrete duration-300 backdrop:bg-black/50 open:translate-x-0 motion-reduce:transition-none starting:open:translate-x-full"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-line pl-5 pr-3">
            <span className="text-lg font-semibold">Menu</span>
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="flex size-11 items-center justify-center rounded-lg text-2xl outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-focus"
            >
              ×
            </button>
          </div>
          <nav className="flex flex-col gap-1 p-3">
            {PAGES.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                onClick={close}
                aria-current={pathname === href ? "page" : undefined}
                className="rounded-lg px-4 py-3.5 text-lg font-medium outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-focus aria-[current=page]:bg-primary aria-[current=page]:text-white"
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  );
}
