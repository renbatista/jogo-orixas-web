import * as T from 'three';
import { inclinacaoCamera } from './camera.js';
import { distancia, sobrePonte } from './mapa.js';
import {
  ALTURA_CORPO_PX,
  ANCORA_Y,
  BASE_SPRITES,
  CELULA_PX,
  folhas,
  impactos,
  pose,
  tempoCombo,
} from './protagonista.js';

// Protagonista grande estilo Chrono Trigger / Trials of Mana: corpo ~2.55 m, célula 160×160 => ~4.43 m.
const ALTURA_CORPO = 2.55;
const ESCALA_CELULA = (ALTURA_CORPO / ALTURA_CORPO_PX) * CELULA_PX;
const ANCORA_Y_NORM = (CELULA_PX - ANCORA_Y) / CELULA_PX;

async function textura(caminho) {
  const mapa = await new T.TextureLoader().loadAsync(caminho);
  mapa.colorSpace = T.SRGBColorSpace;
  mapa.magFilter = mapa.minFilter = T.NearestFilter;
  mapa.generateMipmaps = false;
  mapa.wrapS = mapa.wrapT = T.ClampToEdgeWrapping;
  return mapa;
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
    map: mapa, toneMapped: false, fog: false, alphaTest: 0.5, depthTest: false, depthWrite: false,
  }));
  sprite.center.set(0.5, centroY);
  sprite.scale.set(largura, altura, 1);
  sprite.renderOrder = 5;
  const pe = new T.Mesh(new T.PlaneGeometry(largura * 0.9, 1.1), sombra);
  pe.rotation.x = -Math.PI / 2;
  pe.position.y = 0.01;
  grupo.add(sprite, pe);
  cena.add(grupo);
  return { grupo, sprite, pe };
}

function efeito(geometria, cor, opacidade = 1) {
  const mesh = new T.Mesh(geometria, new T.MeshBasicMaterial({
    color: cor, transparent: true, opacity: opacidade, fog: false, toneMapped: false,
    side: T.DoubleSide, depthWrite: false, depthTest: false,
  }));
  mesh.renderOrder = 4;
  return mesh;
}

export async function personagens(cena, sombra) {
  const [mapas, ferro] = await Promise.all([
    carregarProtagonista(),
    textura('./assets/sprites/ferrugem.png'),
  ]);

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

  sprite.renderOrder = 7;
  const golpe = efeito(new T.RingGeometry(0.89, 1, 36, 1, -1.2, 2.4), 0xffda91);
  golpe.rotation.x = -Math.PI / 2;
  grupo.add(golpe);
  let passo = 0;

  function constructo() {
    const { grupo, sprite } = personagem(cena, ferro, 2.32, 2.32, sombra);
    const sinal = efeito(new T.RingGeometry(2.13, 2.25, 48), 0xff6527);
    sinal.rotation.x = -Math.PI / 2;
    const fundo = efeito(new T.PlaneGeometry(1.9, 0.18), 0x20161a);
    const barra = efeito(new T.PlaneGeometry(1.8, 0.095), 0xff692d);
    fundo.position.y = barra.position.y = 3.25;
    fundo.rotation.x = barra.rotation.x = inclinacaoCamera;
    barra.renderOrder = 6;
    grupo.add(sinal, fundo, barra);
    return { grupo, sprite, sinal, fundo, barra };
  }

  const inimigos = new Map();
  return (jogo, t, caminhada) => {
    const { x, z, frente } = jogo;
    grupo.position.set(x, sobrePonte(x, z) ? 0.06 : 0.025, z);
    passo = caminhada > 0.0005 && !jogo.golpe && !jogo.ato && !jogo.retorno ? passo + caminhada * 1.85 : 0;
    const { folha, quadro, linha, espelho } = pose(jogo, t, passo);
    const ref = mapas[folha];
    if (sprite.material.map !== ref.mapa) {
      sprite.material.map = ref.mapa;
      sprite.material.needsUpdate = true;
    }
    aplicarQuadro(ref.mapa, ref.colunas, ref.linhas, quadro, linha, espelho);

    if (jogo.retorno > 0) {
      sprite.material.color.set(0xd8c8c8);
      sprite.material.rotation = 0;
    } else if (jogo.invulneravel > 0.56 && jogo.vida < 100) {
      sprite.material.color.set(0xffa596);
      sprite.material.rotation = 0;
    } else {
      sprite.material.color.set(0xffffff);
      sprite.material.rotation = 0;
    }

    const espada = folha === 'combo';
    let pulso = jogo.golpe;
    if (espada) {
      const ms = tempoCombo(jogo.golpe);
      const inicio = impactos.findLast(instante => instante <= ms);
      pulso = inicio === undefined ? 0 : Math.max(0, 0.28 - (ms - inicio) / 1000);
    }
    golpe.visible = !jogo.retorno && pulso > 0;
    golpe.rotation.z = Math.atan2(-frente.z, frente.x);
    golpe.scale.setScalar((espada ? 3.25 : 2.4) * (1 - pulso * 1.9));
    golpe.material.opacity = pulso * 3.5;

    for (const v of inimigos.values()) v.grupo.visible = false;
    for (const e of jogo.inimigos) {
      const d = distancia(e, jogo);
      if (!e.vida || d > 16) continue;
      if (!inimigos.has(e.id)) inimigos.set(e.id, constructo());
      const v = inimigos.get(e.id);
      v.grupo.visible = true;
      v.sprite.material.depthTest = d > 7.8;
      v.grupo.position.set(e.x, sobrePonte(e.x, e.z) ? 0.066 : 0.026, e.z);
      v.sprite.position.y = e.andando ? Math.abs(Math.sin(t * 8)) * 0.15 : 0;
      v.sprite.material.rotation = e.impacto ? 0.16 : e.andando ? Math.cos(t * 8) * 0.04 : 0;
      v.sprite.material.color.set(e.impacto ? 0xff9f85 : e.preparo ? 0xff692a : 0xffffff);
      v.sinal.visible = e.preparo > 0;
      v.sinal.material.opacity = 1 - e.preparo;
      v.fundo.visible = v.barra.visible = d < 7.8;
      v.barra.scale.x = e.vida / (e.vidaMax ?? 60);
      v.barra.position.x = (v.barra.scale.x - 1) * 0.9;
    }
  };
}
