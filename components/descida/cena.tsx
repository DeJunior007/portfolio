"use client";

import { MutableRefObject, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ATOS } from "@/content/descida";
import {
  acaso,
  CHAO_DA_MAQUINA,
  FOCO_DE,
  LIGACOES,
  LUGAR,
  DESVIO_DA_TELA,
  MEDIDA_DA_TELA,
  ORBITAS,
  POSE,
  RefEstado,
  ROTULOS,
  suave,
  V3,
} from "./mapa";
import { TELAS } from "./telas";
import { instante } from "./transicao";
import {
  Aliancas,
  Blocos,
  Claquete,
  CoracaoDoHarness,
  Picareta,
  destaque,
  Halter,
  Item,
  Joia,
  Ligacao,
  Livro,
  Marco,
  Nucleo,
  Orbe,
  Retrato,
  Rolo,
  Servico,
  Torre,
} from "./objetos";

export type RefRotulos = MutableRefObject<Record<string, HTMLElement | null>>;

const COR = (ato: number) => ATOS[ato].cor;
const FUNDOS = ATOS.map((a) => new THREE.Color(a.fundo));
const LUZES = ATOS.map((a) => new THREE.Color(a.cor));
const ULTIMO = ATOS.length - 1;

function Camera({ estado, pixel }: { estado: RefEstado; pixel: number }) {
  const { camera, scene, gl } = useThree();
  const olha = useRef(new THREE.Vector3(...POSE.capa.olha));
  const luz = useRef<THREE.PointLight>(null!);
  const mosaico = useRef(1);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const c = useMemo(() => new THREE.Vector3(), []);
  const cor = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    camera.position.set(...POSE.capa.cam);
    scene.fog = new THREE.Fog(ATOS[0].fundo, 12, 58);
  }, [camera, scene]);

  useFrame(({ clock }, dt) => {
    const agora = performance.now();
    const t = instante(estado.current, agora);
    // A cena inteira segue a posição animada da troca, não o scroll.
    estado.current.p = t.pa;
    const p = Math.min(ULTIMO, Math.max(0, t.pa));
    const i = Math.min(ULTIMO - 1, Math.floor(p));
    const f = p - i;
    const de = POSE[estado.current.selecao[i]];
    const para = POSE[estado.current.selecao[i + 1]];
    const k = 1 - Math.exp(-dt * (t.ativa ? 14 : 3.6));
    const tempo = clock.elapsedTime;

    // posição: caminho da troca, mais um balanço lento, o mouse e o tremor da chegada
    a.fromArray(de.cam).lerp(b.fromArray(para.cam), f);
    a.x += Math.sin(tempo * 0.33) * 0.3 + estado.current.mouse.x * 0.4;
    a.y += Math.sin(tempo * 0.47) * 0.14 - estado.current.mouse.y * 0.22 + Math.sin(agora * 0.11) * t.tremor * 0.16;
    a.z += Math.sin(tempo * 0.21) * 0.25 - t.tremor * 0.5;
    camera.position.lerp(a, k);

    c.fromArray(de.olha).lerp(b.fromArray(para.olha), f);
    c.x += Math.sin(tempo * 0.33) * 0.08;
    olha.current.lerp(c, k);
    camera.lookAt(olha.current);
    // rola de leve no mergulho
    camera.rotation.z += Math.sin(t.u * Math.PI) * 0.1 * t.vel * t.dir;

    // a lente abre com a velocidade e fecha num soco na chegada
    const lente = camera as THREE.PerspectiveCamera;
    const alvoFov = 45 + 26 * t.vel - 5 * t.tremor;
    lente.fov += (alvoFov - lente.fov) * Math.min(1, dt * 10);
    lente.updateProjectionMatrix();
    camera.updateMatrixWorld();

    // mosaico: os pixels do 3D crescem no meio da troca
    if (t.mosaico !== mosaico.current) {
      mosaico.current = t.mosaico;
      gl.setPixelRatio(1 / (pixel * t.mosaico));
    }

    cor.lerpColors(FUNDOS[i], FUNDOS[i + 1], f);
    (scene.fog as THREE.Fog).color.copy(cor);
    luz.current.position.copy(camera.position);
    luz.current.color.lerpColors(LUZES[i], LUZES[i + 1], f);
  });

  return <pointLight ref={luz} intensity={60} distance={32} decay={1.6} />;
}

