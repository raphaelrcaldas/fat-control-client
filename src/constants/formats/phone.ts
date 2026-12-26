import { format as maskFormat } from "@react-input/mask";

const phoneOptions10 = {
   mask: "(__) ____-____",
   replacement: { _: /\d/ },
};

const phoneOptions11 = {
   mask: "(__) _____-____",
   replacement: { _: /\d/ },
};

export function formatPhone(digits: string): string {
   const clean = digits.replace(/\D/g, "");
   if (!clean) return "";
   if (clean.length <= 10) return maskFormat(clean, phoneOptions10);
   return maskFormat(clean, phoneOptions11);
}
