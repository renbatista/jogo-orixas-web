import { animarCorpo, atualizarRastro, criarRastro, COR_RASTRO } from './animacao.js';
import { ancorarNosPes } from './profundidade.js';
import { alturaOgum } from './ogum.js';
import * as T from 'three';
import { inclinacaoCamera } from './camera.js';
import { distancia, sobrePonte } from './mapa.js';
import { radial } from './materiais.js';
import { poseConstructo, vidaConstructo } from './combate.js';
import { criarEstadoVisualFerreiro, folhasFerreiro, poseFerreiro } from './ferreiro.js';
import {
  ALTURA_CORPO_PX,
  ANCORA_Y,
  BASE_SPRITES,
  CELULA_PX,
  direcao4,
  folhas,
  pose,
} from './protagonista.js';

// Protagonista grande estilo Chrono Trigger / Trials of Mana: corpo ~2.55 m, célula 160×160 => ~4.43 m.
const ALTURA_CORPO = 2.55;
const ESCALA_CELULA = (ALTURA_CORPO / ALTURA_CORPO_PX) * CELULA_PX;
const ANCORA_Y_NORM = (CELULA_PX - ANCORA_Y) / CELULA_PX;

// Constructo de ferrugem viva maior que o protagonista: corpo ~3.35 m, célula 192×192 => ~5.03 m.
const CONSTRUCTO_CELULA = 192;
const CONSTRUCTO_ANCORA_Y = 178;
const CONSTRUCTO_CORPO_PX = 128;
const folhasMaior = ['constructo-andando.png', 'constructo-ataque-morte.png'];
const aparencias = {
  menor: { arquivos: folhasMaior, altura: 2.2, cor: [2.1, 1.48, 1.12] },
  automato: { arquivos: folhasMaior, altura: 3.8, cor: [0.18, 0.19, 0.22] },
  maior: { arquivos: folhasMaior, altura: 3.35, cor: [1, 1, 1] },
};
const CONSTRUCTO_ANCORA_NORM = (CONSTRUCTO_CELULA - CONSTRUCTO_ANCORA_Y) / CONSTRUCTO_CELULA;

// Chefão Ferreiro de Ferrugem: folhas dedicadas 256×256, âncora (128, 236), corpo ~4.6 m.
const FERREIRO_CELULA = 256;
const FERREIRO_ANCORA_Y = 236;
const FERREIRO_CORPO_PX = 160;
const FERREIRO_ALTURA = 4.6;
const FERREIRO_ESCALA = (FERREIRO_ALTURA / FERREIRO_CORPO_PX) * FERREIRO_CELULA;
const FERREIRO_ANCORA_NORM = (FERREIRO_CELULA - FERREIRO_ANCORA_Y) / FERREIRO_CELULA;

// Paleta oficial de Ogum para partículas de impacto.
const CORES_OGUM = [0xffffff, 0xe8e3d5, 0x2fa36b, 0x1e6b4f, 0x12355b];

async function textura(caminho) {
  const mapa = await new T.TextureLoader().loadAsync(caminho);
  mapa.colorSpace = T.SRGBColorSpace;
  mapa.magFilter = mapa.minFilter = T.NearestFilter;
  mapa.generateMipmaps = false;
  mapa.wrapS = mapa.wrapT = T.ClampToEdgeWrapping;
  return mapa;
}

function clonarTextura(origem) {
  const copia = origem.clone();
  copia.colorSpace = T.SRGBColorSpace;
  copia.magFilter = copia.minFilter = T.NearestFilter;
  copia.generateMipmaps = false;
  copia.wrapS = copia.wrapT = T.ClampToEdgeWrapping;
  copia.needsUpdate = true;
  return copia;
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
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  return tex;
}

function aplicarQuadro(mapa, colunas, linhas, quadro, linha, espelho = false) {
  mapa.repeat.set(espelho ? -1 / colunas : 1 / colunas, 1 / linhas);
  mapa.offset.set(espelho ? (quadro + 1) / colunas : quadro / colunas, 1 - (linha + 1) / linhas);
}

