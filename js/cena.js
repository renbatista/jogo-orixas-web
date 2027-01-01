import { visualFerreiro } from './visual-ferreiro.js';
import { suavizarOclusao } from './profundidade.js';
import { visuaisPuzzles } from './visual-puzzles.js';
import { alturaOgum } from './ogum.js';
import { marcosOgum } from './marcos-ogum.js';
import { paisagemOgum } from './paisagem-ogum.js';
import * as T from 'three';
import { materiais, radial } from './materiais.js';
import { construtor } from './geometria.js';
import { estruturas } from './estruturas.js';
import { mata } from './mata.js';
import { personagens } from './sprites.js';
import { ponte, terreno } from './terreno.js';
import { hub } from './hub.js';
import { bloqueado } from './movimento.js';
import { cancela, forja as oficina, regiaoEm, regioes } from './mapa.js';

function iluminar(cena, leve) {
  cena.background = new T.Color(0xf6c58b);
  cena.fog = new T.Fog(0xe2a55e, 35, 70);
  cena.add(new T.HemisphereLight(0xffdfb0, 0x8492bc, 1.08));
  const sol = new T.DirectionalLight(0xffb457, 5.3);
  sol.position.set(-36, 38, -24);
  sol.target.position.set(0, 0, -2);
  sol.castShadow = true;
  Object.assign(sol.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 5, far: 135 });
  sol.shadow.mapSize.setScalar(leve ? 1024 : 2048);
  sol.shadow.normalBias = 0.03;
  sol.shadow.bias = -0.0003;
  cena.add(sol, sol.target);
  const contraluz = new T.DirectionalLight(0xffd0a0, 0.78);
  contraluz.position.set(12, 6, 14);
  cena.add(contraluz);
  return sol;
}

function feixes(cena) {
  // Feixes entre as árvores alinhados ao sol baixo do oeste-noroeste.
  const horizonte = new T.Sprite(new T.SpriteMaterial({
    map: radial([[0, 0.85], [0.13, 0.48], [0.41, 0.25], [1, 0]]),
    color: 0xffa642, opacity: 0.34, fog: false, depthWrite: false,
    blending: T.AdditiveBlending, toneMapped: false,
  }));
  horizonte.position.set(-10.5, 4.2, -19);
  horizonte.scale.setScalar(18);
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
    // Estrada de Ogum e varanda da forja
    [-19.5, -10.5, 1.8, 0.10], [-15.2, -9.2, 1.4, 0.12], [-11.5, -11.5, 2.1, 0.11],
    [-13.0, -5.8, 1.3, 0.09],
    // Encruzilhada e árvore grande
    [-4.8, -5.5, 1.7, 0.12], [-1.8, -4.0, 2.2, 0.11], [1.6, -2.2, 1.6, 0.10],
    [4.4, -4.8, 1.9, 0.09], [3.2, 2.6, 2.3, 0.08],
  ]) {
    const raio = new T.Mesh(plano, new T.MeshBasicMaterial({
      map: textura, blending: T.AdditiveBlending, color: 0xffaa44,
      transparent: true, depthWrite: false, opacity: intensidade, toneMapped: false, fog: false,
    }));
    raio.position.set(x, 4.9, z);
    raio.scale.set(tam, 15, 1);
    raio.rotation.set(-0.48, 0, 0.86);
    cena.add(raio);
  }
}

function poeira(cena, sorte, leve) {
  const pontoTex = radial([[0, 1], [0.2, 1], [0.44, 0.23], [1, 0]]);

  function camada(qtd, gerar, cor, tam, opacidade) {
    const vertices = [];
    for (let i = 0; i < qtd; i++) vertices.push(...gerar());
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    const pontos = new T.Points(geo, new T.PointsMaterial({
      map: pontoTex, color: cor, size: tam, opacity: opacidade,
      blending: T.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false,
    }));
    cena.add(pontos);
    return pontos;
  }

  const douradaA = camada(leve ? 60 : 130, () => [sorte(-26, 22), sorte(0.35, 5.2), sorte(-22, 16)], 0xffd86e, 0.17, 0.72);
  const douradaB = camada(leve ? 50 : 110, () => [sorte(-26, 22), sorte(0.6, 6.0), sorte(-22, 16)], 0xffc668, 0.14, 0.62);
  const forja = camada(
    leve ? 10 : 22,
    () => [oficina.x - 0.72 + sorte(-0.46, 0.46), sorte(0.6, 1.48), oficina.z + sorte(-0.1, 0.26)],
    0xff9b39, 0.065, 0.74,
  );

  return t => {
    douradaA.position.set(Math.sin(t * 0.24) * 1.15, Math.sin(t * 0.48) * 0.28, Math.cos(t * 0.14) * 0.85);
    douradaA.rotation.z = Math.sin(t * 0.17) * 0.045;
    douradaB.position.set(Math.cos(t * 0.19) * 0.95, Math.sin(t * 0.37 + 1.4) * 0.32, Math.sin(t * 0.16) * 0.75);
    douradaB.rotation.z = Math.cos(t * 0.15) * 0.038;

    forja.position.set(Math.sin(t * 0.6) * 0.18, ((t * 0.32) % 0.85), Math.cos(t * 0.5) * 0.14);
  };
}

