import * as T from 'three';
import { materiais, radial } from './materiais.js';
import { construtor } from './geometria.js';
import { estruturas } from './estruturas.js';
import { mata } from './mata.js';
import { personagens } from './sprites.js';
import { terreno } from './terreno.js';
import { hub } from './hub.js';
import { bloqueado } from './movimento.js';
import { cancela } from './mapa.js';

function iluminar(cena, leve) {
  cena.background = new T.Color(0xffdaa0);
  cena.fog = new T.Fog(0xffb56c, 37, 69);
  cena.add(new T.HemisphereLight(0xffebc8, 0x93b7df, 1.05));
  const sol = new T.DirectionalLight(0xffbc62, 5.5);
  sol.position.set(-30, 39, -36);
  sol.target.position.set(0, 0, 0);
  sol.castShadow = true;
  Object.assign(sol.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, far: 112 });
  sol.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  sol.shadow.normalBias = 0.025;
  sol.shadow.bias = -0.00025;
  cena.add(sol, sol.target);
  const contraluz = new T.DirectionalLight(0xffe0bd, 0.95);
  contraluz.position.set(4, 4, 7);
  cena.add(contraluz);
}

function feixes(cena) {
  // Feixes entre as árvores no eixo da luz do fim da tarde.
  const horizonte = new T.Sprite(new T.SpriteMaterial({
    map: radial([[0, 0.85], [0.13, 0.48], [0.41, 0.25], [1, 0]]),
    color: 0xffb448, opacity: 0.38, fog: false, depthWrite: false,
    blending: T.AdditiveBlending, toneMapped: false,
  }));
  horizonte.position.set(-3.7, 3.4, -13);
  horizonte.scale.setScalar(15);
  cena.add(horizonte);
  const faixa = document.createElement('canvas');
  faixa.width = 128;
  faixa.height = 256;
  const ctx = faixa.getContext('2d');
  const largura = ctx.createLinearGradient(0, 0, 128, 0);
  for (const [p, a] of [[0, 0], [0.25, 0.48], [0.6, 1], [1, 0]]) {
    largura.addColorStop(p, 'rgba(255,255,255,' + a + ')');
  }
  ctx.fillStyle = largura;
  ctx.fillRect(0, 0, 128, 256);
  ctx.globalCompositeOperation = 'destination-in';
  const altura = ctx.createLinearGradient(0, 0, 0, 256);
  altura.addColorStop(0, 'transparent');
  altura.addColorStop(0.33, 'white');
  altura.addColorStop(1, 'transparent');
  ctx.fillStyle = altura;
  ctx.fillRect(0, 0, 128, 256);
  const textura = new T.CanvasTexture(faixa);
  const plano = new T.PlaneGeometry();
  for (const [x, z, tam, intensidade] of [
    [-5.6, 2, 1.35, 0.13], [-4.5, 2, 0.32, 0.17], [-3.5, 2, 1.5, 0.2],
    [-2.7, 1, 0.44, 0.12], [-1.5, 2, 1.3, 0.09], [-3.9, 8, 2.6, 0.14],
    [-2.74, 8, 0.28, 0.11], [-4.6, 13, 2.9, 0.1], [1.2, -5, 1.8, 0.13],
  ]) {
    const raio = new T.Mesh(plano, new T.MeshBasicMaterial({
      map: textura, blending: T.AdditiveBlending, color: 0xffb249,
      transparent: true, depthWrite: false, opacity: intensidade, toneMapped: false, fog: false,
    }));
    raio.position.set(x, 4.9, z);
    raio.scale.set(tam, 14, 1);
    raio.rotation.set(-0.46, 0, 0.68);
    cena.add(raio);
  }
}

function poeira(cena, sorte) {
  const vertices = [];
  for (let i = 0; i < 160; i++) vertices.push(sorte(-23, 23), sorte(0.25, 5), sorte(-20, 18));
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  const particulas = new T.Points(geo, new T.PointsMaterial({
    map: radial([[0, 1], [0.2, 1], [0.44, 0.23], [1, 0]]),
    color: 0xffdd62, size: 0.131, blending: T.AdditiveBlending, transparent: true,
    depthWrite: false, toneMapped: false,
  }));
  cena.add(particulas);
  return t => {
    particulas.position.set(Math.sin(t * 0.27), Math.sin(t * 0.55) * 0.25, Math.cos(t * 0.12));
    particulas.rotation.z = Math.sin(t * 0.19) * 0.058;
  };
}

export async function criarCena(leve, comparar) {
  const cena = new T.Scene();
  iluminar(cena, leve);
  feixes(cena);
  const { m, aplicar } = await materiais(cena, comparar);
  const g = construtor(cena, m);
  const atores = await personagens(cena, g.sombra);
  const grade = estruturas(cena, m);
  const corrente = terreno(g, leve);
  hub(g);
  mata(g, leve);
  g.montar();
  const vento = poeira(cena, g.sorte);
  function atualizar(t, jogo, caminhada) {
    const fechada = bloqueado(cancela, jogo.poderes);
    const mudou = grade.visible !== fechada;
    grade.visible = fechada;
    atores(jogo, t, caminhada);
    corrente(t);
    vento(t);
    return mudou;
  }
  return { cena, atualizar, aplicar };
}
