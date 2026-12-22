"use client";

// Objetos provisórios, montados com formas simples em código.
// Na versão final cada um dá lugar a um modelo 3D gerado (um por projeto).
import { ReactNode, useCallback, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { acaso, DESVIO_DA_TELA, OBJETO_NA_TELA, RefEstado, suave, V3 } from "./mapa";
import { PecaDoAmbiente, PecaTrocou } from "./modelo";
import { MODELOS } from "./modelos";
import { TELAS } from "./telas";

// Luz em degraus (toon): com a tela em pixels grandes, o 3D lê como pixel art.
export const DEGRAUS = new THREE.DataTexture(new Uint8Array([60, 125, 190, 255]), 4, 1, THREE.RedFormat);
DEGRAUS.minFilter = THREE.NearestFilter;
DEGRAUS.magFilter = THREE.NearestFilter;
DEGRAUS.needsUpdate = true;

// Quanto um objeto está "em cena": 1 quando é o selecionado do ato atual.
export const destaque = (estado: RefEstado, ato: number, quando: string) => {
  const noAto = 1 - Math.min(1, Math.abs(estado.current.p - ato) * 1.6);
  if (noAto <= 0) return 0;
  const escolhida = estado.current.selecao[ato];
  const geral = escolhida !== quando && escolhida === GERAL[ato];
  return noAto * (escolhida === quando ? 1 : geral ? 0.6 : 0.22);
};
const GERAL: Record<number, string> = { 2: "clientes", 3: "produtos", 4: "maquina", 5: "trajetoria" };

// Envolve um objeto: gira devagar e "acende" quando é a vez dele.
export function Item({
  ato,
  quando,
  pos,
  estado,
  gira = 0.3,
  children,
}: {
  ato: number;
  quando: string;
  pos: V3;
  estado: RefEstado;
  gira?: number;
  children: ReactNode;
}) {
  const corpo = useRef<THREE.Group>(null!);
  const materiais = useRef<Array<{ m: THREE.MeshToonMaterial; base: number }>>([]);

  // roda na montagem e de novo quando um modelo do Tripo entra no lugar da peça em código
  const recolher = useCallback(() => {
    if (!corpo.current) return;
    const lista: Array<{ m: THREE.MeshToonMaterial; base: number }> = [];
    corpo.current.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshToonMaterial | undefined;
      if (!m || !("emissiveIntensity" in m)) return;
      // o brilho de origem fica no material: na segunda volta ele já está escurecido
      const base: number = (m.userData.brilhoDeOrigem ??= m.emissiveIntensity);
      lista.push({ m, base });
    });
    materiais.current = lista;
  }, []);

  useEffect(recolher, [recolher]);

  useFrame((_, dt) => {
    const d = suave(destaque(estado, ato, quando));
    // projeto com tela de verdade: escolhido, o objeto vira ícone encostado na moldura (lugar em mapa.ts)
    const tela = TELAS[quando];
    const lado = tela ? d : 0;
    corpo.current.scale.setScalar(
      THREE.MathUtils.damp(corpo.current.scale.x, (0.8 + 0.34 * d) * (1 - 0.5 * lado), 4, dt),
    );
    if (tela) {
      const desvio = DESVIO_DA_TELA[tela.moldura];
      const assento = OBJETO_NA_TELA[tela.moldura];
      const p = corpo.current.position;
      p.x = THREE.MathUtils.damp(p.x, (desvio.x + assento.x) * lado, 4, dt);
      p.y = THREE.MathUtils.damp(p.y, (desvio.y + assento.y) * lado, 4, dt);
      p.z = THREE.MathUtils.damp(p.z, 0.5 * lado, 4, dt);
    }
    corpo.current.rotation.y += dt * gira * (0.4 + d);
    for (const { m, base } of materiais.current) {
      m.emissiveIntensity = THREE.MathUtils.damp(m.emissiveIntensity, base * (0.12 + 0.6 * d), 5, dt);
    }
  });

  return (
    <group position={pos}>
      <group ref={corpo}>
        <PecaTrocou.Provider value={recolher}>{children}</PecaTrocou.Provider>
      </group>
    </group>
  );
}

// metal e aspero ficam na assinatura para a troca futura por material físico.
const Mat = ({
  cor,
  brilho = 0.35,
}: {
  cor: string;
  brilho?: number;
  metal?: number;
  aspero?: number;
}) => <meshToonMaterial color={cor} emissive={cor} emissiveIntensity={brilho} gradientMap={DEGRAUS} />;