export async function criarCena(leve) {
  const cena = new T.Scene();
  const sol = iluminar(cena, leve);
  const m = await materiais(cena);
  const pe = { value: new T.Vector3() };
  for (const mat of Object.values(m)) suavizarOclusao(mat, pe);
  const clareira = new T.Group(), estrada = new T.Group(), ogum = new T.Group();
  cena.add(clareira, estrada, ogum);
  const g = construtor(clareira, m);
  const atualizarHub = hub(g, leve);
  feixes(clareira);
  const vento = poeira(clareira, g.sorte, leve);

  // Apenas a fase ativa ocupa o cenário de travessia. A cancela de ferrugem
  // e o marco da antiga forja pertencem exclusivamente à Estrada de Ogum.
  const caminho = construtor(estrada, m);
  terreno(caminho, leve, true);
  ponte(caminho);
  mata(caminho, leve, true);
  caminho.montar();
  // Só o ferro da estrada perde a ferrugem. Conserva os mapas PBR do material.
  const limpeza = { value:0 };
  const ferro = m.ferro.clone();
  ferro.onBeforeCompile = shader => {
    m.ferro.onBeforeCompile(shader);
    shader.uniforms.limpeza = limpeza;
    shader.fragmentShader = 'uniform float limpeza;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>', `
        #include <color_fragment>
        float metal = dot(diffuseColor.rgb,vec3(0.30,0.59,0.11));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(0.15,0.17,0.2)+metal*0.72,limpeza);
      `);
  };
  const oficina = { ...m, ferro };
  const { grade, animar } = estruturas(ogum, oficina);
  const paisagem = paisagemOgum(ogum, m, leve);
  const marcos = marcosOgum(ogum, oficina);
  const puzzles = visuaisPuzzles(ogum, oficina);
  const ferreiro = visualFerreiro(ogum,oficina);
  const planoAtores = new T.Group();
  cena.add(planoAtores);
  const atores = await personagens(planoAtores, g.sombra);

  let anterior;
  function atualizar(t, jogo, caminhada, dt = 0.016) {
    const fase = regiaoEm(jogo);
    let mudou = fase !== anterior;
    anterior = fase;
    clareira.visible = !fase;
    estrada.visible = !!fase && fase !== regioes[0];
    ogum.visible = fase === regioes[0];
    planoAtores.position.y = ogum.visible ? alturaOgum(jogo.z) : 0;
    pe.value.set(jogo.x, planoAtores.position.y, jogo.z);
    if (ogum.visible) {
      const loteNovo = paisagem(jogo.z);
      const mudouPortao = marcos(jogo);
      limpeza.value = jogo.conexoes.includes('ogum') ? (jogo.desmonte?.tempo ?? 1.4)/1.4 : 0;
      mudou = ferreiro(jogo,t) || mudou;
      mudou = puzzles(jogo,t) || mudou;
      mudou ||= loteNovo || mudouPortao || Math.abs(sol.target.position.z-jogo.z)>11
        || Math.abs(sol.target.position.x-jogo.x)>10;
    }
    if (mudou) {
      estrada.position.x = fase?.entrada.x ?? 0;
      if (ogum.visible) sol.target.position.set(jogo.x, planoAtores.position.y, jogo.z);
      else sol.target.position.set(estrada.position.x, 0, fase ? -15 : -2);
      sol.position.copy(sol.target.position).add(new T.Vector3(-36, 38, -22));
    }
    if (!fase) {
      mudou = atualizarHub(t, jogo) || mudou;
      vento(t);
    } else if (ogum.visible) {
      const fechada = bloqueado(cancela, jogo.poderes);
      mudou ||= grade.visible !== fechada;
      grade.visible = fechada;
      animar(t);
    }
    const tremor = atores(jogo, t, caminhada, dt) ?? 0;
    return { mudou, tremor };
  }
  return { cena, atualizar };
}
