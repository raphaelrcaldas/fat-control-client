// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

// `<Link>` navega no cliente e não remonta o AuthProvider; a página não pode
// usá-lo. Se usar, o render quebra.
vi.mock("next/link", () => ({
   default: () => {
      throw new Error("/403 não deve usar next/link");
   },
}));

import ForbiddenPage from "@/app/(home)/403/page";

afterEach(cleanup);

describe("/403", () => {
   it("Voltar ao início é âncora comum para /, com recarga real", () => {
      render(<ForbiddenPage />);
      const link = screen.getByText("Voltar ao início").closest("a");
      expect(link?.getAttribute("href")).toBe("/");
   });
});
