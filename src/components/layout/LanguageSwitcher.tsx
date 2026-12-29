"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, localeMeta, LOCALE_COOKIE, type Locale } from "@/i18n/config";

// Shows the *other* language in its own script — never a flag.
export function LanguageSwitcher({
  current,
  label,
}: {
  current: Locale;
  label: string;
}) {
  const pathname = usePathname();
  const target = locales.find((l) => l !== current)!;
  const href = pathname.replace(
    new RegExp(`^/${current}(?=/|$)`),
    `/${target}`,
  );

  return (
    <Link
      href={href}
      lang={target}
      hrefLang={target}
      aria-label={label}
      onClick={() => {
        document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=31536000; samesite=lax`;
      }}
      className="lang-switch"
    >
      {localeMeta[target].label}
    </Link>
  );
}
