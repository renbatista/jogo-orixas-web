import { HDRLoader } from './vendor/HDRLoader.js';
import { EquirectangularReflectionMapping } from 'three';

const base = 'https://dl.polyhaven.org/file/ph-assets';
const canais = [
  { chave: 'map', arquivo: 'diff', sufixo: '', catalogo: 'Diffuse' },
  { chave: 'normalMap', arquivo: 'nor_gl', sufixo: '-n', catalogo: 'nor_gl' },
  { chave: 'roughnessMap', arquivo: 'rough', sufixo: '-r', catalogo: 'Rough' },
];

async function urlsRemotas(nome) {
  // O catálogo inclui variações dos nomes de arquivo entre materiais.
  const dados = await fetch('https://api.polyhaven.com/files/' + nome, {
    signal: AbortSignal.timeout(10000),
  }).then(r => r.ok ? r.json() : null).catch(() => null);
  return canais.map(({ catalogo, arquivo }) => {
    const opcoes = dados?.[catalogo]?.['1k'];
    return opcoes?.jpg?.url ?? opcoes?.png?.url ??
      `${base}/Textures/jpg/1k/${nome}/${nome}_${arquivo}_1k.jpg`;
  });
}

export async function carregarPolyHaven(mapa) {
  const resposta = await fetch('./assets/hdri/ambiente.json');
  if (!resposta.ok) throw new Error('Falha ao ler o manifesto de materiais');
  const { texturas, hdri, local } = await resposta.json();
  const urlHDR = local ? './assets/hdri/' + hdri : base + '/HDRIs/hdr/1k/' + hdri;
  const conjuntos = Object.entries(texturas).map(async ([chave, nome]) => {
    const urls = local
      ? canais.map(c => './assets/texturas/' + nome + c.sufixo + '.webp')
      : await urlsRemotas(nome);
    const imagens = await Promise.all(canais.map(async ({ chave: canal }, i) => [
      canal, await mapa(urls[i], canal === 'map', chave === 'casca'),
    ]));
    return [chave, Object.fromEntries(imagens)];
  });
  const [ambiente, mapas] = await Promise.all([
    new HDRLoader().loadAsync(urlHDR),
    Promise.all(conjuntos),
  ]);
  ambiente.mapping = EquirectangularReflectionMapping;
  return { ambiente, mapas: Object.fromEntries(mapas) };
}
