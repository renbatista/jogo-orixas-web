import * as T from 'three';
import { inclinacaoCamera } from './camera.js';
import { distancia, sobrePonte } from './mapa.js';

const baseProtagonista = './assets/sprites/protagonista/';
const alturaProtagonista = 2.20;
const alturaCorpoPx = 122;

async function textura(caminho) {
  const mapa = await new T.TextureLoader().loadAsync(caminho);
  mapa.colorSpace = T.SRGBColorSpace;
  mapa.magFilter = mapa.minFilter = T.NearestFilter;
  mapa.generateMipmaps = false;
  mapa.wrapS = mapa.wrapT = T.ClampToEdgeWrapping;
  return mapa;
}

async function carregarProtagonista() {
  const resposta = await fetch(baseProtagonista + 'manifest.json');
  if (!resposta.ok) throw new Error('Falha ao ler manifest.json do protagonista');
  const manifest = await resposta.json();
  const estados = ['parado', 'andando', 'golpe', 'recebendo-dano'];
  const direcoes = ['south', 'east', 'north', 'west'];
  const folhas = {};
  await Promise.all(estados.map(async estado => {
    folhas[estado] = {};
    await Promise.all(direcoes.map(async dir => {
      const info = manifest.animacoes[estado][dir];
      const map = await textura(baseProtagonista + info.arquivo);
      map.repeat.set(1 / info.quadros, 1);
      const escala = alturaProtagonista * (info.celula[0] / alturaCorpoPx);
      folhas[estado][dir] = { map, quadros: info.quadros, escala };
    }));
  }));
  return folhas;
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
  const efeito = new T.Mesh(geometria, new T.MeshBasicMaterial({
    color: cor, transparent: true, opacity: opacidade, fog: false, toneMapped: false,
    side: T.DoubleSide, depthWrite: false, depthTest: false,
  }));
  efeito.renderOrder = 4;
  return efeito;
}

function espada() {
  const grupo = new T.Group();
  // Lâmina, guarda e cabo. A empunhadura é a origem do movimento.
  for (const [y, l, h, cor] of [[0.52, 0.12, 0.9, 0xe3f3ff], [0.1, 0.39, 0.085, 0xffbf58], [-0.04, 0.09, 0.24, 0x8a5025]]) {
    const parte = efeito(new T.PlaneGeometry(l, h), cor);
    parte.position.y = y;
    parte.renderOrder = 8;
    grupo.add(parte);
  }
  return grupo;
}

function direcaoCardinal(frente) {
  if (Math.abs(frente.x) > Math.abs(frente.z)) return frente.x >= 0 ? 'east' : 'west';
  return frente.z >= 0 ? 'south' : 'north';
}