// Ato 0: peças soltas que se montam ao abrir e se soltam ao descer.
export function Nucleo({ estado }: { estado: RefEstado }) {
  const QTD = 84;
  const pecas = useRef<THREE.InstancedMesh>(null);
  const miolo = useRef<THREE.Mesh>(null);
  const gaiola = useRef<THREE.Mesh>(null);
  const inicio = useRef<number | null>(null);
  const aux = useMemo(() => new THREE.Object3D(), []);
  const dados = useMemo(
    () =>
      Array.from({ length: QTD }, (_, i) => {
        const dir = new THREE.Vector3().setFromSphericalCoords(
          1,
          Math.acos(1 - (2 * (i + 0.5)) / QTD),
          i * 2.399963,
        );
        return {
          casa: dir.clone().multiplyScalar(2.05),
          longe: dir
            .clone()
            .multiplyScalar(8 + acaso(i) * 9)
            .add(new THREE.Vector3(0, acaso(i + 7) * 8 - 4, 0)),
          giro: acaso(i + 3) * 6.28,
          tam: 0.1 + acaso(i + 11) * 0.16,
        };
      }),
    [],
  );

  useFrame(({ clock }) => {
    // com o modelo carregado as peças em código saem de cena e os refs ficam vazios
    const montadas = pecas.current;
    const centro = miolo.current;
    const grade = gaiola.current;
    if (!montadas || !centro || !grade) return;
    if (inicio.current === null) inicio.current = clock.elapsedTime;
    const t = clock.elapsedTime - inicio.current;
    const monta = suave(t / 3);
    const solta = suave(Math.max(0, estado.current.p) * 1.15);
    const k = monta * (1 - solta);
    dados.forEach((d, i) => {
      aux.position.lerpVectors(d.longe, d.casa, k);
      aux.rotation.set(d.giro + t * 0.5, d.giro * 2 + t * 0.35, 0);
      aux.scale.setScalar(d.tam * (0.7 + 0.5 * k));
      aux.updateMatrix();
      montadas.setMatrixAt(i, aux.matrix);
    });
    montadas.instanceMatrix.needsUpdate = true;
    montadas.rotation.y = t * 0.1;
    centro.rotation.set(t * 0.25, t * 0.4, 0);
    centro.scale.setScalar(0.25 + 0.75 * k);
    grade.rotation.set(-t * 0.12, -t * 0.2, 0);
    grade.scale.setScalar(0.4 + 0.6 * k);
  });

  return (
    <PecaDoAmbiente peca="nucleo" cor="#b794ff" estado={estado}>
      <group scale={0.74}>
        <instancedMesh ref={pecas} args={[undefined, undefined, QTD]}>
          <tetrahedronGeometry args={[1, 0]} />
          <Mat cor="#b794ff" brilho={0.55} />
        </instancedMesh>
        <mesh ref={miolo}>
          <icosahedronGeometry args={[1.05, 0]} />
          <Mat cor="#7c4dff" brilho={0.8} metal={0.4} aspero={0.3} />
        </mesh>
        <mesh ref={gaiola}>
          <icosahedronGeometry args={[1.55, 1]} />
          <meshBasicMaterial color="#d6c4ff" wireframe transparent opacity={0.35} />
        </mesh>
      </group>
    </PecaDoAmbiente>
  );
}

// Ato 1: o aro e os satélites do retrato. A foto em si é uma imagem HTML por cima,
// para nunca ficar pixelada (pedido do Pedro).
export function Retrato() {
  const aro = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    aro.current.rotation.z = clock.elapsedTime * 0.25;
  });
  return (
    <group>
      <mesh>
        <circleGeometry args={[1.25, 48]} />
        <meshBasicMaterial color="#0b1028" />
      </mesh>
      <mesh position={[0, 0, -0.05]}>
        <torusGeometry args={[1.36, 0.045, 12, 64]} />
        <Mat cor="#8fb4ff" brilho={1.2} />
      </mesh>
      <group ref={aro}>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            position={[Math.cos((i * Math.PI * 2) / 3) * 1.85, Math.sin((i * Math.PI * 2) / 3) * 1.85, 0]}
          >
            <octahedronGeometry args={[0.14, 0]} />
            <Mat cor="#cfe0ff" brilho={1.4} />
          </mesh>
        ))}
        <mesh>
          <torusGeometry args={[1.85, 0.008, 6, 96]} />
          <meshBasicMaterial color="#8fb4ff" transparent opacity={0.4} />
        </mesh>
      </group>
    </group>
  );
}

