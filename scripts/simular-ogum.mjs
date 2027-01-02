// node scripts/simular-ogum.mjs [checkout]. Mede o combate, sem editar o estado após o início.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const raiz = process.argv[2] ? pathToFileURL(resolve(process.argv[2]) + '/') : new URL('../', import.meta.url);
const carregar = nome => import(new URL('js/' + nome + '.js', raiz));
const [{ atualizarJogo, iniciarJornada }, { distancia }, { mover }, { alvoNaArena, objetivoFerreiro, protegido, travasArena, golpes }, { criarInimigo }] =
  await Promise.all(['jornada', 'mapa', 'movimento', 'ferreiro', 'inimigos'].map(carregar));

const dt = 1/60, parado = { x:0, z:0 }, norte = { x:0, z:-1 };
const direcoes = Array.from({length:16}, (_, i) => ({ x:Math.sin(i*Math.PI/8), z:Math.cos(i*Math.PI/8) }));
direcoes.push(parado);
const rumo = (a, b) => ({ x:b.x-a.x, z:b.z-a.z });
const mag = v => Math.hypot(v.x, v.z);
const faltariaAtravessar = (j, alvo) => distancia(j,alvo)>3.2 && protegido(j,alvo);


function escapar(j, marcas, alvo, vivos, horizonte = 0.58) {
  let melhor = -Infinity, escolha = parado;
  for (const dir of direcoes) {
    const p = mover(j, dir, horizonte, j.poderes);
    const margem = Math.min(...marcas.map(m => {
      if (j.ferreiro && protegido(m,p)) return 0.8;
      return distancia(m,p)-m.raio;
    }));
    const proximidade = Math.min(3,...vivos.map(e=>distancia(p,e)));
    const nota = Math.min(0.8,margem)*5 + proximidade*0.45 - distancia(p,alvo)*0.24;
    if (nota > melhor) {
      melhor = nota;
      escolha = dir;
    }
  }
  return escolha;
}

