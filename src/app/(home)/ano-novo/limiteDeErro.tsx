"use client";

import { Component } from "react";

/** Um erro na saudação não derruba o layout: ela some e a aplicação segue. */
export class LimiteDeErro extends Component<
   { children: React.ReactNode },
   { falhou: boolean }
> {
   state = { falhou: false };

   static getDerivedStateFromError() {
      return { falhou: true };
   }

   render() {
      return this.state.falhou ? null : this.props.children;
   }
}