function Poeira() {
  const pontos = useRef<THREE.Points>(null!);
  const geo = useMemo(() => {
    const QTD = 900;
    const pos = new Float32Array(QTD * 3);
    for (let i = 0; i < QTD; i++) {
      const raio = 6 + acaso(i) * 26;
      const ang = acaso(i + 0.5) * Math.PI * 2;
      pos[i * 3] = Math.cos(ang) * raio;
      pos[i * 3 + 1] = 12 - acaso(i + 0.25) * 150;
      pos[i * 3 + 2] = Math.sin(ang) * raio - 6;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  useFrame((_, dt) => {
    pontos.current.rotation.y += dt * 0.012;
  });
  // Tamanho fixo de 1 pixel da tela em baixa resolução: vira estrela em pixel.
  return (
    <points ref={pontos} geometry={geo}>
      <pointsMaterial color="#cfd6ff" size={1} sizeAttenuation={false} transparent opacity={0.8} depthWrite={false} />
    </points>
  );
}

// Leva a posição dos objetos para os rótulos em HTML, que ficam nítidos por cima do 3D.
function Projetor({ estado, rotulos }: { estado: RefEstado; rotulos: RefRotulos }) {
  const { camera, size } = useThree();
  const v = useMemo(() => new THREE.Vector3(), []);
  const borda = useMemo(() => new THREE.Vector3(), []);
  const centro = useMemo(() => new THREE.Vector3(), []);
  const por = (el: HTMLElement | null, opacidade: number) => {
    if (!el) return;
    const visivel = opacidade > 0.02 && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
    if (!visivel) {
      el.style.opacity = "0";
      return;
    }
    const x = Math.round((v.x * 0.5 + 0.5) * size.width);
    const y = Math.round((-v.y * 0.5 + 0.5) * size.height);
    el.style.opacity = String(opacidade);
    el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -100%)`;
  };
  useFrame(({ clock }) => {
    const parado = instante(estado.current, performance.now()).ativa ? 0 : 1;
    for (const r of ROTULOS) {
      const noAto = (1 - Math.min(1, Math.abs(estado.current.p - r.ato) * 2.2)) * parado;
      const lugar = LUGAR[r.id];
      v.set(lugar[0], lugar[1] + r.sobe, lugar[2]).project(camera);
      const d = destaque(estado, r.ato, r.quando);
      por(rotulos.current[r.id], noAto * Math.max(0.4, Math.min(1, d * 1.4)));
    }
    // onde está o objeto selecionado, para as faíscas da camada de efeitos
    const escolhida = estado.current.selecao[Math.min(ULTIMO, Math.max(0, Math.round(estado.current.p)))];
    const lugarDoFoco = LUGAR[FOCO_DE[escolhida] ?? escolhida];
    if (lugarDoFoco && escolhida !== "capa" && escolhida !== "fim") {
      v.set(...lugarDoFoco).project(camera);
      estado.current.foco.x = (v.x * 0.5 + 0.5) * size.width;
      estado.current.foco.y = (-v.y * 0.5 + 0.5) * size.height;
      estado.current.foco.ok = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
    } else {
      estado.current.foco.ok = false;
    }
    // a moldura com a tela de verdade do projeto escolhido
    const moldura = estado.current.tela;
    const registro = TELAS[escolhida];
    if (registro && parado && lugarDoFoco) {
      const medida = MEDIDA_DA_TELA[registro.moldura];
      const desvio = DESVIO_DA_TELA[registro.moldura];
      centro.set(lugarDoFoco[0] + desvio.x, lugarDoFoco[1] + desvio.y, lugarDoFoco[2]);
      v.copy(centro).project(camera);
      const cx = (v.x * 0.5 + 0.5) * size.width;
      const cy = (-v.y * 0.5 + 0.5) * size.height;
      const naFrente = v.z < 1;
      borda.set(medida.larg / 2, 0, 0).applyQuaternion(camera.quaternion).add(centro).project(camera);
      const meiaLarg = Math.abs((borda.x * 0.5 + 0.5) * size.width - cx);
      const meiaAlt = meiaLarg * (medida.alt / medida.larg);
      moldura.id = escolhida;
      moldura.x = cx - meiaLarg;
      moldura.y = cy - meiaAlt;
      moldura.w = meiaLarg * 2;
      moldura.h = meiaAlt * 2;
      const ato = Math.min(ULTIMO, Math.max(0, Math.round(estado.current.p)));
      moldura.ok = naFrente && meiaLarg > 20 && destaque(estado, ato, escolhida) > 0.85;
    } else {
      moldura.id = null;
      moldura.ok = false;
    }
    // a foto, nítida, acompanha o aro do 3D
    const foto = rotulos.current.foto;
    if (foto) {
      const { escala, giro } = retratoAgora(estado);
      v.set(...LUGAR.quem).project(camera);
      const cx = (v.x * 0.5 + 0.5) * size.width;
      const cy = (-v.y * 0.5 + 0.5) * size.height;
      const naFrente = v.z < 1;
      borda.set(1.25, 0, 0).applyQuaternion(camera.quaternion).add(centro.set(...LUGAR.quem)).project(camera);
      const raio = Math.abs((borda.x * 0.5 + 0.5) * size.width - cx) * escala;
      if (!naFrente || raio < 2) {
        foto.style.opacity = "0";
      } else {
        foto.style.opacity = "1";
        foto.style.width = foto.style.height = `${Math.round(raio * 2)}px`;
        foto.style.transform = `translate3d(${Math.round(cx - raio)}px, ${Math.round(cy - raio)}px, 0) rotate(${-giro}rad)`;
      }
    }
    // etiquetas que orbitam o retrato
    ORBITAS.forEach((o, i) => {
      const ang = clock.elapsedTime * 0.45 + (i * Math.PI * 2) / ORBITAS.length;
      v.set(
        LUGAR.quem[0] + Math.cos(ang) * 2.55,
        LUGAR.quem[1] + Math.sin(ang) * 1.5 + 0.2,
        LUGAR.quem[2] + Math.sin(ang) * 0.9,
      ).project(camera);
      const perto = 1 - Math.min(1, Math.abs(estado.current.p - 1) * 3);
      por(rotulos.current[o.id], perto * parado * (Math.sin(ang) > -0.2 ? 1 : 0.45));
    });
  });
  return null;
}

// Ato 0: o feixe que sai do núcleo e desce pelo poço.
function Feixe({ estado }: { estado: RefEstado }) {
  const feixe = useRef<THREE.Mesh>(null!);
  const pulsos = useRef<THREE.Group>(null!);
  const tudo = useRef<THREE.Group>(null!);
  useFrame(({ clock }) => {
    const t = instante(estado.current, performance.now());
    tudo.current.visible = estado.current.p < 0.55;
    const forca = 1 + 5 * t.vel;
    feixe.current.scale.set(forca, 1, forca);
    (feixe.current.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.2 * Math.sin(clock.elapsedTime * 5) + 0.4 * t.vel;
    pulsos.current.children.forEach((pulso, i) => {
      pulso.position.y = -1.4 - ((clock.elapsedTime * (2.2 + 6 * t.vel) + i * 1.2) % 7);
    });
  });
  return (
    <group ref={tudo}>
      <mesh ref={feixe} position={[0, -4.8, 0]}>
        <boxGeometry args={[0.1, 7.2, 0.1]} />
        <meshBasicMaterial color="#d6c4ff" transparent opacity={0.5} />
      </mesh>
      <group ref={pulsos}>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i}>
            <boxGeometry args={[0.26, 0.26, 0.26]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
      </group>
    </group>
  );
}

// Ato 1: o retrato se materializa quando a câmera chega, com um anel abrindo.
// Quanto o retrato já apareceu (0 a 1, com um quique na chegada) e quanto ainda gira.
const retratoAgora = (estado: RefEstado) => {
  const t = instante(estado.current, performance.now());
  const perto = suave(1 - Math.abs(estado.current.p - 1) * 1.5);
  const quica = t.ativa && t.desde >= 0 ? 1 + 0.22 * Math.exp(-t.desde / 140) * Math.cos(t.desde / 55) : 1;
  return { t, escala: perto * quica, giro: (1 - perto) * 2.2 };
};

function Foto({ estado }: { estado: RefEstado }) {
  const corpo = useRef<THREE.Group>(null!);
  const anel = useRef<THREE.Mesh>(null!);
  useFrame(() => {
    const { t, escala, giro } = retratoAgora(estado);
    corpo.current.scale.setScalar(Math.max(0.001, escala));
    corpo.current.rotation.z = giro;
    const idade = estado.current.trans.para === 1 && t.desde >= 0 ? t.desde / 900 : 2;
    anel.current.visible = idade < 1;
    if (idade < 1) {
      anel.current.scale.setScalar(1.4 + idade * 4.5);
      (anel.current.material as THREE.MeshBasicMaterial).opacity = 1 - idade;
    }
  });
  return (
    <>
      <group ref={corpo}>
        <Retrato />
      </group>
      <mesh ref={anel} visible={false}>
        <torusGeometry args={[1, 0.02, 4, 40]} />
        <meshBasicMaterial color="#cfe0ff" transparent />
      </mesh>
    </>
  );
}

function Mundo({ estado }: { estado: RefEstado }) {
  const marcos = ["sume", "ng", "msi", "assert", "compass"] as const;
  const miniaturas = [
    <Joia key="a" />,
    <Claquete key="b" />,
    <Aliancas key="c" />,
    <Halter key="d" />,
    <Livro key="e" />,
    <Rolo key="f" />,
    <Picareta key="g" />,
    <Orbe key="h" />,
    <Blocos key="i" />,
  ];
  const carrossel = useRef<THREE.Group>(null!);
  useFrame((_, dt) => {
    carrossel.current.rotation.y += dt * 0.18;
  });
  const topo = (id: string, sobe = 0.7): V3 => [LUGAR[id][0], LUGAR[id][1] + sobe, LUGAR[id][2]];

  return (
    <>
      <Nucleo estado={estado} />
      <Feixe estado={estado} />

      <group position={LUGAR.quem}>
        <Foto estado={estado} />
      </group>

      <Item ato={2} quando="ouri" pos={LUGAR.ouri} estado={estado}>
        <Joia />
      </Item>
      <Item ato={2} quando="multivideos" pos={LUGAR.multivideos} estado={estado}>
        <Claquete />
      </Item>
      <Item ato={2} quando="wedding" pos={LUGAR.wedding} estado={estado}>
        <Aliancas />
      </Item>

      <Item ato={3} quando="shapei" pos={LUGAR.shapei} estado={estado}>
        <Halter />
      </Item>
      <Item ato={3} quando="learn" pos={LUGAR.learn} estado={estado}>
        <Livro />
      </Item>
      <Item ato={3} quando="reelforge" pos={LUGAR.reelforge} estado={estado}>
        <Rolo />
      </Item>
      <Item ato={3} quando="tensura" pos={LUGAR.tensura} estado={estado}>
        <Picareta />
      </Item>
      <Item ato={3} quando="magi" pos={LUGAR.magi} estado={estado}>
        <Orbe />
      </Item>
      <Item ato={3} quando="ledger" pos={LUGAR.ledger} estado={estado}>
        <Blocos />
      </Item>

      {/* Ato 4: a sala de máquinas */}
      <gridHelper args={[60, 40, "#e06bd0", "#4a2360"]} position={[2.5, CHAO_DA_MAQUINA, -4]} />
      {(
        [
          ["contas", "#ff9bd0"],
          ["ia", "#b794ff"],
          ["alimentos", "#7ee0a1"],
          ["borda", "#7fd1ff"],
        ] as const
      ).map(([id, cor]) => (
        <Item key={id} ato={4} quando="servicos" pos={LUGAR[id]} estado={estado} gira={0}>
          <Servico cor={cor} estado={estado} />
        </Item>
      ))}
      <Item ato={4} quando="bastidor" pos={LUGAR.harness} estado={estado}>
        <CoracaoDoHarness estado={estado} />
      </Item>
      <Item ato={4} quando="bastidor" pos={LUGAR.vpsClientes} estado={estado} gira={0}>
        <Torre cor="#f2c14e" estado={estado} />
      </Item>
      <Item ato={4} quando="bastidor" pos={LUGAR.vpsProdutos} estado={estado} gira={0}>
        <Torre cor="#4cd6c9" estado={estado} />
      </Item>
      {LIGACOES.map(([de, ate]) => (
        <Ligacao key={`${de}-${ate}`} de={topo(de)} ate={topo(ate, -0.9)} cor={COR(4)} estado={estado} />
      ))}

      {/* Ato 5: o trilho */}
      <mesh position={[2, -103.6, 0]}>
        <boxGeometry args={[0.06, 15, 0.06]} />
        <meshBasicMaterial color="#7fd1ff" />
      </mesh>
      {marcos.map((id) => (
        <Item key={id} ato={5} quando={id} pos={LUGAR[id]} estado={estado}>
          <Marco cor={COR(5)} estado={estado} />
        </Item>
      ))}

      {/* Ato 6: o fundo */}
      <group position={LUGAR.fim}>
        <mesh position={[0, -0.2, 0]}>
          <cylinderGeometry args={[5, 5.4, 0.4, 12]} />
          <meshToonMaterial color="#3a2030" />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[4.1, 4.4, 12]} />
          <meshBasicMaterial color="#ffb38a" toneMapped={false} />
        </mesh>
        <group ref={carrossel} position={[0, 2.1, 0]}>
          {miniaturas.map((m, i) => (
            <group
              key={i}
              position={[
                Math.cos((i * Math.PI * 2) / miniaturas.length) * 3.3,
                Math.sin(i * 1.7) * 0.4,
                Math.sin((i * Math.PI * 2) / miniaturas.length) * 3.3,
              ]}
              scale={0.46}
            >
              {m}
            </group>
          ))}
        </group>
      </group>
    </>
  );
}

export default function Cena({
  estado,
  rotulos,
  pixel,
  aoPerderContexto,
  aoFicarPronta,
}: {
  estado: RefEstado;
  rotulos: RefRotulos;
  pixel: number;
  aoPerderContexto: () => void;
  aoFicarPronta?: () => void;
}) {
  return (
    <Canvas
      // O navegador pode derrubar o contexto de vídeo (aba parada, GPU ocupada). Sozinha a cena
      // não volta: avisa a página, que monta um canvas novo.
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", aoPerderContexto, { once: true });
        // dois quadros depois de criada, a cena já desenhou: a tela de carregamento pode sair
        requestAnimationFrame(() => requestAnimationFrame(() => aoFicarPronta?.()));
      }}
      flat
      dpr={1 / pixel}
      camera={{ fov: 45, near: 0.1, far: 120, position: POSE.capa.cam }}
      gl={{ antialias: false, powerPreference: "high-performance" }}
      style={{ pointerEvents: "none", imageRendering: "pixelated" }}
    >
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 8, 6]} intensity={2.2} />
      <Camera estado={estado} pixel={pixel} />
      <Poeira />
      <Mundo estado={estado} />
      <Projetor estado={estado} rotulos={rotulos} />
    </Canvas>
  );
}
