import config from "@/app/config";
import HeaderMenu from "@/components/HeaderMenu";
import Image from "next/image";
import Link from "next/link";

export default function HeritageHeader() {
  const productName = config.siteName === "Family Tree" ? "Gia Phả" : config.siteName;

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-neutral print:hidden">
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center justify-between px-3 sm:px-6 md:h-20 lg:px-8">
        <Link href="/dashboard" className="flex min-w-0 items-center gap-2 md:gap-3" aria-label="Trang chủ gia phả">
          <Image src="/heritage/brand-tree.svg" alt="" width={48} height={48} className="size-8 shrink-0 md:size-11" priority />
          <span className="truncate font-serif text-xl font-bold leading-none text-primary md:text-[28px]">{productName}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/dashboard/account" className="hidden min-h-11 items-center rounded-lg px-3 body-sm font-semibold hover:bg-primary-soft md:inline-flex">
            Tài khoản
          </Link>
          <HeaderMenu />
        </div>
      </div>
    </header>
  );
}
