/** Bloqueia só o caractere que não é letra. Teclas de comando (Enter, Tab,
 *  setas, Esc) têm nome com mais de um caractere e passam. */
export function isValidTrigramaKey(key: string): boolean {
   return key.length > 1 || /^[a-zA-Z]$/.test(key);
}

/**
 * Regras de validação para o campo trigrama
 * Usado com react-hook-form
 */
export const trigramaValidationRules = {
   required: "Trigrama é obrigatório",
   minLength: {
      value: 3,
      message: "Trigrama deve ter 3 letras",
   },
   maxLength: {
      value: 3,
      message: "Trigrama deve ter 3 letras",
   },
};
