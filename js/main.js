import * as T from 'three';
import { criarCena } from './cena.js';
import { criarCamera } from './camera.js';
import { controles } from './controles.js';
import { apagarSave, carregar, salvar } from './save.js';
import { distancia, regiaoEm } from './mapa.js';
import { iniciarJornada, atualizarJogo } from './jornada.js';
import { abrirIntroducao, prepararInterface, atualizarInterface } from './interface.js';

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
  const salvo = carregar();
  const jogo = iniciarJornada(salvo);
  abrirIntroducao(!salvo);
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
  const { cena, atualizar } = await criarCena(leve);
  const direcao = controles(document.querySelector('#joystick'));
  let ativo = false;
  let reiniciando = false;
  let anterior = performance.now(), proximoSave = 0, andava = false;
  const confirmar = document.querySelector('#confirmar-novo');
  const painelForja = document.querySelector('#painel-forja');
  const erroSave = document.querySelector('#erro-save');
  document.querySelector('#novo-jogo').onclick = () => {
    ativo = false;
    erroSave.hidden = true;
    confirmar.showModal();
  };
  // Só Cancelar e Esc fecham o diálogo. Ao reiniciar, o jogo continua
  // inativo até a recarga, inclusive em visibilitychange e pagehide.
  confirmar.onclose = painelForja.onclose = () => {
    anterior = performance.now();
    ativo = true;
  };
  document.querySelector('#cancelar').onclick = () => confirmar.close();
  document.querySelector('#recomecar').onclick = () => {
    try {
      apagarSave();
    } catch {
      erroSave.hidden = false;
      return;
    }
    reiniciando = true;
    location.reload();
  };

  function gravar() {
    if (ativo && !reiniciando) salvar(jogo);
  }
  window.addEventListener('pagehide', gravar);
  document.addEventListener('visibilitychange', () => {
    anterior = performance.now();
    gravar();
  });
  let tremor = 0;
  function desenhar(t, passo, dt = 0) {
    const { mudou, tremor: novoTremor } = atualizar(t, jogo, passo, dt);
    if (mudou) render.shadowMap.needsUpdate = true;
    tremor = Math.max(tremor, novoTremor);
    const sx = tremor ? (Math.random() - 0.5) * tremor : 0;
    const sy = tremor ? (Math.random() - 0.5) * tremor * 0.7 : 0;
    seguir(jogo, sx, sy);
    tremor = Math.max(0, tremor - dt * 1.4);
    render.render(cena, camera);
  }
  redimensionar();
  desenhar(0, 0, 0);
  window.addEventListener('resize', () => {
    redimensionar();
    if (!ativo) desenhar(0, 0, 0);
  });
  const consumirAcao = prepararInterface(!salvo, () => {
    ativo = true;
    anterior = performance.now();
    atualizarInterface(jogo);
    gravar();
  });
  const antes = { x:0, z:0 };
  render.setAnimationLoop(agora => {
    if (!ativo || document.hidden) return;
    const dt = Math.min(0.1, Math.max(0, agora - anterior) / 1000);
    anterior = agora;
    antes.x = jogo.x;
    antes.z = jogo.z;
    const puzzlesAntes = jogo.puzzlesOgum, desbloqueiosAntes = jogo.desbloqueios.length;
    const miniChefeAntes = jogo.miniChefeOgumDerrotado;
    const checkpointAntes = jogo.checkpointOgum;
    const vida = jogo.vida, poderes = jogo.poderes.length, conexoes = jogo.conexoes.length;
    if (atualizarJogo(jogo, direcao(), consumirAcao(), dt) === 'forja') {
      gravar();
      ativo = false;
      document.querySelector('#nivel-espada').textContent = jogo.poderes.includes('corte')
        ? 'Espada de Ogum · Nível ' + jogo.nivelEspada
        : 'Pegue a espada de Ogum no centro da praça.';
      painelForja.showModal();
      return;
    }
    const transicao = regiaoEm(antes) !== regiaoEm(jogo);
    const passo = transicao ? 0 : distancia(antes, jogo);
    if (transicao || puzzlesAntes !== jogo.puzzlesOgum || desbloqueiosAntes !== jogo.desbloqueios.length
        || miniChefeAntes !== jogo.miniChefeOgumDerrotado
        || checkpointAntes !== jogo.checkpointOgum || vida !== jogo.vida || poderes !== jogo.poderes.length || conexoes !== jogo.conexoes.length
        || (andava && !passo) || (passo && agora > proximoSave)) {
      gravar();
      proximoSave = agora + 1000;
    }
    andava = passo > 0;
    atualizarInterface(jogo);
    desenhar(agora / 1000, jogo.marcha.distancia, dt);
  });
}

iniciar().catch(erro => {
  console.error(erro);
  document.querySelector('#intro').hidden = true;
  aviso.textContent = 'Falha ao abrir a cena. Confira o suporte a WebGL 2 e recarregue a página.';
});
