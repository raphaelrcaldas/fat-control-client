"use client";

import React from "react";
import { ThemeProvider, createTheme } from "flowbite-react";

/**
 * Tema customizado do Flowbite React
 * Define estilos personalizados para componentes da aplicação
 */
// focus:ring-1: sem largura de ring o "foco" era só a troca de cor da borda
// (1px) — invisível na régua de acessibilidade. Vale para inputs de data
// inclusive, onde o Chromium não dá nenhum outline nativo.
const whiteInputColors = {
   gray: "bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-primary-500 focus:ring-1 focus:ring-primary-500",
};

/**
 * Bases default que precisam ser ZERADAS antes do merge (não apenas
 * sobrescritas), pois trazem utilitários com modificadores que o twMerge não
 * consegue anular numa simples sobreposição. Ver comentário em `table` abaixo.
 */
const clearTheme = {
   table: {
      head: { cell: { base: true } },
      body: { cell: { base: true } },
   },
};

const customTheme = createTheme({
   button: {
      // Sem variante de tamanho por ponteiro: o botão tem a MESMA altura no
      // desktop e no celular (ver `docs/ai/rules/frontend.md`). O
      // `pointer-coarse:min-h-[44px]` que morava aqui era a causa raiz dos
      // controles maiores no mobile em todas as telas.
      // O botão nativo continua disabled, mas recebe o ponteiro para mostrar
      // cursor-wait. Links desabilitados mantêm pointer-events-none.
      base: "rounded-md aria-busy:cursor-wait aria-busy:opacity-100 disabled:aria-busy:pointer-events-auto",
      // Pontas do ButtonGroup no mesmo raio do botão solto (default do
      // Flowbite é rounded-*-lg, destoando do rounded-md do projeto).
      grouped: "first:rounded-s-md last:rounded-e-md",
      // Ação de marca tematizada por org (data-org-theme). Espelha o color
      // `red` do Flowbite trocando a escala por `primary-*`. Usar em botões de
      // ação primária/de marca; `color="red"` fica reservado a perigo/exclusão.
      color: {
         primary:
            "bg-primary-700 text-white hover:bg-primary-800 focus:ring-primary-300 dark:bg-primary-600 dark:hover:bg-primary-700 dark:focus:ring-primary-800",
      },
   },
   alert: {
      // Aviso em âmbar, não no amarelo default do Flowbite: alinha com o âmbar
      // dos ícones de aviso por missão do CEGEP (`text-amber-500`).
      color: {
         warning:
            "border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-200 dark:text-amber-800",
      },
      closeButton: {
         color: {
            warning:
               "bg-amber-50 text-amber-700 hover:bg-amber-100 focus:ring-amber-400 dark:bg-amber-200 dark:text-amber-700 dark:hover:bg-amber-300",
         },
      },
   },
   badge: {
      root: {
         // Chip de identidade/marca tematizado (ex.: unidade do usuário).
         color: {
            primary: "bg-primary-100 text-primary-800",
         },
      },
   },
   checkbox: {
      // 20px em px, num lugar só: tamanho do sistema, abaixo da régua de 24px
      // por decisão (densidade das tabelas). O harness mede checkbox contra
      // 20px — ver `docs/ai/rules/frontend.md`.
      base: "h-[20px] w-[20px]",
      color: {
         primary: "text-primary-600 focus:ring-primary-600",
      },
   },
   spinner: {
      color: {
         primary: "fill-primary-600",
         // Botão preenchido (primary, red, dark) em envio: o arco segue o
         // texto branco do botão. Sem isto se usava `className="fill-white"`
         // sem `color`, contra a regra de sempre passar `color`.
         white: "fill-white text-white/30",
      },
   },
   modal: {
      // Padding no overlay e diálogo do tamanho do cartão: com o default
      // (`h-full p-4` abaixo de `md`) o diálogo cobre a tela do celular e o
      // toque fora não fecha. O `p-0` é obrigatório — o merge só substitui
      // classe conflitante. Ver `docs/ai/notes/frontend-armadilhas.md`.
      root: { base: "p-4", show: { on: "backdrop-blur-xs" } },
      // rounded (não o rounded-lg default): padrão visual do projeto.
      content: { base: "relative h-auto w-full p-0", inner: "rounded" },
      header: {
         base: "border-gray-300",
         close: { base: "rounded" },
      },
   },
   pagination: {
      pages: {
         selector: {
            active:
               "bg-primary-50 text-primary-600 hover:bg-primary-100 hover:text-primary-700",
         },
      },
   },
   table: {
      root: { shadow: "hidden" },
      // py-2 no cabecalho e no corpo: altura de linha e a mesma dos dois lados,
      // e a linha fica na altura do conteudo. O que separa uma linha da outra
      // numa tabela e a regra horizontal, nao o ar em volta do texto.
      head: { cell: { base: "bg-gray-50 px-6 py-2 dark:bg-gray-700" } },
      body: { base: "", cell: { base: "px-6 py-2" } },
      row: { base: "border-gray-200 bg-white" },
   },
   textInput: {
      field: {
         input: {
            colors: whiteInputColors,
            withAddon: { on: "rounded-r", off: "rounded" },
         },
      },
   },
   select: {
      field: {
         select: {
            colors: whiteInputColors,
            withAddon: { on: "rounded-r", off: "rounded" },
         },
      },
   },
   textarea: {
      base: "rounded",
      colors: whiteInputColors,
   },
});

interface FlowbiteThemeProviderProps {
   children: React.ReactNode;
}

/**
 * Provider de tema do Flowbite React
 * Aplica o tema customizado em todos os componentes Flowbite da aplicação
 */
export function FlowbiteThemeProvider({
   children,
}: FlowbiteThemeProviderProps) {
   return (
      <ThemeProvider theme={customTheme} clearTheme={clearTheme}>
         {children}
      </ThemeProvider>
   );
}

export default FlowbiteThemeProvider;
