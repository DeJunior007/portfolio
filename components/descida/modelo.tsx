"use client";

// Carregador das peças 3D do AMBIENTE. Peça com registro em modelos.ts troca a versão em código
// pelo .glb; peça sem registro (ou com o arquivo falhando) continua como está em objetos.tsx.
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { RefEstado } from "./mapa";
import { ATO_DA_PECA, Modelo, MODELOS, Peca } from "./modelos";
// objetos.tsx também importa este arquivo: DEGRAUS só pode ser lido dentro de função, nunca no topo do módulo.
import { DEGRAUS } from "./objetos";

// Brilho próprio do modelo: perto do padrão do Mat, para a luz em degraus continuar aparecendo.
export const BRILHO_DO_MODELO = 0.35;

export function escolherModelo(peca: Peca, registro: Partial<Record<Peca, Modelo>> = MODELOS): Modelo | null {
  return registro[peca] ?? null;
}

// Distância, em atos, a partir da qual vale pedir o arquivo: um ato antes, para chegar pronto.
export const PERTO_DO_ATO = 1.2;
export const pertoDaPeca = (peca: Peca, p: number) => Math.abs(p - ATO_DA_PECA[peca]) <= PERTO_DO_ATO;

// Quem acende os materiais no destaque (o Item) precisa saber que a peça trocou.
export const PecaTrocou = createContext<() => void>(() => {});

// O .glb chega sem textura: todo mesh ganha o mesmo material toon, na cor pedida e com os 4 degraus
// dos objetos em código. Devolve o material, que é de quem chamou (um por instância, para o dispose).
export function vestirDeToon(raiz: THREE.Object3D, cor: string, brilho = BRILHO_DO_MODELO): THREE.MeshToonMaterial {
  const material = new THREE.MeshToonMaterial({
    color: cor,
    emissive: cor,
    emissiveIntensity: brilho,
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

// `sempre` é o que continua por cima da peça, em código ou em modelo (as luzes que piscam).
export function PecaDoAmbiente({
  peca,
  cor,
  estado,
  sempre,
  children,
}: {
  peca: Peca;
  cor: string;
  estado: RefEstado;
  sempre?: ReactNode;
  children: ReactNode;
}) {
  const registro = escolherModelo(peca);
  const [chegou, setChegou] = useState(false);
  const [copia, setCopia] = useState<THREE.Object3D | null>(null);
  const trocou = useContext(PecaTrocou);

  useFrame(() => {
    if (registro && !chegou && pertoDaPeca(peca, estado.current.p)) setChegou(true);
  });

  useEffect(() => trocou(), [copia, trocou]);

  useEffect(() => {
    if (!registro || !chegou) return;
    let vivo = true;
    let material: THREE.MeshToonMaterial | null = null;
    carregarModelo(registro.arquivo).then(
      (cena) => {
        if (!vivo) return;
        // cópia por instância: a mesma peça aparece várias vezes, cada uma com a sua cor
        const propria = cena.clone(true);
        material = vestirDeToon(propria, cor, registro.brilho);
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
  }, [registro, chegou, cor]);

  return (
    <>
      {registro && copia ? (
        <group scale={registro.escala} rotation={registro.giro}>
          <primitive object={copia} />
        </group>
      ) : (
        children
      )}
      {sempre}
    </>
  );
}
