"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Languages } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter, usePathname } from "@/src/i18n/navigation";
import { Button } from "@/src/components/ui/button";

const languages = [
  { locale: "bn", label: "বাংলা" },
  { locale: "en", label: "English" },
  { locale: "hi", label: "हिन्दी" },
] as const;

export function LanguageSwitcher({ label }: { label: string }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Button variant="ghost" size="icon" aria-label={label}>
          <Languages className="size-5" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="end"
          sideOffset={8}
          className="z-50 min-w-36 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-xl"
        >
          {languages.map((language) => (
            <DropdownMenu.Item
              key={language.locale}
              onSelect={() => {
                document.cookie = `NEXT_LOCALE=${language.locale};path=/;max-age=31536000;samesite=lax`;
                router.replace(pathname, { locale: language.locale });
              }}
              className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-small outline-none data-[highlighted]:bg-muted"
              aria-current={locale === language.locale ? "true" : undefined}
            >
              {language.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