export function Joia() {
  return (
    <group>
      <mesh position={[0, 0.25, 0]} scale={[0.8, 1.05, 0.8]}>
        <octahedronGeometry args={[0.85, 0]} />
        <Mat cor="#f2c14e" brilho={0.55} metal={0.85} aspero={0.2} />
      </mesh>
      <mesh position={[0, -0.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.55, 0.09, 10, 40]} />
        <Mat cor="#ffe6a3" brilho={0.3} metal={0.9} aspero={0.25} />
      </mesh>
    </group>
  );
}

export function Claquete() {
  return (
    <group>
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[1.9, 1.15, 0.14]} />
        <Mat cor="#6b5335" brilho={0.35} />
      </mesh>
      <group position={[-0.95, 0.42, 0]} rotation={[0, 0, 0.32]}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} position={[0.16 + i * 0.32, 0.14, 0]}>
            <boxGeometry args={[0.3, 0.26, 0.15]} />
            <Mat cor={i % 2 ? "#3d2e1c" : "#ffd98a"} brilho={i % 2 ? 0.2 : 0.9} />
          </mesh>
        ))}
      </group>
      <mesh position={[0, -0.2, 0.1]} rotation={[0, 0, -Math.PI / 2]}>
        <coneGeometry args={[0.3, 0.42, 3]} />
        <Mat cor="#ffb347" brilho={1.3} />
      </mesh>
    </group>
  );
}

export function Aliancas() {
  return (
    <group>
      <mesh position={[-0.38, 0, 0]} rotation={[0.35, 0.5, 0]}>
        <torusGeometry args={[0.62, 0.1, 12, 48]} />
        <Mat cor="#f2c14e" brilho={0.5} metal={0.9} aspero={0.2} />
      </mesh>
      <mesh position={[0.38, 0, 0]} rotation={[-0.35, -0.5, 0]}>
        <torusGeometry args={[0.62, 0.1, 12, 48]} />
        <Mat cor="#ffb0a8" brilho={0.5} metal={0.9} aspero={0.2} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <octahedronGeometry args={[0.16, 0]} />
        <Mat cor="#fff3d1" brilho={1.6} />
      </mesh>
    </group>
  );
}

export function Halter() {
  return (
    <group rotation={[0, 0, 0.35]}>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 2.1, 10]} />
        <Mat cor="#c9d6d4" brilho={0.15} metal={0.8} aspero={0.3} />
      </mesh>
      {[-1, 1].map((lado) => (
        <group key={lado} position={[lado * 0.85, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.52, 0.52, 0.2, 8]} />
            <Mat cor="#4cd6c9" brilho={0.7} />
          </mesh>
          <mesh position={[0, lado * -0.2, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.18, 8]} />
            <Mat cor="#2a9d92" brilho={0.45} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Livro() {
  return (
    <group rotation={[0.5, 0, 0]}>
      {[-1, 1].map((lado) => (
        <group key={lado} rotation={[0, 0, lado * 0.28]} position={[lado * 0.02, 0, 0]}>
          <mesh position={[lado * 0.56, 0, 0]}>
            <boxGeometry args={[1.1, 0.08, 1.45]} />
            <Mat cor="#3f7fe0" brilho={0.4} />
          </mesh>
          <mesh position={[lado * 0.56, 0.07, 0]}>
            <boxGeometry args={[1.0, 0.07, 1.33]} />
            <Mat cor="#eef4ff" brilho={0.55} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.5, 0]}>
        <octahedronGeometry args={[0.14, 0]} />
        <Mat cor="#9fd0ff" brilho={1.6} />
      </mesh>
    </group>
  );
}

export function Rolo() {
  return (
    <group rotation={[Math.PI / 2 - 0.5, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.95, 0.95, 0.18, 10]} />
        <Mat cor="#ff7a45" brilho={0.45} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[0.2, 0.2, 0.3, 10]} />
        <Mat cor="#ffe1c9" brilho={1.2} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[Math.cos((i * Math.PI * 2) / 5) * 0.56, 0.02, Math.sin((i * Math.PI * 2) / 5) * 0.56]}
        >
          <cylinderGeometry args={[0.17, 0.17, 0.24, 8]} />
          <Mat cor="#3a1a0c" brilho={0.05} />
        </mesh>
      ))}
    </group>
  );
}

