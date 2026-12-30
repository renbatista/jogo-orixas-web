import * as T from 'three';
import { distancia, sobrePonte } from './mapa.js';

async function textura(nome) {
  const mapa = await new T.TextureLoader().loadAsync('./assets/sprites/' + nome + '.png');
  mapa.colorSpace = T.SRGBColorSpace;
  mapa.magFilter = mapa.minFilter = T.NearestFilter;
  mapa.generateMipmaps = false;
  return mapa;
}

function personagem(cena, mapa, largura, altura, sombra) {
  const grupo = new T.Group();
  const sprite = new T.Sprite(new T.SpriteMaterial({
    map: mapa, toneMapped: false, fog: false, alphaTest: 0.5, depthTest: false, depthWrite: false,
  }));
  sprite.center.set(0.5, 0);
  sprite.scale.set(largura, altura, 1);
  sprite.renderOrder = 5;
  const pe = new T.Mesh(new T.PlaneGeometry(largura * 0.9, 1.1), sombra);
  pe.rotation.x = -Math.PI / 2;
  grupo.add(sprite, pe);
  cena.add(grupo);
  return { grupo, sprite };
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

export async function personagens(cena, sombra) {
  const [mapa, ferro] = await Promise.all([textura('iniciado'), textura('ferrugem')]);
  mapa.repeat.set(0.2, 1 / 3);
  const { grupo, sprite } = personagem(cena, mapa, 1.88, 2.35, sombra);
  sprite.renderOrder = 7;
  const arma = espada();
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
    fundo.rotation.x = barra.rotation.x = -0.715;
    barra.renderOrder = 6;
    grupo.add(sinal, fundo, barra);
    return { grupo, sprite, sinal, fundo, barra };
  }

  const inimigos = new Map();
  return (jogo, t, caminhada) => {
    const { x, z, frente } = jogo;
    grupo.position.set(x, sobrePonte(x, z) ? 0.06 : 0.025, z);
    const esquerda = frente.x < 0;
    const linha = Math.abs(frente.x) > Math.abs(frente.z) ? 2 : frente.z > 0 ? 1 : 0;
    passo = caminhada ? passo + caminhada * 2.45 : 0;
    const quadro = jogo.golpe ? 4 : Math.floor(passo) % 4;
    mapa.repeat.x = esquerda ? -0.2 : 0.2;
    mapa.offset.set((quadro + Number(esquerda)) / 5, (2 - linha) / 3);
    sprite.material.color.set(jogo.invulneravel > 0.53 ? 0xff7662 : 0xffffff);
    sprite.material.rotation = jogo.retorno ? -1.35 : 0;
    arma.visible = jogo.poderes.includes('corte');
    arma.position.set((esquerda ? -1 : 1) * (jogo.golpe ? 0.8 : 0.52), jogo.golpe ? 1.85 : 1.28, 0);
    arma.rotation.z = (esquerda ? 1 : -1) * (jogo.golpe ? 2.4 - jogo.golpe * 8 : 0.38);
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