async function carregarProtagonista() {
  const mapas = {};
  await Promise.all(Object.entries(folhas).map(async ([nome, [arquivo, colunas, linhas]]) => {
    const mapa = await textura(BASE_SPRITES + arquivo);
    mapa.repeat.set(1 / colunas, 1 / linhas);
    mapas[nome] = { mapa, colunas, linhas };
  }));
  return mapas;
}

function personagem(cena, mapa, largura, altura, sombra, centroY = 0) {
  const grupo = new T.Group();
  const sprite = new T.Sprite(new T.SpriteMaterial({
    map: mapa, toneMapped: false, fog: false, alphaTest: 0.5, transparent: true, depthTest: true, depthWrite: true,
  }));
  sprite.center.set(0.5, centroY);
  sprite.scale.set(largura, altura, 1);
  ancorarNosPes(sprite.material);
  const pe = new T.Mesh(new T.PlaneGeometry(largura * 0.55, 1.25), sombra);
  pe.rotation.x = -Math.PI / 2;
  pe.position.y = 0.012;
  grupo.add(sprite, pe);
  cena.add(grupo);
  return { grupo, sprite, pe };
}

function criarFantasmas(cena, combo) {
  const rastro = criarRastro();
  const sprites = rastro.copias.map(() => {
    const material = new T.SpriteMaterial({
      map:clonarTextura(combo.mapa), color:COR_RASTRO, toneMapped:false, fog:false,
      transparent:true, depthTest:true, depthWrite:false,
    });
    ancorarNosPes(material);
    const copia = new T.Sprite(material);
    copia.center.set(0.5,ANCORA_Y_NORM);
    copia.visible = false;
    copia.renderOrder = -1;
    cena.add(copia);
    return copia;
  });
  return (jogo,dt,alturaPe) => {
    atualizarRastro(rastro,jogo,dt,cena.position.y+alturaPe);
    for (let i=0; i<sprites.length; i++) {
      const copia = sprites[i], f = rastro.copias[i];
      copia.visible = f.opacidade > 0;
      if (!copia.visible) continue;
      aplicarQuadro(copia.material.map,combo.colunas,combo.linhas,f.quadro,f.linha,f.espelho);
      copia.position.set(f.x,f.y-cena.position.y,f.z);
      copia.scale.set(ESCALA_CELULA*f.escalaX,ESCALA_CELULA*f.escalaY,1);
      copia.material.rotation = f.rotacao;
      copia.material.opacity = f.opacidade;
    }
  };
}

function efeito(geometria, cor, opacidade = 1, order = 4) {
  const mesh = new T.Mesh(geometria, new T.MeshBasicMaterial({
    color: cor, transparent: true, opacity: opacidade, fog: false, toneMapped: false,
    side: T.DoubleSide, depthWrite: false, depthTest: true,
  }));
  mesh.renderOrder = order;
  return mesh;
}