// Tensura SMP: uma picareta e lascas de minério flutuando.
export function Picareta() {
  const lascas = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    lascas.current.children.forEach((l, i) => {
      l.position.y = [-0.35, 0.1, -0.6][i] + Math.sin(clock.elapsedTime * 1.6 + i * 2) * 0.1;
      l.rotation.x = l.rotation.y = clock.elapsedTime * (0.6 + i * 0.25);
    });
  });
  return (
    <group rotation={[0, -0.4, 0]}>
      <group rotation={[0, 0, 0.55]}>
        <mesh position={[0, -0.12, 0]}>
          <boxGeometry args={[0.16, 1.7, 0.16]} />
          <Mat cor="#8a5a2b" brilho={0.25} />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[0.9, 0.24, 0.22]} />
          <Mat cor="#6fe3d6" brilho={0.9} />
        </mesh>
        <mesh position={[-0.58, 0.6, 0]} rotation={[0, 0, 0.6]}>
          <boxGeometry args={[0.44, 0.2, 0.2]} />
          <Mat cor="#4cd6c9" brilho={0.8} />
        </mesh>
        <mesh position={[0.58, 0.6, 0]} rotation={[0, 0, -0.6]}>
          <boxGeometry args={[0.44, 0.2, 0.2]} />
          <Mat cor="#4cd6c9" brilho={0.8} />
        </mesh>
        <mesh position={[0, 0.72, 0]}>
          <boxGeometry args={[0.26, 0.34, 0.28]} />
          <Mat cor="#2a9d92" brilho={0.4} />
        </mesh>
      </group>
      <group ref={lascas}>
        <mesh position={[0.85, -0.35, 0.2]}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <Mat cor="#b794ff" brilho={1.2} />
        </mesh>
        <mesh position={[1.1, 0.1, -0.2]}>
          <boxGeometry args={[0.2, 0.2, 0.2]} />
          <Mat cor="#f2c14e" brilho={1.4} />
        </mesh>
        <mesh position={[0.55, -0.6, -0.3]}>
          <boxGeometry args={[0.16, 0.16, 0.16]} />
          <Mat cor="#7fd1ff" brilho={1.4} />
        </mesh>
      </group>
    </group>
  );
}

export function Orbe() {
  const a = useRef<THREE.Mesh>(null!);
  const b = useRef<THREE.Mesh>(null!);
  useFrame(({ clock }) => {
    a.current.rotation.set(clock.elapsedTime * 0.9, 0.4, 0);
    b.current.rotation.set(0.6, clock.elapsedTime * 0.7, 1.1);
  });
  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[0.55, 1]} />
        <Mat cor="#d6338a" brilho={1} />
      </mesh>
      <mesh ref={a}>
        <torusGeometry args={[0.95, 0.035, 8, 64]} />
        <Mat cor="#ff9bd0" brilho={1.3} />
      </mesh>
      <mesh ref={b}>
        <torusGeometry args={[1.2, 0.025, 8, 64]} />
        <Mat cor="#2f8f6b" brilho={1.1} />
      </mesh>
    </group>
  );
}

