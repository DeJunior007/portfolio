"use client";

// Carregador das peças 3D do AMBIENTE. Peça com registro em modelos.ts troca a versão em código
// pelo .glb; peça sem registro (ou com o arquivo falhando) continua como está em objetos.tsx.
import { ReactNode, useEffect, useState } from "react";
import * as THREE from "three";
import { Modelo, MODELOS, Peca } from "./modelos";
// objetos.tsx também importa este arquivo: DEGRAUS só pode ser lido dentro de função, nunca no topo do módulo.
import { DEGRAUS } from "./objetos";

// Brilho próprio do modelo: perto do padrão do Mat, para a luz em degraus continuar aparecendo.
export const BRILHO_DO_MODELO = 0.35;

export function escolherModelo(peca: Peca, registro: Partial<Record<Peca, Modelo>> = MODELOS): Modelo | null {
  return registro[peca] ?? null;
}

// O .glb chega sem textura: todo mesh ganha o mesmo material toon, na cor pedida e com os 4 degraus
// dos objetos em código. Devolve o material, que é de quem chamou (um por instância, para o dispose).
export function vestirDeToon(raiz: THREE.Object3D, cor: string): THREE.MeshToonMaterial {
  const material = new THREE.MeshToonMaterial({
    color: cor,
    emissive: cor,
    emissiveIntensity: BRILHO_DO_MODELO,
    gradientMap: DEGRAUS,
  });
  raiz.traverse((o) => {
    const malha = o as THREE.Mesh;
    if (malha.isMesh) malha.material = material;
  });
  return material;
}

// Um pedido por arquivo, dividido entre todas as instâncias da peça.
const CACHE = new Map<string, Promise<THREE.Group>>();

export function carregarModelo(arquivo: string): Promise<THREE.Group> {
  const guardado = CACHE.get(arquivo);
  if (guardado) return guardado;
  // o carregador só entra no pacote de quem tem modelo: com o registro vazio, nada é baixado
  const pedido = import("three/examples/jsm/loaders/GLTFLoader.js")
    .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(arquivo))
    .then((gltf) => {
      // a luz em degraus precisa de normais; a geometria é a mesma em todas as cópias
      gltf.scene.traverse((o) => {
        const malha = o as THREE.Mesh;
        if (malha.isMesh && !malha.geometry.getAttribute("normal")) malha.geometry.computeVertexNormals();
      });
      return gltf.scene;
    });
  CACHE.set(arquivo, pedido);
  // falhou: sai do cache para a próxima montagem tentar de novo
  pedido.catch(() => {
    if (CACHE.get(arquivo) === pedido) CACHE.delete(arquivo);
  });
  return pedido;
}

export function PecaDoAmbiente({ peca, cor, children }: { peca: Peca; cor: string; children: ReactNode }) {
  const registro = escolherModelo(peca);
  const [copia, setCopia] = useState<THREE.Object3D | null>(null);

  useEffect(() => {
    if (!registro) return;
    let vivo = true;
    let material: THREE.MeshToonMaterial | null = null;
    carregarModelo(registro.arquivo).then(
      (cena) => {
        if (!vivo) return;
        // cópia por instância: a mesma peça aparece várias vezes, cada uma com a sua cor
        const propria = cena.clone(true);
        material = vestirDeToon(propria, cor);
        setCopia(propria);
      },
      () => {
        // arquivo faltando ou quebrado: fica a peça em código, sem derrubar a cena
      },
    );
    return () => {
      vivo = false;
      setCopia(null);
      material?.dispose();
    };
  }, [registro, cor]);

  if (!registro || !copia) return <>{children}</>;
  return (
    <group scale={registro.escala} rotation={registro.giro}>
      <primitive object={copia} />
    </group>
  );
}