export async function personagens(cena, sombra) {
  const [folhas, ferro] = await Promise.all([
    carregarProtagonista(),
    textura('./assets/sprites/ferrugem.png'),
  ]);
  const inicial = folhas.parado.south;
  const { grupo, sprite, pe } = personagem(cena, inicial.map, inicial.escala, inicial.escala, sombra, 0.15);
  pe.geometry.dispose();
  pe.geometry = new T.PlaneGeometry(1.65, 1.05);
  // Sombra alongada do sol baixo (-46, 23, -34) estendida em +x, +z.
  const matSombraLonga = sombra.clone();
  matSombraLonga.opacity = 0.42;
  const sombraLonga = new T.Mesh(new T.PlaneGeometry(3.2, 0.95), matSombraLonga);
  sombraLonga.rotation.x = -Math.PI / 2;
  sombraLonga.rotation.z = -Math.atan2(34, 46);
  sombraLonga.position.set(1.15, 0.008, 0.85);
  grupo.add(sombraLonga);

  sprite.renderOrder = 7;
  const arma = espada();
  arma.visible = false;
  const golpe = efeito(new T.RingGeometry(0.89, 1, 36, 1, -1.2, 2.4), 0xffda91);
  golpe.rotation.x = -Math.PI / 2;
  grupo.add(arma, golpe);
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
    const dir = direcaoCardinal(frente);
    const esquerda = dir === 'west';
    let estado = 'parado';
    let quadro = 0;

    if (jogo.retorno > 0) {
      estado = 'recebendo-dano';
      quadro = folhas[estado][dir].quadros - 1;
      passo = 0;
    } else if (jogo.invulneravel > 0.37 && jogo.vida < 100) {
      estado = 'recebendo-dano';
      const total = folhas[estado][dir].quadros;
      const progresso = Math.min(0.999, Math.max(0, (0.82 - jogo.invulneravel) / 0.45));
      quadro = Math.floor(progresso * total);
      passo = 0;
    } else if (jogo.golpe > 0) {
      estado = 'golpe';
      const total = folhas[estado][dir].quadros;
      const progresso = Math.min(0.999, Math.max(0, 1 - jogo.golpe / 0.28));
      quadro = Math.floor(progresso * total);
      passo = 0;
    } else if (caminhada > 0.0005) {
      estado = 'andando';
      passo += caminhada * 2.15;
      quadro = Math.floor(passo) % folhas[estado][dir].quadros;
    } else {
      passo = 0;
      quadro = Math.floor(t * 5) % folhas.parado[dir].quadros;
    }

    const anim = folhas[estado][dir];
    if (sprite.material.map !== anim.map) {
      sprite.material.map = anim.map;
      sprite.material.needsUpdate = true;
    }
    sprite.scale.set(anim.escala, anim.escala, 1);
    anim.map.offset.set(quadro / anim.quadros, 0);

    if (jogo.retorno > 0) {
      sprite.material.color.set(0xb89c9c);
      sprite.material.rotation = -0.25;
    } else if (jogo.invulneravel > 0.37 && jogo.vida < 100) {
      sprite.material.color.set(0xffa596);
      sprite.material.rotation = 0;
    } else {
      sprite.material.color.set(0xffffff);
      sprite.material.rotation = 0;
    }

    // Sem arma no início; só exibe a espada de Ogum após forjar o corte.
    arma.visible = jogo.poderes.includes('corte');
    const ladoArma = esquerda ? -1 : 1;
    arma.position.set(ladoArma * (jogo.golpe ? 0.88 : 0.62), jogo.golpe ? 1.55 : 1.18, 0);
    arma.rotation.z = -ladoArma * (jogo.golpe ? 2.4 - jogo.golpe * 8 : 0.38);
    golpe.visible = jogo.golpe > 0;
    golpe.rotation.z = Math.atan2(-frente.z, frente.x);
    golpe.scale.setScalar((arma.visible ? 3.25 : 2.4) * (1 - jogo.golpe * 1.9));
    golpe.material.opacity = jogo.golpe * 3.5;

    for (const v of inimigos.values()) v.grupo.visible = false;
    for (const e of jogo.inimigos) {
      const d = distancia(e, jogo);
      if (!e.vida || d > 16) continue;
      if (!inimigos.has(e.id)) inimigos.set(e.id, constructo());
      const v = inimigos.get(e.id);
      v.grupo.visible = true;
      // Em combate, o telhado das casas não pode encobrir a ameaça.
      v.sprite.material.depthTest = d > 7.8;
      v.grupo.position.set(e.x, sobrePonte(e.x, e.z) ? 0.066 : 0.026, e.z);
      v.sprite.position.y = e.andando ? Math.abs(Math.sin(t * 8)) * 0.15 : 0;
      v.sprite.material.rotation = e.impacto ? 0.16 : e.andando ? Math.cos(t * 8) * 0.04 : 0;
      v.sprite.material.color.set(e.impacto ? 0xff9f85 : e.preparo ? 0xff692a : 0xffffff);
      v.sinal.visible = e.preparo > 0;
      v.sinal.material.opacity = 1 - e.preparo;
      v.fundo.visible = v.barra.visible = d < 7.8;
      v.barra.scale.x = e.vida / 60;
      v.barra.position.x = (v.barra.scale.x - 1) * 0.9;
    }
  };
}