export function Blocos() {
  return (
    <group rotation={[0.2, 0.5, 0]}>
      {[0, 1, 2, 3].map((i) => (
        <group key={i} position={[(i % 2) * 0.22 - 0.11, i * 0.5 - 0.75, 0]}>
          <mesh>
            <boxGeometry args={[1.25, 0.36, 0.95]} />
            <Mat cor="#16382d" brilho={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.48]}>
            <boxGeometry args={[1.05, 0.06, 0.02]} />
            <Mat cor="#5dffb0" brilho={1.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

export function Servico({ cor, estado }: { cor: string; estado: RefEstado }) {
  return (
    <PecaDoAmbiente peca="servico" cor={cor} estado={estado}>
      <group>
        <mesh>
          <boxGeometry args={[1.5, 1.1, 1.5]} />
          <Mat cor="#21142e" brilho={0.15} />
        </mesh>
        <mesh position={[0, 0.58, 0]}>
          <boxGeometry args={[1.3, 0.07, 1.3]} />
          <Mat cor={cor} brilho={1.4} />
        </mesh>
        <mesh position={[0, 0.1, 0.76]}>
          <boxGeometry args={[1.0, 0.05, 0.02]} />
          <Mat cor={cor} brilho={1.6} />
        </mesh>
      </group>
    </PecaDoAmbiente>
  );
}

export function CoracaoDoHarness({ estado }: { estado: RefEstado }) {
  const fora = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    fora.current?.rotation.set(clock.elapsedTime * 0.3, clock.elapsedTime * 0.45, 0);
  });
  return (
    <PecaDoAmbiente peca="coracao" cor="#88a4d8" estado={estado}>
      <group>
        <mesh>
          <octahedronGeometry args={[0.7, 0]} />
          <Mat cor="#88a4d8" brilho={1.3} />
        </mesh>
        <mesh ref={fora}>
          <octahedronGeometry args={[1.25, 0]} />
          <meshBasicMaterial color="#b9c9ee" wireframe transparent opacity={0.55} />
        </mesh>
      </group>
    </PecaDoAmbiente>
  );
}

export function Torre({ cor, estado }: { cor: string; estado: RefEstado }) {
  const luzes = useRef<THREE.Group>(null);
  // logo à frente da caixa em código ou do rack do Tripo
  const frente = MODELOS.torre?.frente ?? 0.66;
  // o rack do Tripo perde altura para a antena: as fileiras ficam mais juntas
  const [topo, passo] = MODELOS.torre ? [0.95, 0.5] : [1.35, 0.62];
  useFrame(({ clock }) => {
    luzes.current?.children.forEach((luz, i) => {
      const liga = Math.sin(clock.elapsedTime * (2 + acaso(i) * 4) + i) > -0.2;
      luz.visible = liga;
    });
  });
  return (
    <PecaDoAmbiente
      peca="torre"
      cor="#6a558f"
      estado={estado}
      sempre={
        <group ref={luzes}>
          {Array.from({ length: 10 }, (_, i) => (
            <mesh key={i} position={[(i % 2 ? 0.3 : -0.3), topo - Math.floor(i / 2) * passo, frente]}>
              <boxGeometry args={[0.36, 0.07, 0.02]} />
              <meshBasicMaterial color={cor} toneMapped={false} />
            </mesh>
          ))}
        </group>
      }
    >
      <mesh>
        <boxGeometry args={[1.3, 3.4, 1.3]} />
        <Mat cor="#191225" brilho={0.1} />
      </mesh>
    </PecaDoAmbiente>
  );
}

export function Marco({ cor, estado }: { cor: string; estado: RefEstado }) {
  return (
    <PecaDoAmbiente peca="marco" cor={cor} estado={estado}>
      <group>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.62, 0.05, 8, 40]} />
          <Mat cor={cor} brilho={1.2} />
        </mesh>
        <mesh>
          <octahedronGeometry args={[0.24, 0]} />
          <Mat cor="#ffffff" brilho={1.1} />
        </mesh>
      </group>
    </PecaDoAmbiente>
  );
}

// Linha pontilhada com pulso, do serviço até quem o consome.
export function Ligacao({ de, ate, cor, estado }: { de: V3; ate: V3; cor: string; estado: RefEstado }) {
  const linha = useMemo(() => {
    const a = new THREE.Vector3(...de);
    const b = new THREE.Vector3(...ate);
    const meio = a.clone().lerp(b, 0.5).add(new THREE.Vector3((a.x - b.x) * 0.25 - 1.5, 0, 2.5));
    const pontos = new THREE.QuadraticBezierCurve3(a, meio, b).getPoints(48);
    const geo = new THREE.BufferGeometry().setFromPoints(pontos);
    const mat = new THREE.LineDashedMaterial({
      color: cor,
      dashSize: 0.6,
      gapSize: 0.45,
      transparent: true,
      opacity: 0,
    });
    const obj = new THREE.Line(geo, mat);
    obj.computeLineDistances();
    return obj;
  }, [de, ate, cor]);

  useEffect(
    () => () => {
      linha.geometry.dispose();
      (linha.material as THREE.Material).dispose();
    },
    [linha],
  );

  useFrame((_, dt) => {
    const p = estado.current.p;
    const dentro = p > 3.3 && p < 4.7 ? 1 : 0.15;
    const mat = linha.material as THREE.LineDashedMaterial & { dashOffset: number };
    mat.opacity = THREE.MathUtils.damp(mat.opacity, dentro, 3, dt);
    mat.dashOffset -= dt * 1.6;
  });

  return <primitive object={linha} />;
}
