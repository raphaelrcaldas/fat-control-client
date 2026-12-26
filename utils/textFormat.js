export function sanitizeText(text) {
   let value = text.trim();
   value = value.toLowerCase();
   value = value.replace("   ", " ");
   value = value.replace("  ", " ");

   return value;
}
