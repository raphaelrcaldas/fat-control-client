/**
 * Classes compartilhadas pela edição inline de `users/[id]` (EditableField)
 * e `ops/trip/[id]` (EditableTripField). Strings literais completas: o
 * Tailwind v4 só gera a classe que encontra escrita por inteiro na fonte.
 */

/**
 * Trilho único de largura do editor inline, qualquer que seja o tipo. Cabe
 * o rótulo da opção do select e, no Galaxy S25 (360px), ainda deixa a linha
 * sem quebrar ao lado do chip e dos dois botões.
 */
export const EDITOR_W = "w-full sm:w-[280px]";

/**
 * Peso do texto do controle igual ao da leitura (`font-semibold`). Vai no
 * wrapper porque, no Flowbite 0.12.17, a `className` de `Select`/`TextInput`
 * cai na `div` externa, não no `<select>`/`<input>`. O gatilho do
 * `SearchableSelect` é um `<button aria-haspopup="listbox">`. As opções da
 * lista aberta voltam ao peso normal, e o placeholder (ex.: máscara do
 * telefone) não fica em semibold. A cor (`gray-900`) já vem do tema
 * (`whiteInputColors`).
 */
export const CONTROL_TEXT =
   "[&_select]:font-semibold [&_input]:font-semibold [&_input]:placeholder:font-normal [&_button[aria-haspopup=listbox]]:font-semibold [&_option]:font-normal";
