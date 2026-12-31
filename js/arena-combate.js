import * as T from 'three';
import { materiais, radial } from './materiais.js';
import { construtor } from './geometria.js';
import { controles } from './controles.js';
import {
  ATOS,
  RAIO_ARENA,
  atualizarArena,
  criarArenaEstado,
  linhaDirecao4,
  pedirAtaque,
  poseArena,
} from './combate-v2.js';

const BASE_V2 = './assets/sprites/espada-v2/';
// Sprite grande estilo Chrono Trigger / Trials of Mana: corpo ~2.85m, célula 160x160 => 4.95m
const ALTURA_CORPO = 2.85;
const CELULA_PX = 160;
const ALTURA_CORPO_PX = 92;
const ESCALA_CELULA = (ALTURA_CORPO / ALTURA_CORPO_PX) * CELULA_PX; // ~4.96m
const ANCORA_Y_NORM = (CELULA_PX - 146) / CELULA_PX; // 14 / 160 = 0.0875

// Paleta oficial de Ogum para partículas de impacto
const CORES_OGUM = [0xffffff, 0xe8e3d5, 0x2fa36b, 0x1e6b4f, 0x12355b];

async function texturaPixel(url) {
  const tex = await new T.TextureLoader().loadAsync(url);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = tex.minFilter = T.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  return tex;
}

function criarTexturaBranca(texOrigem) {
  const img = texOrigem.image;
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, c.width, c.height);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = tex.minFilter = T.NearestFilter;
  tex.generateMipmaps = false;
  return tex;
}

function criarCameraArena() {
  const camera = new T.PerspectiveCamera(35, 1, 0.25, 110);
  const inclinacao = -0.56; // ~-32°: inclinada o bastante para leitura espacial e perto o bastante para o corpo ler inteiro
  camera.rotation.x = inclinacao;
  function ajustar() {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = camera.aspect >= 1
      ? 35
      : Math.min(48, 35 * Math.max(1, 1.12 / camera.aspect));
    camera.updateProjectionMatrix();
  }
  function seguir({ x, z }, shakeX = 0, shakeY = 0) {
    const escala = camera.aspect < 0.85 ? 1.18 : 1.0;
    camera.position.set(x * 0.65 + shakeX, 10.4 * escala + shakeY, z * 0.72 + 14.8 * escala);
  }
  ajustar();
  return { camera, ajustar, seguir, inclinacao };
}

function iluminarArena(cena, leve) {
  cena.background = new T.Color(0xf4be82);
  cena.fog = new T.Fog(0xefa05a, 24, 62);
  cena.add(new T.HemisphereLight(0xffdfb0, 0x4c668c, 0.96));
  const sol = new T.DirectionalLight(0xff9c42, 5.8);
  sol.position.set(-34, 17, -24);
  sol.target.position.set(0, 0, 0);
  sol.castShadow = true;
  Object.assign(sol.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 4, far: 95 });
  sol.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  sol.shadow.normalBias = 0.03;
  sol.shadow.bias = -0.0003;
  cena.add(sol, sol.target);
  const contraluz = new T.DirectionalLight(0xffd2a4, 0.75);
  contraluz.position.set(10, 6, 14);
  cena.add(contraluz);
}

