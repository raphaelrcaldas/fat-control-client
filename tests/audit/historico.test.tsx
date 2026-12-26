// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";
import { AuditListDelta } from "@/components/audit/AuditChanges";
import { Historico } from "@/components/audit/Historico";
import type { UserActionLog } from "services/routes/logs";

afterEach(cleanup);

const actor = {
   id: 240,
   p_g: "TC",
   nome_guerra: "AUDITOR",
   unidade: "11gt",
};

function log(overrides: Partial<UserActionLog>): UserActionLog {
   return {
      id: 1,
      user: actor,
      resource: "ops.tripulantes",
      resource_id: 317,
      action: "create",
      before: null,
      after: null,
      timestamp: "2026-08-31T17:40:13",
      ...overrides,
   };
}

const fieldLabels = { func: "Função", oper: "Operacionalidade" };

function renderHistorico(logs: UserActionLog[]) {
   render(
      <Historico onRetry={vi.fn()} logs={logs} fieldLabels={fieldLabels} />
   );
}

describe("Historico", () => {
   it("create com after preenchido lista os valores novos", () => {
      renderHistorico([
         log({
            action: "create",
            after: JSON.stringify({ func: "pil", oper: "op" }),
         }),
      ]);

      expect(screen.getByTitle("Criado por TC AUDITOR")).not.toBeNull();
      expect(screen.getByText("pil")).not.toBeNull();
      expect(screen.getByText("op")).not.toBeNull();
   });

   it("agrupa por dia, do mais recente ao mais antigo", () => {
      const agora = new Date();
      const ontem = new Date(agora);
      ontem.setDate(agora.getDate() - 1);
      renderHistorico([
         log({ id: 1, timestamp: "2026-01-10T15:00:00" }),
         log({ id: 3, action: "delete", timestamp: agora.toISOString() }),
         log({ id: 2, action: "patch", timestamp: ontem.toISOString() }),
      ]);

      expect(
         screen.getAllByRole("list").map((l) => l.getAttribute("aria-label"))
      ).toEqual(["Hoje", "Ontem", "10/01/2026"]);
      const antigo = screen.getByRole("list", { name: "10/01/2026" });
      expect(within(antigo).getByTitle("Criado por TC AUDITOR")).not.toBeNull();
      expect(antigo.querySelector("time")?.dateTime).toBe(
         "2026-01-10T15:00:00"
      );
   });

   it("a criação informada pela tela fecha a trilha", () => {
      render(
         <Historico
            onRetry={vi.fn()}
            logs={[log({ action: "update" })]}
            createdAt="2026-08-31T17:40:13"
         />
      );

      expect(
         screen.getAllByRole("listitem").map((li) => li.textContent)
      ).toEqual([
         expect.stringContaining("Alterado por TC AUDITOR"),
         expect.stringContaining("Criado por Sistema"),
      ]);
   });

   it("sem resposta da API, espera em vez de dizer que não há registros", () => {
      render(<Historico onRetry={vi.fn()} logs={undefined} />);
      expect(screen.getByText("Carregando histórico…")).not.toBeNull();
      expect(screen.queryByText(/Sem registros/)).toBeNull();
   });

   it("separa os dias pelo horário local, não pelo UTC", () => {
      vi.stubEnv("TZ", "America/Sao_Paulo");
      renderHistorico([
         log({ id: 2, timestamp: "2026-11-01T03:10:00" }),
         log({ id: 1, timestamp: "2026-11-01T02:30:00" }),
      ]);
      vi.unstubAllEnvs();

      expect(
         screen.getAllByRole("list").map((l) => l.getAttribute("aria-label"))
      ).toEqual(["01/11/2026", "31/10/2026"]);
      expect(screen.getByText("23:30")).not.toBeNull();
   });

   it("sem registros, diz isso", () => {
      renderHistorico([]);
      expect(screen.getByText(/^Sem registros de alteração/)).not.toBeNull();
   });

   it("create sem after não lista nada e mostra o rótulo de criado", () => {
      renderHistorico([log({ action: "create", after: null })]);

      expect(screen.getByTitle("Criado por TC AUDITOR")).not.toBeNull();
      expect(screen.queryByText("Função")).toBeNull();
      expect(screen.queryByText("Operacionalidade")).toBeNull();
   });

   it("delete não lista mudanças mesmo com before preenchido", () => {
      renderHistorico([
         log({
            action: "delete",
            before: JSON.stringify({ func: "pil" }),
            after: null,
         }),
      ]);

      expect(screen.getByTitle("Removido por TC AUDITOR")).not.toBeNull();
      expect(screen.queryByText("Função")).toBeNull();
   });

   it("after como texto livre (não-JSON) não derruba o componente nem lista caracteres", () => {
      renderHistorico([
         log({
            action: "update",
            after: "Tentou acessar recurso sem permissão",
         }),
      ]);

      expect(screen.getByTitle("Alterado por TC AUDITOR")).not.toBeNull();
      // Se `Object.keys` tivesse iterado a string, sobrariam nós "0", "1"...
      expect(screen.queryByText("0:")).toBeNull();
   });

   it("after como JSON inválido não derruba o componente", () => {
      renderHistorico([log({ action: "update", after: "{ not: valid json" })]);

      expect(screen.getByTitle("Alterado por TC AUDITOR")).not.toBeNull();
   });

   it("after como array JSON válido é tratado como sem campos (não é objeto)", () => {
      renderHistorico([log({ action: "update", after: "[1,2,3]" })]);

      expect(screen.getByTitle("Alterado por TC AUDITOR")).not.toBeNull();
      expect(screen.queryByText("0:")).toBeNull();
   });

   it("no mesmo instante, o de id maior vem primeiro", () => {
      renderHistorico([
         log({
            id: 5,
            timestamp: "2026-08-31T17:40:13",
            after: JSON.stringify({ func: "cop" }),
         }),
         log({
            id: 2,
            timestamp: "2026-08-31T17:40:13",
            after: JSON.stringify({ func: "pil" }),
         }),
      ]);

      const posicao = screen
         .getByText("cop")
         .compareDocumentPosition(screen.getByText("pil"));

      expect(posicao & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
   });

   it("campo igual dos dois lados aparece só com o valor", () => {
      renderHistorico([
         log({
            action: "update",
            before: JSON.stringify({ func: "pil", oper: "al" }),
            after: JSON.stringify({ func: "pil", oper: "op" }),
         }),
      ]);

      expect(screen.getByText("Função").nextElementSibling?.textContent).toBe(
         "pil"
      );
      expect(screen.getByText("al")).not.toBeNull();
   });

   it("mudança com valor antigo e novo vazios é omitida; com um lado vazio, não", () => {
      renderHistorico([
         log({
            action: "update",
            before: JSON.stringify({ func: "", oper: "" }),
            after: JSON.stringify({ func: null, oper: "op" }),
         }),
      ]);

      // "" -> null: rótulo órfão, sem valor nenhum.
      expect(screen.queryByText("Função")).toBeNull();
      // "" -> "op": só um lado vazio, continua.
      expect(screen.getByText("Operacionalidade")).not.toBeNull();
      expect(screen.getByText("op")).not.toBeNull();
   });

   it("erro com eventos em tela mantém a trilha e avisa em role=status", () => {
      const onRetry = vi.fn();
      render(
         <Historico
            logs={[
               log({
                  action: "update",
                  after: JSON.stringify({ func: "pil" }),
               }),
            ]}
            fieldLabels={fieldLabels}
            isError
            onRetry={onRetry}
         />
      );

      expect(screen.getByTitle("Alterado por TC AUDITOR")).not.toBeNull();
      expect(screen.getByText("pil")).not.toBeNull();
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.getByRole("status").textContent).toContain(
         "Não foi possível atualizar o histórico"
      );

      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      expect(onRetry).toHaveBeenCalledTimes(1);
   });

   it("erro sem carga mostra o alerta, nunca uma trilha só com a criação", () => {
      render(
         <Historico
            onRetry={vi.fn()}
            logs={undefined}
            createdAt="2026-08-31T17:40:13"
            fieldLabels={fieldLabels}
            isError
         />
      );

      expect(screen.getByRole("alert").textContent).toContain(
         "Não foi possível carregar o histórico"
      );
      expect(screen.queryByText(/Criado/)).toBeNull();
   });

   it("só recebe foco quando tem rolagem própria", () => {
      const regiao = () =>
         screen.getByRole("region", { name: "Histórico de alterações" });
      const { rerender } = render(<Historico onRetry={vi.fn()} logs={[]} />);
      expect(regiao().getAttribute("tabindex")).toBeNull();

      rerender(<Historico onRetry={vi.fn()} logs={[]} maxHeight="max-h-48" />);
      expect(regiao().getAttribute("tabindex")).toBe("0");
   });
});

it("AuditListDelta diz o que saiu e o que entrou", () => {
   render(<AuditListDelta added={["2S FULANO"]} removed={["CP BELTRANO"]} />);
   expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "− Removido: CP BELTRANO",
      "+ Adicionado: 2S FULANO",
   ]);
});
