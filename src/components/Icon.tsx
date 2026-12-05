import React from "react";
import { icons, type LucideProps } from "lucide-react";

// Ikon berdasarkan nama lucide (PascalCase, mis. "Trash2", "Zap").
// Nama yang tidak dikenal jatuh ke "Sparkles" supaya render tidak gagal.
export const Icon: React.FC<{ name?: string } & LucideProps> = ({ name, ...rest }) => {
  const key = (name ?? "Sparkles") as keyof typeof icons;
  const Cmp = icons[key] ?? icons.Sparkles;
  return <Cmp strokeWidth={2.4} {...rest} />;
};

export const hasIcon = (name: string) => name in icons;