function simular(ensaio, atento, amostra = 0) {
  const { x, z, chefe, alvoUnico, perfil, concluiu } = ensaio;
  const j = iniciarJornada({ x:x+amostra*0.11, z, vida:100, poderes:['corte'],
    conexoes:[], miniChefeOgumDerrotado:!!chefe, desbloqueios:[] });
  if (alvoUnico) {
    j.inimigos = [criarInimigo(alvoUnico,x,z-2.8,alvoUnico,'roca',perfil)];
  }
  const fases = {};
  const danoPorOnda = {};
  let dano=0, erros=0, primeiroCorte, ultimoCorte, ataqueAnterior, avisoFerreiro=0;
  let avisoSolo, fugaSolo;
  const preparosVistos = new Map();
  for (let i=0; i<60*330; i++) {
    const e = j.ferreiro;
    const vivos = j.inimigos.filter(a => a.vida>0 && !a.emPausa && a!==e && (!chefe || a.area==="arena"))
      .sort((a,b) => distancia(j,a)-distancia(j,b));
    const alvo = chefe && e ?
      (vivos.find(a => distancia(j,a)<7 && !protegido(j,a)) ?? objetivoFerreiro(j)[0]) :
      (vivos[0] ?? (chefe ? {x:80,z:-426} : {x:87,z:-57}));
    const fole = travasArena.includes(alvo);
    let pos = alvo;
    if (fole && faltariaAtravessar(j,alvo)) pos = alvoNaArena(j,{ x:alvo.x,z:alvo.z+3 });
    else if (e && !fole) pos = alvoNaArena(j,alvo);
    const faltando = distancia(j,alvo);
    let dir = rumo(j,pos), acao = false;
    const marcas = [];
    let trancarGolpe = false;

    for (const a of vivos) {
      if (!a.preparo) {
        preparosVistos.delete(a.id);
        continue;
      }
      if (!preparosVistos.has(a.id)) preparosVistos.set(a.id, i);
      if ((a.parametros.firme || e) && distancia(j,a)<a.parametros.alcance+1.1) {
        marcas.push({ x:a.x, z:a.z, raio:a.parametros.alcance+0.25, desde:preparosVistos.get(a.id) });
      }
    }
    if (e?.preparo || e?.onda) {
      const a = e.ataque;
      const raio = a.tipo === 'martelo' ? golpes.onda.raio+0.48 : a.raio+0.38;
      if (ataqueAnterior !== a) {
        ataqueAnterior = a;
        avisoFerreiro = i;
      }
      marcas.push({ x:a.x, z:a.z, raio, desde:avisoFerreiro });
    } else if (e?.repetir) {
      trancarGolpe = true;
    }

    const desviar = atento && marcas.length;
    if (desviar) {
      const solo = !e && vivos.length===1;
      if (solo && avisoSolo !== marcas[0].desde) {
        avisoSolo = marcas[0].desde;
        fugaSolo = escapar(j,marcas,alvo,vivos,1.12);
      }
      dir = marcas.some(m=>i-m.desde >= 12+amostra*3 && distancia(j,m)<m.raio && (!e || !protegido(m,j)))
        ? (solo ? fugaSolo : escapar(j,marcas,alvo,vivos)) : parado;
    } else {
      const podeMirar = !e || fole || !protegido(j,alvo);
      // Com o golpe firme disponível, provoca o preparo antes de iniciar o combo.
      const provocar = atento && !e && !alvoUnico && alvo.parametros?.firme && !j.ato &&
        alvo.espera < 0.9 && alvo.vida > 24 && faltando <= alvo.parametros.alcance+1;
      const apontou = !fole || dir.x*j.frente.x + dir.z*j.frente.z > 0.2;
      if (fole) {
        // As correntes têm colisão própria. Caminha até o alcance e corta de frente.
        acao = !j.ato && faltando<=3.15 && apontou && i%5===0;
      } else if ((!trancarGolpe || !atento) && !provocar) {
        acao = i%5===0 && podeMirar && (j.ato ? j.ato<3 && j.tempoAto>=0.16 && !j.filaCombo
          : faltando <= (ensaio.alvoUnico ? 3.25 : 3.15)) && (vivos.length || e);
      }
      if (mag(dir)>1) dir = { x:dir.x/mag(dir), z:dir.z/mag(dir) };
      if (acao || (faltando<2.65 && podeMirar && apontou && !provocar)) dir = parado;
    }

    const anterior = j.vida;
    const onda = j.arena === 'patio' ? j.ondas.patio : null;
    atualizarJogo(j, dir, Boolean(acao), dt);
    if (j.vida < anterior) {
      dano += anterior-j.vida;
      erros++;
      if (onda) danoPorOnda[onda] = (danoPorOnda[onda] ?? 0) + anterior-j.vida;
    }
    for (const ev of j.eventos) {
      if (ev.tipo!=='acerto') continue;
      primeiroCorte ??= i*dt;
      ultimoCorte = i*dt;
    }
    j.eventos.length = 0;
    if (e) {
      fases[e.fase] ??= 0;
      fases[e.fase] += dt;
    }
    if ((concluiu?.(j) ?? !j.inimigos.some(a=>a.vida)) || j.retorno) {
      return { s: +(i*dt).toFixed(2), dano, erros, venceu: !j.retorno,
        doPrimeiroAoUltimoCorte: +(ultimoCorte-primeiroCorte).toFixed(2),
        fases: Object.values(fases).map(t=>+t.toFixed(1)), danoPorOnda };
    }
  }
  return { s:330, dano, erros, venceu:false, timeout:true, x:j.x,z:j.z,vida:j.vida,
    inimigos:j.inimigos.filter(e=>e.vida).map(e=>[e.tipo,e.vida,e.fase,e.foles,e.x,e.z]),
    fases:Object.values(fases).map(t=>Math.round(t)) };
}

const ensaios = [
  ['Trilhos 1', { x:80,z:-32,concluiu:j=>j.inimigos[0]?.vida===0 }],
  ['Trilhos 2', { x:81,z:-50,concluiu:j=>j.inimigos[1]?.vida===0 }],
  ['Pátio (3 ondas)', { x:76,z:-166.5,concluiu:j=>j.ondas.patio===3 && !j.arena }],
  ['Ramal', { x:84,z:-314.5,concluiu:j=>j.miniChefeOgumDerrotado }],
  ['Estrada alta', { x:73,z:-364 }],
  ['Ferreiro', { x:80,z:-416,chefe:true,concluiu:j=>j.conexoes.includes('ogum') }],
];
for (const [nome, ensaio] of ensaios) {
  console.log(nome);
  for (const atento of [false,true]) console.log(atento ? 'esquiva' : 'só ataque',
    JSON.stringify([0,1,2].map(n=>simular(ensaio,atento,n))));
}
for (const alvoUnico of ['menor','automato','maior']) {
  console.log(alvoUnico, JSON.stringify(simular({ x:76,z:-101,alvoUnico },false)));
}
console.log('sentinela', JSON.stringify(simular({ x:76,z:-101,alvoUnico:'menor',perfil:'sentinela' },false)));
