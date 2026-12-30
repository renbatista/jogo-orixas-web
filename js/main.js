import { comparacao } from './comparacao.js';
import * as T from 'three';
import { criarCena } from './cena.js';
import { criarCamera } from './camera.js';
import { controles } from './controles.js';
import { carregar, salvar } from './save.js';
import { mover, frenteCancela } from './movimento.js';

const aviso = document.querySelector('#aviso');
const tela = document.querySelector('#tela');
if (document.fullscreenEnabled) {
  tela.hidden = false;
  tela.onclick = () => document.fullscreenElement
    ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  document.addEventListener('fullscreenchange', () => {
    tela.ariaLabel = tela.title = document.fullscreenElement ? 'Sair da tela cheia' : 'Tela cheia';
  });
}

async function iniciar() {
  const leve = matchMedia('(pointer: coarse)').matches;
  const render = new T.WebGLRenderer({
    canvas: document.querySelector('canvas'), antialias: !leve,
  });
  render.setPixelRatio(Math.min(devicePixelRatio, leve ? 1 : 1.5));
  render.shadowMap.enabled = true;
  render.shadowMap.type = T.PCFShadowMap;
  // Só a vegetação e a arquitetura, ambas estáticas, projetam sombras reais.
  render.shadowMap.autoUpdate = false;
  render.shadowMap.needsUpdate = true;
  render.toneMapping = T.ACESFilmicToneMapping;
  render.toneMappingExposure = 1.06;
  const { camera, ajustar, seguir } = criarCamera();
  function redimensionar() {
    ajustar();
    render.setSize(innerWidth, innerHeight, false);
  }
  redimensionar();
  window.addEventListener('resize', redimensionar);
  const { cena, atualizar, prepararPolyHaven, aplicar } = await criarCena(leve);
  comparacao(prepararPolyHaven, aplicar);
  const direcao = controles(document.querySelector('#joystick'));
  let posicao = carregar();
  let anterior = performance.now(), mudou = false;
  function gravar() {
    if (mudou) salvar(posicao);
    mudou = false;
  }
  window.addEventListener('pagehide', gravar);
  document.addEventListener('visibilitychange', gravar);
  render.setAnimationLoop(agora => {
    const segundos = Math.min(0.1, Math.max(0, agora - anterior) / 1000);
    anterior = agora;
    const destino = mover(posicao, direcao(), segundos);
    const dx = destino.x - posicao.x, dz = destino.z - posicao.z;
    posicao = destino;
    if (dx || dz) mudou = true;
    else gravar();
    seguir(posicao);
    atualizar(agora / 1000, posicao, dx, dz);
    const mensagem = posicao.z === frenteCancela ? 'Cancela fechada' : '';
    if (aviso.textContent !== mensagem) aviso.textContent = mensagem;
    render.render(cena, camera);
  });
}

iniciar().catch(erro => {
  console.error(erro);
  aviso.textContent = 'Falha ao abrir a cena. Confira o suporte a WebGL 2 e recarregue a página.';
});
