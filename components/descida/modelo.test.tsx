import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { BRILHO_DO_MODELO, carregarModelo, escolherModelo, pertoDaPeca, vestirDeToon } from "./modelo";
import { Modelo, MODELOS, Peca } from "./modelos";
import { DEGRAUS } from "./objetos";

// O jsdom não baixa nem lê .glb: o carregador de verdade dá lugar a um que conta os pedidos.
const pedidos = vi.hoisted(() => [] as string[]);
vi.mock("three/examples/jsm/loaders/GLTFLoader.js", async () => {
  const three = await import("three");
  return {
    GLTFLoader: class {
      async loadAsync(arquivo: string) {
        pedidos.push(arquivo);
        if (arquivo.includes("quebrado")) throw new Error("404");
        const semNormal = new three.BufferGeometry();
        semNormal.setAttribute("position", new three.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
        const scene = new three.Group();
        scene.add(new three.Mesh(semNormal, new three.MeshStandardMaterial()));
        return { scene };
      }
    },
  };
});

describe("escolherModelo", () => {
  it("devolve null quando o registro está vazio", () => {
    expect(escolherModelo("torre", {})).toBeNull();
  });

  it("devolve o registro da peça quando ele existe", () => {
    const torre: Modelo = { arquivo: "/descida/modelos/torre.glb", escala: 1.2, giro: [0, Math.PI / 2, 0] };
    const registro: Partial<Record<Peca, Modelo>> = { torre };
    expect(escolherModelo("torre", registro)).toBe(torre);
    expect(escolherModelo("marco", registro)).toBeNull();
  });

  it("sem registro passado, usa o MODELOS", () => {
    const pecas: Peca[] = ["nucleo", "servico", "coracao", "torre", "marco"];
    for (const peca of pecas) expect(escolherModelo(peca)).toBe(MODELOS[peca] ?? null);
  });
});

describe("pertoDaPeca (o arquivo só é pedido perto do ato da peça)", () => {
  it("a torre do ato 4 fica de fora na abertura e entra um ato antes", () => {
    expect(pertoDaPeca("torre", 0)).toBe(false);
    expect(pertoDaPeca("torre", 2)).toBe(false);
    expect(pertoDaPeca("torre", 3)).toBe(true);
    expect(pertoDaPeca("torre", 4)).toBe(true);
    expect(pertoDaPeca("torre", 6)).toBe(false);
  });
});

describe("vestirDeToon", () => {
  // um modelo como o que vem do .glb: meshes em níveis diferentes, um deles com lista de materiais
  const montar = () => {
    const raiz = new THREE.Group();
    const solta = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: "#ff0000" }));
    const comLista = new THREE.Mesh(new THREE.BoxGeometry(), [
      new THREE.MeshStandardMaterial({ color: "#00ff00" }),
      new THREE.MeshBasicMaterial({ color: "#0000ff" }),
    ]);
    const galho = new THREE.Group();
    const funda = new THREE.Mesh(new THREE.SphereGeometry(), new THREE.MeshStandardMaterial());
    galho.add(funda);
    raiz.add(solta, comLista, galho);
    const malhas: THREE.Mesh[] = [solta, comLista, funda];
    return { raiz, malhas };
  };

  it("troca todo material de todo mesh por toon na cor pedida", () => {
    const { raiz, malhas } = montar();
    const material = vestirDeToon(raiz, "#4cd6c9");

    expect(material).toBeInstanceOf(THREE.MeshToonMaterial);
    for (const malha of malhas) {
      expect(Array.isArray(malha.material)).toBe(false);
      const m = malha.material as THREE.MeshToonMaterial;
      expect(m).toBeInstanceOf(THREE.MeshToonMaterial);
      expect(m.color.getHexString()).toBe("4cd6c9");
      expect(m.emissive.getHexString()).toBe("4cd6c9");
      expect(m.emissiveIntensity).toBe(BRILHO_DO_MODELO);
      expect(m.gradientMap).toBe(DEGRAUS);
    }
  });

  it("usa o brilho do registro quando ele vem", () => {
    const raiz = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    expect(vestirDeToon(raiz, "#6a558f", 0.12).emissiveIntensity).toBe(0.12);
  });

  it("também veste a raiz quando ela é o próprio mesh", () => {
    const raiz = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    const material = vestirDeToon(raiz, "#f2c14e");
    expect(raiz.material).toBe(material);
  });

  it("cada cópia fica com o seu material e a sua cor", () => {
    const { raiz } = montar();
    const uma = raiz.clone(true);
    const outra = raiz.clone(true);
    const amarelo = vestirDeToon(uma, "#f2c14e");
    const verde = vestirDeToon(outra, "#4cd6c9");

    expect(amarelo).not.toBe(verde);
    expect(((uma.children[0] as THREE.Mesh).material as THREE.MeshToonMaterial).color.getHexString()).toBe("f2c14e");
    expect(((outra.children[0] as THREE.Mesh).material as THREE.MeshToonMaterial).color.getHexString()).toBe("4cd6c9");
    // o modelo guardado no cache não é tocado
    expect((raiz.children[0] as THREE.Mesh).material).toBeInstanceOf(THREE.MeshStandardMaterial);
  });
});

describe("carregarModelo", () => {
  it("pede o arquivo uma vez só e entrega o mesmo modelo a todas as instâncias", async () => {
    const [uma, outra] = await Promise.all([
      carregarModelo("/descida/modelos/marco.glb"),
      carregarModelo("/descida/modelos/marco.glb"),
    ]);
    expect(uma).toBe(outra);
    expect(await carregarModelo("/descida/modelos/marco.glb")).toBe(uma);
    expect(pedidos.filter((p) => p === "/descida/modelos/marco.glb")).toHaveLength(1);
    // geometria sem normais ganha normais, senão a luz em degraus não aparece
    expect((uma.children[0] as THREE.Mesh).geometry.getAttribute("normal")).toBeDefined();
  });

  it("arquivo que falha rejeita sem ficar preso no cache", async () => {
    await expect(carregarModelo("/descida/modelos/quebrado.glb")).rejects.toThrow();
    await expect(carregarModelo("/descida/modelos/quebrado.glb")).rejects.toThrow();
    expect(pedidos.filter((p) => p === "/descida/modelos/quebrado.glb")).toHaveLength(2);
  });
});
