// O billboard continua voltado à câmera. Para o teste Z, projetamos cada vértice
// ao longo do raio de visão até o plano vertical que passa pelos pés do ator.
// Só Z muda para preservar o tamanho, a interpolação dos UVs e o pixel art.
export function ancorarNosPes(material) {
  material.depthTest = true;
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', `
      float inclinacao = viewMatrix[1].z / viewMatrix[1].y;
      float basePe = mvPosition.z - inclinacao * (mvPosition.y - rotatedPosition.y);
      gl_Position = projectionMatrix * mvPosition;
      gl_Position.z -= projectionMatrix[3].z * inclinacao * rotatedPosition.y / basePe;
    `);
  };
}

// Recorte local em vez de mudar a opacidade do lote instanciado inteiro.
// A mesma trama de tela em todas as camadas evita acumular dezenas de folhas
// e não muda de um quadro para o seguinte. As bordas esmaecem com a travessia.
export function suavizarOclusao(material, pe) {
  material.depthWrite = true;
  material.onBeforeCompile = shader => {
    shader.uniforms.peDoJogador = pe;
    shader.vertexShader = 'varying vec3 pontoVista;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\npontoVista = mvPosition.xyz;');
    shader.fragmentShader = 'uniform vec3 peDoJogador;\nvarying vec3 pontoVista;\n' +
      shader.fragmentShader.replace('#include <alphatest_fragment>', `
        #include <alphatest_fragment>
        vec3 pe = (viewMatrix * vec4(peDoJogador, 1.0)).xyz;
        vec3 delta = pontoVista - pe;
        float altura = dot(delta,viewMatrix[1].xyz);
        float frente = delta.z - viewMatrix[1].z * altura;
        if (frente > 0.0 && altura > 0.45) {
          vec2 pos = pontoVista.xy * (pe.z / pontoVista.z) - pe.xy;
          pos.y -= clamp(pos.y,0.35,2.3);
          float abrir = (1.0 - smoothstep(0.62,1.65,length(pos)))
                       * smoothstep(0.0,0.65,frente) * smoothstep(0.45,1.45,altura);
          float trama = fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(0.06711,0.005837))));
          if (trama < 0.76 * abrir) discard;
        }
      `);
  };
}
