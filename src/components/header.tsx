import Link from "next/link";
import { Logo } from "@/components/logo";
import { Menu } from "@/components/menu";

export function Header() {
  return (
    <header className="border-b-4 border-primary bg-header text-white">
      <div className="mx-auto flex h-16 w-full max-w-xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-3">
          <Logo className="size-9" />
          <span className="text-xl font-bold tracking-tight">Cemento</span>
        </Link>
        <Menu />
      </div>
    </header>
  );
}