function criarSistemaParticulas(cena) {
  const pontoTex = radial([[0, 1], [0.3, 1], [0.75, 0.35], [1, 0]]);
  const pool = [];
  for (let i = 0; i < 64; i++) {
    const mat = new T.SpriteMaterial({
      map: pontoTex, color: 0xffffff, transparent: true, opacity: 0,
      blending: T.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false,
    });
    const sp = new T.Sprite(mat);
    sp.visible = false;
    sp.renderOrder = 11;
    cena.add(sp);
    pool.push({ sp, mat, vida: 0, vidaMax: 0.4, vx: 0, vy: 0, vz: 0, tam: 0.25 });
  }
  let cursor = 0;

  function emitir(x, z, ato, morreu = false) {
    const qtd = morreu ? 24 : ato === 3 ? 16 : 10;
    for (let i = 0; i < qtd; i++) {
      const p = pool[cursor];
      cursor = (cursor + 1) % pool.length;
      const ang = (i / qtd) * Math.PI * 2 + Math.random() * 0.5;
      const vel = (morreu ? 4.8 : ato === 3 ? 4.2 : 3.2) * (0.5 + Math.random() * 0.8);
      p.sp.position.set(x + (Math.random() - 0.5) * 0.5, 1.15 + Math.random() * 1.1, z + (Math.random() - 0.5) * 0.5);
      p.vx = Math.cos(ang) * vel;
      p.vy = 1.8 + Math.random() * 3.4;
      p.vz = Math.sin(ang) * vel;
      p.vidaMax = 0.26 + Math.random() * 0.24;
      p.vida = p.vidaMax;
      p.tam = (ato === 3 || morreu ? 0.4 : 0.27) * (0.7 + Math.random() * 0.6);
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

function inclinacaoArcoDiagonal(dir, lin) {
  // Inclina sutilmente o arco horizontal quando o golpe sai em diagonal.
  if (lin === 1 && Math.abs(dir.z) > 0.35) return dir.z > 0 ? -0.26 : 0.26;
  if (lin === 3 && Math.abs(dir.z) > 0.35) return dir.z > 0 ? 0.26 : -0.26;
  return 0;
}

async function carregarFerreiro() {
  const mapas = {};
  await Promise.all(Object.entries(folhasFerreiro).map(async ([nome, [arquivo, colunas, linhas]]) => {
    const mapa = await textura(BASE_SPRITES + arquivo);
    mapa.repeat.set(1 / colunas, 1 / linhas);
    mapas[nome] = { mapa, branco: criarTexturaBranca(mapa), colunas, linhas };
  }));
  return mapas;
}

export async function personagens(cena, sombra) {
  const conjuntos = new Map();
  for (const { arquivos } of Object.values(aparencias)) {
    if (conjuntos.has(arquivos)) continue;
    conjuntos.set(arquivos, Promise.all(arquivos.map(nome => textura(BASE_SPRITES + nome))));
  }
  const [mapas, mapasFerreiro] = await Promise.all([
    carregarProtagonista(),
    carregarFerreiro(),
    ...conjuntos.values(),
  ]);
  for (const [arquivos, carga] of conjuntos) {
    const [andar, ataque] = await carga;
    conjuntos.set(arquivos, { andar, ataque, branco: criarTexturaBranca(ataque) });
  }
  const texArco = clonarTextura(mapas.arcos.mapa);
  const texArcoX = clonarTextura(mapas.arcos.mapa);

  const matSombraBase = sombra.clone();
  matSombraBase.opacity = 0.84;
  const { grupo, sprite, pe } = personagem(
    cena, mapas.desarmadoParado.mapa, ESCALA_CELULA, ESCALA_CELULA, matSombraBase, ANCORA_Y_NORM,
  );
  pe.geometry.dispose();
  pe.geometry = new T.PlaneGeometry(2.05, 1.25);
  pe.position.y = 0.015;

  // Sombra alongada do sol baixo (-46, 23, -34) estendida em +x, +z.
  const matSombraLonga = sombra.clone();
  matSombraLonga.opacity = 0.44;
  const sombraLonga = new T.Mesh(new T.PlaneGeometry(3.85, 1.12), matSombraLonga);
  sombraLonga.rotation.x = -Math.PI / 2;
  sombraLonga.rotation.z = -Math.atan2(34, 46);
  sombraLonga.position.set(1.35, 0.01, 0.98);
  grupo.add(sombraLonga);


  // Anel de empurrão (usado apenas antes da espada de Ogum).
  const golpeDesarmado = efeito(new T.RingGeometry(0.89, 1, 36, 1, -1.2, 2.4), 0xffda91);
  golpeDesarmado.rotation.x = -Math.PI / 2;
  grupo.add(golpeDesarmado);

  // Arcos crescentes de Ogum sincronizados ao impacto (principal + rastro em X no Ato 2).
  const matArco = new T.SpriteMaterial({
    map: texArco, transparent: true, opacity: 1, toneMapped: false, fog: false, depthTest: true, depthWrite: false,
  });
  ancorarNosPes(matArco);
  const spriteArco = new T.Sprite(matArco);
  spriteArco.center.set(0.5, ANCORA_Y_NORM);
  spriteArco.scale.set(ESCALA_CELULA * 1.16, ESCALA_CELULA * 1.16, 1);
  spriteArco.renderOrder = 9;
  spriteArco.visible = false;

  const matArcoX = new T.SpriteMaterial({
    map: texArcoX, transparent: true, opacity: 0.48, toneMapped: false, fog: false, depthTest: true, depthWrite: false,
  });
  ancorarNosPes(matArcoX);
  const spriteArcoX = new T.Sprite(matArcoX);
  spriteArcoX.center.set(0.5, ANCORA_Y_NORM);
  spriteArcoX.scale.set(ESCALA_CELULA * 1.12, ESCALA_CELULA * 1.12, 1);
  spriteArcoX.renderOrder = 8;
  spriteArcoX.visible = false;

  grupo.add(spriteArcoX, spriteArco);

  const particulas = criarSistemaParticulas(cena);
  const fantasmas = criarFantasmas(cena,mapas.combo);
  const quadroAtual = {};
  const corpo = { y:0, escalaY:1 };
  let passo = 0;

  function criarVisualFerreiro(e) {
    const folhasLocal = {};
    for (const [nome, info] of Object.entries(mapasFerreiro)) {
      folhasLocal[nome] = {
        mapa: clonarTextura(info.mapa),
        branco: clonarTextura(info.branco),
        colunas: info.colunas,
        linhas: info.linhas,
      };
    }
    const matSombraC = sombra.clone();
    matSombraC.opacity = 0.85;
    const { grupo: gr, sprite: sp, pe: peC } = personagem(
      cena, folhasLocal.entrada.mapa, FERREIRO_ESCALA, FERREIRO_ESCALA, matSombraC, FERREIRO_ANCORA_NORM,
    );
    peC.geometry.dispose();
    peC.geometry = new T.PlaneGeometry(FERREIRO_ALTURA * 0.88, FERREIRO_ALTURA * 0.48);
    peC.position.y = 0.015;
    const sinal = { visible: false };
    const fundo = { visible: false };
    const barra = { visible: false };
    return {
      grupo: gr, sprite: sp, sinal, fundo, barra,
      ehFerreiro: true,
      folhasFerreiro: folhasLocal,
      estadoVisual: criarEstadoVisualFerreiro(e),
      referencia: e,
      ultimoEstado: null,
    };
  }

  function criarVisualConstructo(e) {
    if (e.tipo === 'ferreiro') return criarVisualFerreiro(e);
    const visual = aparencias[e.tipo] ?? aparencias.maior;
    const escala = visual.altura * CONSTRUCTO_CELULA / CONSTRUCTO_CORPO_PX;
    const { andar, ataque, branco } = conjuntos.get(visual.arquivos);
    const texAnd = clonarTextura(andar);
    const texAtq = clonarTextura(ataque);
    const texBranco = clonarTextura(branco);
    const matSombraC = sombra.clone();
    matSombraC.opacity = 0.82;
    const { grupo: gr, sprite: sp, pe: peC } = personagem(
      cena, texAnd, escala, escala, matSombraC, CONSTRUCTO_ANCORA_NORM,
    );
    peC.geometry.dispose();
    peC.geometry = new T.PlaneGeometry(visual.altura*0.82, visual.altura*0.46);
    peC.position.y = 0.015;
    const raio = e.parametros.alcance;
    const sinal = efeito(new T.RingGeometry(raio-0.15, raio, 48), 0xff6527, 0.85, 4);
    const pulso = efeito(new T.RingGeometry(raio-0.08, raio, 48), 0xffdf82, 0.9, 5);
    sinal.add(pulso);
    sinal.rotation.x = -Math.PI / 2;
    sinal.position.y = 0.14;
    if (e.area === 'alta') sinal.rotation.x += Math.atan(1/7);
    const fundo = efeito(new T.PlaneGeometry(2.15, 0.2), 0x161218, 0.92, 6);
    const barra = efeito(new T.PlaneGeometry(2.02, 0.11), 0x2fa36b, 1, 7);
    fundo.position.y = barra.position.y = visual.altura + 0.5;
    fundo.rotation.x = barra.rotation.x = inclinacaoCamera;
    gr.add(sinal, fundo, barra);
    return { grupo: gr, sprite: sp, sinal, pulso, visual, fundo, barra, texAnd, texAtq, texBranco, ultimoEstado: null };
  }

  const inimigos = new Map();
  // Mantém a pilha de ferrugem animando por alguns segundos mesmo após restaurar() remover o constructo da lista.
  const escombros = new Map();

  return (jogo, t, caminhada, dt = 0.016) => {
    let tremor = 0;
    if (jogo.eventos?.length) {
      for (const ev of jogo.eventos.splice(0)) {
        if (ev.tipo === 'acerto') {
          particulas.emitir(ev.x, ev.z, ev.ato, ev.morreu);
          tremor = Math.max(tremor, ev.ato === 3 || ev.morreu ? 0.22 : 0.11);
        } else if (ev.tipo === 'dano-jogador') {
          tremor = Math.max(tremor, 0.18);
        }
      }
    }

    const { x, z, frente } = jogo;
    grupo.position.set(x, sobrePonte(x, z) ? 0.06 : 0.025, z);
    passo = caminhada > 0.0005 && !jogo.golpe && !jogo.ato && !jogo.retorno ? passo + caminhada * 1.85 : 0;
    const { folha, quadro, linha, espelho } = pose(jogo, t, passo, quadroAtual);
    animarCorpo(corpo,jogo,folha,t);
    sprite.position.set(corpo.x,corpo.y,corpo.z);
    sprite.scale.set(ESCALA_CELULA*corpo.escalaX,ESCALA_CELULA*corpo.escalaY,1);
    sprite.material.rotation = corpo.rotacao;
    fantasmas(jogo,dt,grupo.position.y);
    const ref = mapas[folha];
    if (sprite.material.map !== ref.mapa) {
      sprite.material.map = ref.mapa;
      sprite.material.needsUpdate = true;
    }
    aplicarQuadro(ref.mapa, ref.colunas, ref.linhas, quadro, linha, espelho);

    if (jogo.retorno > 0) {
      sprite.material.color.set(0xd8c8c8);
    } else if (jogo.invulneravel > 0.56 && jogo.vida < 100) {
      sprite.material.color.set(0xffa596);
    } else {
      sprite.material.color.set(0xffffff);
    }

    // Empurrão desarmado (antes da espada de Ogum).
    const armado = jogo.poderes.includes('corte');
    const pulsoDesarmado = !armado && !jogo.retorno ? jogo.golpe : 0;
    golpeDesarmado.visible = pulsoDesarmado > 0;
    if (golpeDesarmado.visible) {
      golpeDesarmado.rotation.z = Math.atan2(-frente.z, frente.x);
      golpeDesarmado.scale.setScalar(2.4 * (1 - pulsoDesarmado * 1.9));
      golpeDesarmado.material.opacity = pulsoDesarmado * 3.5;
    }

    // Arco de corte de Ogum sincronizado com o impacto (e rastro em X no Ato 2).
    const arco = jogo.ultimoArco;
    const durArco = arco?.ato === 3 ? 0.24 : 0.18;
    if (armado && !jogo.retorno && arco && arco.ato > 0 && arco.tempo < durArco) {
      const lin = direcao4(arco.dir);
      const col = arco.ato - 1;
      aplicarQuadro(texArco, 3, 4, col, lin, false);
      const prog = arco.tempo / durArco;
      spriteArco.visible = true;
      spriteArco.position.set(arco.dir.x * 0.72, 0.05, arco.dir.z * 0.45);
      const scl = ESCALA_CELULA * (1.1 + col * 0.1) * (0.94 + prog * 0.14);
      spriteArco.scale.set(scl, scl, 1);
      matArco.rotation = inclinacaoArcoDiagonal(arco.dir, lin);
      matArco.opacity = Math.max(0, 1 - prog * 0.95);
    } else {
      spriteArco.visible = false;
    }

    const arcoX = jogo.arcoAnteriorX;
    if (armado && !jogo.retorno && arcoX?.ativo) {
      const lin = direcao4(arcoX.dir);
      aplicarQuadro(texArcoX, 3, 4, 0, lin, false);
      spriteArcoX.visible = true;
      spriteArcoX.position.set(arcoX.dir.x * 0.65, 0.04, arcoX.dir.z * 0.4);
      matArcoX.rotation = inclinacaoArcoDiagonal(arcoX.dir, lin);
      matArcoX.opacity = Math.max(0, 0.55 * (1 - arcoX.tempo / 0.22));
    } else {
      spriteArcoX.visible = false;
    }

    // Detecta constructos derrotados e removidos por restaurar() (ou desmonte do Ferreiro) para concluir a animação de desmoronamento.
    const idsPresentes = new Set(jogo.inimigos.map(e => e.id));
    for (const [id, v] of inimigos) {
      const ferreiroDerrotado = v.ehFerreiro && (jogo.desmonte || jogo.conexoes.includes('ogum'));
      if (!idsPresentes.has(id) && v.ultimoEstado && (jogo.conexoes.includes(id) || ferreiroDerrotado) && !escombros.has(id)) {
        escombros.set(id, { ...v.ultimoEstado, vida: 0, tempoMorte: 0 });
      }
      v.grupo.visible = false;
    }

    for (const [id, esc] of escombros) {
      esc.tempoMorte += dt;
      if (esc.tempoMorte > 2.8) {
        escombros.delete(id);
        continue;
      }
      const v = inimigos.get(id);
      const d = distancia(esc, jogo);
      if (!v || d > 22) continue;
      v.grupo.visible = true;
      const altura = esc.area ? alturaOgum(esc.z) - alturaOgum(jogo.z) : 0;
      v.grupo.position.set(esc.x, altura + (sobrePonte(esc.x, esc.z) ? 0.066 : 0.026), esc.z);
      if (v.ehFerreiro) {
        const pf = poseFerreiro(esc, null, dt);
        const refF = v.folhasFerreiro[pf.folha];
        if (v.sprite.material.map !== refF.mapa) {
          v.sprite.material.map = refF.mapa;
          v.sprite.material.needsUpdate = true;
        }
        aplicarQuadro(refF.mapa, refF.colunas, refF.linhas, pf.quadro, 0, pf.espelho);
      } else {
        const pc = poseConstructo(esc);
        v.sprite.material.map = v.texAtq;
        aplicarQuadro(v.texAtq, 8, 1, pc.quadro, 0, pc.espelho);
      }
      v.sprite.material.color.set(0xffffff);
      v.sprite.material.opacity = esc.tempoMorte > 2.1 ? Math.max(0, 1 - (esc.tempoMorte - 2.1) / 0.7) : 1;
      v.sprite.material.depthWrite = false;
      v.sprite.position.y = 0;
      v.sprite.material.rotation = 0;
      v.sinal.visible = v.fundo.visible = v.barra.visible = false;
    }

    for (const e of jogo.inimigos) {
      const d = distancia(e, jogo);
      if (d > (e.tipo === 'ferreiro' ? 26 : 18) || (e.area && !e.vida && e.tempoMorte > 2.8)) continue;
      if (!inimigos.has(e.id)) inimigos.set(e.id, criarVisualConstructo(e));
      const v = inimigos.get(e.id);
      v.ultimoEstado = { x: e.x, z: e.z, olharX: e.olharX ?? -1, area: e.area };
      v.grupo.visible = true;
      const altura = e.area ? alturaOgum(e.z) - alturaOgum(jogo.z) : 0;
      v.grupo.position.set(e.x, altura + (sobrePonte(e.x,e.z) ? 0.066 : 0.026), e.z);

      if (v.ehFerreiro) {
        if (v.referencia !== e) {
          v.referencia = e;
          v.estadoVisual = criarEstadoVisualFerreiro(e);
        }
        const pf = poseFerreiro(e, v.estadoVisual, dt);
        const refF = v.folhasFerreiro[pf.folha];
        const texAlvo = (e.flashBranco ?? 0) > 0 && e.vida > 0 ? refF.branco : refF.mapa;
        if (v.sprite.material.map !== texAlvo) {
          v.sprite.material.map = texAlvo;
          v.sprite.material.needsUpdate = true;
        }
        aplicarQuadro(texAlvo, refF.colunas, refF.linhas, pf.quadro, 0, pf.espelho);
        const sumindo = !e.vida && e.tempoMorte > 2.1;
        v.sprite.material.depthWrite = e.vida > 0;
        v.sprite.material.opacity = sumindo ? Math.max(0, (2.8 - e.tempoMorte) / 0.7) : 1;
        v.sprite.material.color.set(0xffffff);
        v.sprite.position.y = e.vida > 0 && e.andando && !e.preparo && !e.golpeVisual
          ? Math.abs(Math.sin(t * 5.8)) * 0.12
          : 0;
        v.sprite.material.rotation = 0;
        continue;
      }

      const pc = poseConstructo(e);
      if (pc.folha === 'andando') {
        if (v.sprite.material.map !== v.texAnd) {
          v.sprite.material.map = v.texAnd;
          v.sprite.material.needsUpdate = true;
        }
        aplicarQuadro(v.texAnd, 6, 1, pc.quadro, 0, pc.espelho);
      } else {
        const texAlvo = (e.flashBranco ?? 0) > 0 && e.vida > 0 ? v.texBranco : v.texAtq;
        if (v.sprite.material.map !== texAlvo) {
          v.sprite.material.map = texAlvo;
          v.sprite.material.needsUpdate = true;
        }
        aplicarQuadro(texAlvo, 8, 1, pc.quadro, 0, pc.espelho);
      }

      const sumindo = e.area && !e.vida && e.tempoMorte > 2.1;
      v.sprite.material.depthWrite = e.vida > 0;
      v.sprite.material.opacity = sumindo ? Math.max(0, (2.8-e.tempoMorte)/0.7) : 1;
      v.sprite.position.y = e.vida > 0 && e.andando ? Math.abs(Math.sin(t * 7.5)) * 0.08 : 0;
      v.sprite.material.rotation = 0;

      if (!e.vida) {
        v.sprite.material.color.set(0xffffff);
        v.sinal.visible = v.fundo.visible = v.barra.visible = false;
      } else if ((e.flashBranco ?? 0) > 0) {
        v.sprite.material.color.set(0xffffff);
      } else {
        v.sprite.material.color.setRGB(...v.visual.cor);
        if (e.preparo > 0) v.sprite.material.color.lerp(new T.Color(0xff9a6e), 0.58);
      }

      if (e.vida > 0) {
        v.sinal.visible = e.preparo > 0;
        const fase = 1 - e.preparo / e.parametros.preparo;
        v.sinal.material.opacity = 0.55 + 0.45*fase;
        v.pulso.scale.setScalar(0.12 + fase*0.88);
        v.fundo.visible = v.barra.visible = e.tipo !== 'maior';
        const max = e.vidaMax ?? vidaConstructo;
        const frac = Math.max(0.001, e.vida / max);
        v.barra.scale.x = frac;
        v.barra.position.x = (frac - 1) * 1.01;
        v.barra.material.color.setHex(frac < 0.35 ? 0xff6b27 : e.tipo === 'automato' ? 0xc0c8cc : 0x2fa36b);
      }
    }

    particulas.atualizar(dt);
    return tremor;
  };
}
