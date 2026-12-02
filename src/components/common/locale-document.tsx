"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

export function LocaleDocument() {
  const pathname = usePathname();

  useEffect(() => {
    const segment = pathname.split("/").filter(Boolean)[0];
    document.documentElement.lang =
      segment === "en" || segment === "hi" ? segment : "bn";
  }, [pathname]);

  return null;
}
