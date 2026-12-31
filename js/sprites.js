import * as T from 'three';
import { inclinacaoCamera } from './camera.js';
import { distancia, sobrePonte } from './mapa.js';
import { folhas, impactos, pose, tempoCombo } from './protagonista.js';

const escala = 2.20 / 62; // altura do corpo, sem a margem transparente

async function textura(caminho) {
  const mapa = await new T.TextureLoader().loadAsync(caminho);
  mapa.colorSpace = T.SRGBColorSpace;
  mapa.magFilter = mapa.minFilter = T.NearestFilter;
  mapa.generateMipmaps = false;
  mapa.wrapS = mapa.wrapT = T.ClampToEdgeWrapping;
  return mapa;
}

async function carregarProtagonista() {
  const mapas = {};
  await Promise.all(Object.entries(folhas).map(async ([nome, [arquivo, colunas, linhas]]) => {
    const mapa = await textura('./assets/sprites/protagonista/' + arquivo);
    mapa.repeat.set(1 / colunas, 1 / linhas);
    mapas[nome] = mapa;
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
  const efeito = new T.Mesh(geometria, new T.MeshBasicMaterial({
    color: cor, transparent: true, opacity: opacidade, fog: false, toneMapped: false,
    side: T.DoubleSide, depthWrite: false, depthTest: false,
  }));
  efeito.renderOrder = 4;
  return efeito;
}

export async function personagens(cena, sombra) {
  const [mapas, ferro] = await Promise.all([
    carregarProtagonista(),
    textura('./assets/sprites/ferrugem.png'),
  ]);
  const { grupo, sprite, pe } = personagem(cena, mapas.desarmado, 40 * escala, 69 * escala, sombra, 5 / 69);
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
    passo = caminhada > 0.0005 && !jogo.golpe && !jogo.retorno ? passo + caminhada * 10 / 5.4 : 0;
    const { folha, quadro, linha } = pose(jogo, t, passo);
    const mapa = mapas[folha];
    sprite.material.map = mapa;
    mapa.offset.set(quadro * mapa.repeat.x, 1 - (linha + 1) * mapa.repeat.y);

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

    // O arco no chão marca o impacto. A lâmina já faz parte do personagem.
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
