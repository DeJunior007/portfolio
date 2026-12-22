"use client";

import { Component, ReactNode } from "react";

// Barreira de erro em volta da cena 3D. Se o navegador recusa criar o contexto WebGL, o <Canvas> lança
// um erro que, sem ninguém para segurar, desmonta a página inteira. Aqui ele só apaga a cena e avisa.
// Não se recupera sozinha: para tentar de novo, quem usa troca a `key`.
export class GuardaDaCena extends Component<{ aoFalhar: () => void; children: ReactNode }, { falhou: boolean }> {
  state = { falhou: false };
  private avisou = false;

  static getDerivedStateFromError() {
    return { falhou: true };
  }

  componentDidCatch() {
    // dois erros na mesma montagem chegam aqui duas vezes, mas contam como uma falha só
    if (this.avisou) return;
    this.avisou = true;
    this.props.aoFalhar();
  }

  render() {
    return this.state.falhou ? null : this.props.children;
  }
}