function construirArena3D(cena, m, g, leve) {
  // Piso de mata Poly Haven ao redor
  const mataGeo = new T.PlaneGeometry(80, 80, 32, 32);
  mataGeo.rotateX(-Math.PI / 2);
  const mUv = mataGeo.attributes.uv;
  for (let i = 0; i < mUv.count; i++) mUv.setXY(i, mUv.getX(i) * 14, mUv.getY(i) * 14);
  const chaoMata = new T.Mesh(mataGeo, m.mata);
  chaoMata.position.y = -0.06;
  chaoMata.receiveShadow = true;
  cena.add(chaoMata);

  // Pátio circular de treino (terra/pedra Poly Haven)
  const patioGeo = new T.CircleGeometry(RAIO_ARENA + 0.8, 48);
  patioGeo.rotateX(-Math.PI / 2);
  const pPos = patioGeo.attributes.position;
  const pUv = patioGeo.attributes.uv;
  for (let i = 0; i < pPos.count; i++) {
    pUv.setXY(i, pPos.getX(i) / 4.2, -pPos.getZ(i) / 4.2);
  }
  const patio = new T.Mesh(patioGeo, m.terra);
  patio.position.y = 0;
  patio.receiveShadow = true;
  cena.add(patio);

  // Anel discreto de pedras rústicas delimitando a arena de treino + pilares com braseiros
  const halo = radial([[0, 1], [0.18, 0.6], [0.55, 0.16], [1, 0]]);
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const r = RAIO_ARENA + 0.85;
    const px = Math.cos(a) * r;
    const pz = Math.sin(a) * r;
    g.por('rocha', m.pedra, [px, 0.18, pz], [1.25, 0.55 + (i % 3) * 0.18, 1.15], 0xb8ab96, [0, a, 0]);
    if (i % 6 === 0) {
      g.escurecer(px, pz, 2.2, 2.2);
      g.por('bloco', m.pedra, [px, 1.1, pz], [0.88, 2.2, 0.88], 0xc4b59c, [0, a, 0]);
      g.por('bloco', m.ferro, [px, 2.28, pz], [1.0, 0.16, 1.0], 0x9b4b22, [0, a, 0]);
      g.por('bloco', m.luz, [px, 2.52, pz], [0.26, 0.34, 0.26]);
      const brilho = new T.Sprite(new T.SpriteMaterial({
        map: halo, color: 0xff8c2a, opacity: 0.78, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false,
      }));
      brilho.position.set(px, 2.55, pz);
      brilho.scale.setScalar(2.4);
      cena.add(brilho);
    }
  }

  // Fundo temático ao norte: forja apagada simplificada + estacas/árvores Poly Haven sem bloquear a câmera
  const fx = -5.5, fz = -12.6;
  g.escurecer(fx, fz, 8.5, 6.2);
  g.por('bloco', m.pedra, [fx, 1.6, fz], [6.6, 3.2, 3.6], 0x8d816f);
  g.por('bloco', m.madeira, [fx, 3.45, fz + 0.5], [7.6, 0.3, 5.2], 0x6e4e39, [0.18, 0, 0]);
  g.por('bloco', m.simples, [fx, 1.0, fz + 1.84], [1.65, 1.4, 0.12], 0x070a0b);
  const brilhoForja = new T.Sprite(new T.SpriteMaterial({
    map: halo, color: 0x2fa36b, opacity: 0.42, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
  brilhoForja.position.set(fx, 1.05, fz + 1.98);
  brilhoForja.scale.setScalar(2.7);
  cena.add(brilhoForja);
  const luzForja = new T.PointLight(0x2fa36b, 2.8, 7.5);
  luzForja.position.set(fx, 1.2, fz + 2.2);
  cena.add(luzForja);

  // Portão enferrujado de fundo ao norte-leste
  for (const lado of [-1, 1]) {
    g.por('bloco', m.pedra, [4.5 + lado * 2.6, 1.25, -12.2], [0.85, 2.5, 0.85], 0xb8aa93);
  }
  for (const y of [0.65, 1.55]) {
    g.por('bloco', m.ferro, [4.5, y, -12.2], [4.6, 0.24, 0.2], 0xd9561a);
  }

  // Árvores em torno da borda (deixando o sul completamente livre para a câmera!)
  const qtdArvores = leve ? 16 : 28;
  for (let i = 0; i < qtdArvores; i++) {
    const a = -Math.PI * 0.96 + (i / (qtdArvores - 1)) * Math.PI * 0.92; // só metade norte/laterais
    const r = RAIO_ARENA + 3.8 + g.sorte(0, 5.5);
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    const h = g.sorte(5.4, 8.6);
    g.ramo([tx, -0.1, tz], [tx + g.sorte(-0.4, 0.4), h, tz], g.sorte(0.75, 1.2));
    g.escurecer(tx, tz, 3.2, 3.2);
    for (let k = 0; k < 4; k++) {
      g.por('plano', m.copa, [tx + g.sorte(-1.8, 1.8), h + g.sorte(-0.8, 1.2), tz + g.sorte(-1.5, 1.5)],
        [5.2, 4.4, 1], k % 2 ? 0x4e753b : 0xa6a849, [g.sorte(-1.4, -0.3), g.sorte(-1, 1), k]);
    }
  }

  g.montar();
  return t => {
    const p = 0.5 + 0.5 * Math.sin(t * 2.0);
    brilhoForja.material.opacity = 0.34 + p * 0.16;
    luzForja.intensity = 2.4 + p * 1.1;
  };
}

function criarSistemaParticulas(cena) {
  const pontoTex = radial([[0, 1], [0.3, 1], [0.75, 0.35], [1, 0]]);
  const pool = [];
  for (let i = 0; i < 64; i++) {
    const mat = new T.SpriteMaterial({
      map: pontoTex, color: 0xffffff, transparent: true, opacity: 0,
      blending: T.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false,
    });
    const sp = new T.Sprite(mat);
    sp.visible = false;
    sp.renderOrder = 11;
    cena.add(sp);
    pool.push({ sp, mat, vida: 0, vidaMax: 0.4, vx: 0, vy: 0, vz: 0, tam: 0.25 });
  }
  let cursor = 0;

  function emitir(x, z, ato, morreu = false) {
    const qtd = morreu ? 22 : ato === 3 ? 16 : 10;
    for (let i = 0; i < qtd; i++) {
      const p = pool[cursor];
      cursor = (cursor + 1) % pool.length;
      const ang = (i / qtd) * Math.PI * 2 + Math.random() * 0.5;
      const vel = (morreu ? 4.8 : ato === 3 ? 4.2 : 3.2) * (0.5 + Math.random() * 0.8);
      p.sp.position.set(x + (Math.random() - 0.5) * 0.5, 1.1 + Math.random() * 0.9, z + (Math.random() - 0.5) * 0.5);
      p.vx = Math.cos(ang) * vel;
      p.vy = 1.8 + Math.random() * 3.4;
      p.vz = Math.sin(ang) * vel;
      p.vidaMax = 0.26 + Math.random() * 0.24;
      p.vida = p.vidaMax;
      p.tam = (ato === 3 || morreu ? 0.38 : 0.26) * (0.7 + Math.random() * 0.6);
      p.mat.color.setHex(CORES_OGUM[i % CORES_OGUM.length]);
      p.sp.visible = true;
    }
  }

  function atualizar(dt) {
    for (const p of pool) {
      if (p.vida <= 0) continue;
      p.vida -= dt;
      if (p.vida <= 0) {
        p.sp.visible = false;
        continue;
      }
      const f = p.vida / p.vidaMax;
      p.vy -= 9.5 * dt;
      p.sp.position.x += p.vx * dt;
      p.sp.position.y = Math.max(0.08, p.sp.position.y + p.vy * dt);
      p.sp.position.z += p.vz * dt;
      p.sp.scale.setScalar(p.tam * (0.4 + f * 0.8));
      p.mat.opacity = Math.min(1, f * 1.4);
    }
  }

  return { emitir, atualizar };
}

function criarAnel(geo, cor, opacidade = 1, order = 4) {
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({
    color: cor, transparent: true, opacity: opacidade, fog: false, toneMapped: false,
    side: T.DoubleSide, depthWrite: false, depthTest: false,
  }));
  mesh.renderOrder = order;
  return mesh;
}

async function iniciarArena() {
  const aviso = document.querySelector('#aviso');
  const leve = matchMedia('(pointer: coarse)').matches;
  const render = new T.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: !leve });
  render.setPixelRatio(Math.min(devicePixelRatio, leve ? 1 : 1.5));
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFShadowMap;
  render.shadowMap.autoUpdate = false;
  render.shadowMap.needsUpdate = true;
  render.toneMapping = T.ACESFilmicToneMapping;
  render.toneMappingExposure = 1.06;

  const { camera, ajustar, seguir, inclinacao } = criarCameraArena();
  const cena = new T.Scene();
  iluminarArena(cena, leve);
  const m = await materiais(cena);
  const g = construtor(cena, m);
  const animarForja = construirArena3D(cena, m, g, leve);

  // Carrega novas folhas 16 bits v2 (guarda, andando, combo 12f, arcos de Ogum) e constructo
  const [texGuarda, texAndando, texCombo, texArco, texFerro] = await Promise.all([
    texturaPixel(BASE_V2 + 'protagonista-espada-guarda-4dir.png'),
    texturaPixel(BASE_V2 + 'protagonista-espada-andando-4dir.png'),
    texturaPixel(BASE_V2 + 'protagonista-espada-combo-4dir.png'),
    texturaPixel(BASE_V2 + 'arco-corte-ogum.png'),
    texturaPixel('./assets/sprites/ferrugem.png'),
  ]);
  const texArcoX = texArco.clone();
  texArcoX.needsUpdate = true;
  const texFerroBranco = criarTexturaBranca(texFerro);

  const folhas = {
    guarda: { map: texGuarda, cols: 4, rows: 4 },
    andando: { map: texAndando, cols: 6, rows: 4 },
    combo: { map: texCombo, cols: 12, rows: 4 },
  };
  for (const f of Object.values(folhas)) f.map.repeat.set(1 / f.cols, 1 / f.rows);
  texArco.repeat.set(1 / 3, 1 / 4);
  texArcoX.repeat.set(1 / 3, 1 / 4);

  // Protagonista v2 com sombra firme sob os pés + sombra longa do entardecer
  const grupoHeroi = new T.Group();
  const spriteHeroi = new T.Sprite(new T.SpriteMaterial({
    map: texGuarda, toneMapped: false, fog: false, alphaTest: 0.5, depthTest: false, depthWrite: false,
  }));
  spriteHeroi.center.set(0.5, ANCORA_Y_NORM);
  spriteHeroi.scale.set(ESCALA_CELULA, ESCALA_CELULA, 1);
  spriteHeroi.renderOrder = 7;

  const sombraBase = new T.Mesh(new T.PlaneGeometry(2.15, 1.25), g.sombra);
  sombraBase.rotation.x = -Math.PI / 2;
  sombraBase.position.y = 0.015;
  const matSombraLonga = g.sombra.clone();
  matSombraLonga.opacity = 0.44;
  const sombraLonga = new T.Mesh(new T.PlaneGeometry(4.1, 1.15), matSombraLonga);
  sombraLonga.rotation.x = -Math.PI / 2;
  sombraLonga.rotation.z = -Math.atan2(24, 34);
  sombraLonga.position.set(1.45, 0.01, 1.0);

  // Arcos crescentes sincronizados (principal + rastro em X no Ato 2)
  const matArco = new T.SpriteMaterial({
    map: texArco, transparent: true, opacity: 1, toneMapped: false, fog: false, depthTest: false, depthWrite: false,
  });
  const spriteArco = new T.Sprite(matArco);
  spriteArco.center.set(0.5, ANCORA_Y_NORM);
  spriteArco.scale.set(ESCALA_CELULA * 1.16, ESCALA_CELULA * 1.16, 1);
  spriteArco.renderOrder = 9;
  spriteArco.visible = false;

  const matArcoX = new T.SpriteMaterial({
    map: texArcoX, transparent: true, opacity: 0.45, toneMapped: false, fog: false, depthTest: false, depthWrite: false,
  });
  const spriteArcoX = new T.Sprite(matArcoX);
  spriteArcoX.center.set(0.5, ANCORA_Y_NORM);
  spriteArcoX.scale.set(ESCALA_CELULA * 1.12, ESCALA_CELULA * 1.12, 1);
  spriteArcoX.renderOrder = 8;
  spriteArcoX.visible = false;

  grupoHeroi.add(sombraBase, sombraLonga, spriteHeroi, spriteArcoX, spriteArco);
  cena.add(grupoHeroi);

  // 3 constructos de treino
  const estado = criarArenaEstado();
  const visuaisInimigos = new Map();
  for (const e of estado.inimigos) {
    const gr = new T.Group();
    const sp = new T.Sprite(new T.SpriteMaterial({
      map: texFerro, toneMapped: false, fog: false, alphaTest: 0.5, depthTest: false, depthWrite: false,
    }));
    sp.center.set(0.5, 0);
    sp.scale.set(2.75, 2.75, 1);
    sp.renderOrder = 6;
    const pe = new T.Mesh(new T.PlaneGeometry(2.2, 1.3), g.sombra);
    pe.rotation.x = -Math.PI / 2;
    pe.position.y = 0.015;
    const sinal = criarAnel(new T.RingGeometry(2.05, 2.22, 40), 0xff6527, 0.85, 4);
    sinal.rotation.x = -Math.PI / 2;
    sinal.position.y = 0.03;
    const fundo = criarAnel(new T.PlaneGeometry(2.1, 0.2), 0x161218, 0.92, 6);
    const barra = criarAnel(new T.PlaneGeometry(1.98, 0.11), 0x2fa36b, 1, 7);
    fundo.position.y = barra.position.y = 3.25;
    fundo.rotation.x = barra.rotation.x = inclinacao;
    gr.add(pe, sinal, sp, fundo, barra);
    cena.add(gr);
    visuaisInimigos.set(e.id, { gr, sp, sinal, fundo, barra });
  }

  const particulas = criarSistemaParticulas(cena);
  const direcao = controles(document.querySelector('#joystick'));

  let ataquePendente = false;
  let tremor = 0;
  document.querySelector('#acao').onclick = () => { ataquePendente = true; };
  window.addEventListener('keydown', e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'Enter') {
      e.preventDefault();
      ataquePendente = true;
    }
  });

  const telaBtn = document.querySelector('#tela');
  if (document.fullscreenEnabled) {
    telaBtn.hidden = false;
    telaBtn.onclick = () => (document.fullscreenElement
      ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  }

  function redimensionar() {
    ajustar();
    render.setSize(innerWidth, innerHeight, false);
  }
  redimensionar();
  window.addEventListener('resize', redimensionar);

  // HUD
  const elVida = document.querySelector('#vida');
  const elNumero = document.querySelector('#numero');
  const elCombo = document.querySelector('#combo-estado');
  const elAbates = document.querySelector('#abates');
  aviso.textContent = '';

  // Expõe gancho de inspeção/teste para verificação automatizada na arena
  window.__arena = {
    estado,
    atacar: () => pedirAtaque(estado),
  };

  let anterior = performance.now();
  render.setAnimationLoop(agora => {
    if (document.hidden) {
      anterior = agora;
      return;
    }
    const dt = Math.min(0.05, Math.max(0, agora - anterior) / 1000);
    anterior = agora;
    const t = agora / 1000;

    const acao = ataquePendente;
    ataquePendente = false;
    const eventos = atualizarArena(estado, direcao(), acao, dt);
    for (const ev of eventos) {
      if (ev.tipo === 'acerto') {
        particulas.emitir(ev.x, ev.z, ev.ato, ev.morreu);
        tremor = Math.max(tremor, ev.ato === 3 ? 0.24 : 0.13);
      } else if (ev.tipo === 'respawn') {
        particulas.emitir(ev.x, ev.z, 1, false);
      } else if (ev.tipo === 'dano-jogador') {
        tremor = Math.max(tremor, 0.2);
      }
    }
    tremor = Math.max(0, tremor - dt * 1.4);

    // Atualiza sprite do protagonista
    grupoHeroi.position.set(estado.x, 0.02, estado.z);
    const p = poseArena(estado, t);
    const folha = folhas[p.folha];
    if (spriteHeroi.material.map !== folha.map) {
      spriteHeroi.material.map = folha.map;
      spriteHeroi.material.needsUpdate = true;
    }
    folha.map.offset.set(p.quadro / folha.cols, 1 - (p.linha + 1) / folha.rows);

    if (estado.retorno > 0) {
      spriteHeroi.material.color.set(0x9a8c90);
      spriteHeroi.material.rotation = -0.22;
    } else if (estado.invulneravel > 0.55) {
      spriteHeroi.material.color.set(0xffa494);
      spriteHeroi.material.rotation = 0;
    } else {
      spriteHeroi.material.color.set(0xffffff);
      spriteHeroi.material.rotation = 0;
    }

    // Atualiza arco de corte de Ogum sincronizado com o impacto (e X no Ato 2)
    const durArco = estado.ultimoArco.ato === 3 ? 0.24 : 0.18;
    if (estado.ultimoArco.ato > 0 && estado.ultimoArco.tempo < durArco) {
      const lin = linhaDirecao4(estado.ultimoArco.dir);
      const col = estado.ultimoArco.ato - 1;
      texArco.offset.set(col / 3, 1 - (lin + 1) / 4);
      const prog = estado.ultimoArco.tempo / durArco;
      spriteArco.visible = true;
      spriteArco.position.set(estado.ultimoArco.dir.x * 0.72, 0.05, estado.ultimoArco.dir.z * 0.45);
      const scl = ESCALA_CELULA * (1.1 + col * 0.1) * (0.94 + prog * 0.14);
      spriteArco.scale.set(scl, scl, 1);
      matArco.opacity = Math.max(0, 1 - prog * 0.95);
    } else {
      spriteArco.visible = false;
    }

    if (estado.arcoAnteriorX.ativo) {
      const lin = linhaDirecao4(estado.arcoAnteriorX.dir);
      texArcoX.offset.set(0, 1 - (lin + 1) / 4);
      spriteArcoX.visible = true;
      spriteArcoX.position.set(estado.arcoAnteriorX.dir.x * 0.65, 0.04, estado.arcoAnteriorX.dir.z * 0.4);
      matArcoX.opacity = Math.max(0, 0.55 * (1 - estado.arcoAnteriorX.tempo / 0.22));
    } else {
      spriteArcoX.visible = false;
    }

    // Atualiza os 3 constructos
    for (const e of estado.inimigos) {
      const v = visuaisInimigos.get(e.id);
      v.gr.visible = e.vivo;
      if (!e.vivo) continue;
      v.gr.position.set(e.x, 0.025, e.z);
      v.sp.position.y = e.andando ? Math.abs(Math.sin(t * 7.5)) * 0.14 : 0;
      v.sp.material.rotation = e.impacto > 0 ? 0.18 : e.andando ? Math.cos(t * 7.5) * 0.04 : 0;
      // Flash branco puro ao receber impacto!
      if (e.flashBranco > 0) {
        v.sp.material.map = texFerroBranco;
        v.sp.material.color.set(0xffffff);
      } else {
        v.sp.material.map = texFerro;
        v.sp.material.color.set(e.preparo > 0 ? 0xff702d : 0xffffff);
      }
      v.sinal.visible = e.preparo > 0;
      v.sinal.material.opacity = 1 - e.preparo / 0.72;
      v.barra.scale.x = Math.max(0.001, e.vida / e.vidaMax);
      v.barra.position.x = (v.barra.scale.x - 1) * 0.99;
      v.barra.material.color.setHex(e.vida / e.vidaMax > 0.35 ? 0x2fa36b : 0xff6b27);
    }

    particulas.atualizar(dt);
    animarForja(t);

    // HUD
    if (elVida.value !== estado.vida) elVida.value = estado.vida;
    elNumero.textContent = `${estado.vida} / 100`;
    elCombo.textContent = estado.ato ? `Ato ${estado.ato} · ${ATOS[estado.ato].nome}` : 'Guarda de Ogum';
    elAbates.textContent = `Treino · ${estado.abates} derrubados`;
    document.body.classList.toggle('ferido', estado.invulneravel > 0.55);

    const sx = tremor ? (Math.random() - 0.5) * tremor : 0;
    const sy = tremor ? (Math.random() - 0.5) * tremor * 0.7 : 0;
    seguir(estado, sx, sy);
    render.render(cena, camera);
  });
}

iniciarArena().catch(err => {
  console.error(err);
  document.querySelector('#aviso').textContent = 'Falha ao abrir a arena de combate. Confira WebGL 2.';
});
