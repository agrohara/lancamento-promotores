// Premiação 2027 dos consultores: metas por trimestre, números realizados e simulação do prêmio.
// Roteado por api/agenda.js?recurso=premiacao (sem função nova: limite de 12 do Vercel).
//
//  GET  ?recurso=premiacao&acao=meu[&consultor=NOME][&ano=2027]   consultor: os dele | gestor: &consultor=NOME
//  GET  ?recurso=premiacao&acao=equipe[&ano=2027]                 gestor: resumo de todos
//  POST ?recurso=premiacao&acao=lancar {consultor, ano, trimestre, indicador, valor}   gestor
//        indicador: prime | cesta (valor = R$ realizado) | qualitativo (valor = % de atingimento)
//
// Território: automático (faturamento dos vendedores vinculados no Portal, mesma base do portal_vet).
// Prime, Cesta e Qualitativo: lançados pelo gestor na tabela premiacao_lancamentos (sql_premiacao.sql).
// Metas: planilha "Projeção de Vendas 2027" (+13% sobre 2026; Prime = 30% da carteira; Cesta do ciclo Misto).
const { chamarPortal } = require("./portal_vet");

const LIBERADA = false; // true libera a premiação aos consultores; false = só gestor
const BASE_TRIMESTRE = 4500; // R$ por consultor por trimestre (100% de atingimento em tudo)
const INDICADORES = [
  { id: "territorio", nome: "Venda do território", peso: 0.4, auto: true },
  { id: "prime", nome: "Venda nos clientes Prime", peso: 0.3, auto: false },
  { id: "cesta", nome: "Cesta de produtos", peso: 0.2, auto: false },
  { id: "qualitativo", nome: "Critério qualitativo", peso: 0.1, auto: false }
];

const DADOS = {"JOAO TALES":{"nome":"João Tales Lara dos Santos","vendedor":"Altair","prime":[301881.87,419698.61,461492.23,218368.54],"primeReal2026":[890507,1238049,1361334,644155],"territorio":[1929915.7,1497753.98,1613954.14,1654575.38],"cesta":[{"produto":"EXZOLT 5% POUR-ON 1X1L 150","tri":[1,4],"un":28.1,"brl":85031.37},{"produto":"EXZOLT 5% POUR-ON 1X250ML 150","tri":[1,4],"un":5.4,"brl":4223.94},{"produto":"Mastijet Forte 8x20inj 150","tri":[1],"un":28.5,"brl":12804.71},{"produto":"MASTIJET VACA SECA  (Múltiplo de 20)","tri":[1],"un":45.4,"brl":14310.55},{"produto":"MASTI-SEAL 4G  (Múltiplo de 100)","tri":[1],"un":67.8,"brl":660.37},{"produto":"PANACOXX SUSPENSÃO -  1L","tri":[2],"un":3.4,"brl":4237.5},{"produto":"PANACOXX SUSPENSÃO -  250ML","tri":[2],"un":3.1,"brl":1046.15},{"produto":"PANACUR SUSPENSÃO 10% 1L","tri":[3],"un":21.0,"brl":5700.96},{"produto":"RESFLOR GOLD 1X100 ML","tri":[2],"un":3.4,"brl":854.28},{"produto":"Solution 3,5% - 500 ml","tri":[1],"un":34.9,"brl":9936.77},{"produto":"SOLUTION 3,5% 1000 ML","tri":[1],"un":3.4,"brl":1650.59},{"produto":"TICK GARD POUR ON 1L","tri":[1,4],"un":13.9,"brl":3394.41},{"produto":"TICK GARD POUR ON 5L (S/APLICADOR)","tri":[1,4],"un":14.2,"brl":15638.07},{"produto":"ZUPREVO 50 ML","tri":[3],"un":4.4,"brl":2732.34}],"cestaMeta":[93506.88,6137.93,8433.3,54143.9]},"GABRIEL":{"nome":"Gabriel Hossadczuk","vendedor":"Claudio","prime":[289560.24,498843.58,340490.24,156666.14],"primeReal2026":[854160,1471515,1004396,462142],"territorio":[3910917.57,3997812.31,3764823.26,2234410.02],"cesta":[{"produto":"EXZOLT 5% POUR-ON 1X1L 150","tri":[1,4],"un":3.4,"brl":9597.09},{"produto":"Mastijet Forte 8x20inj 150","tri":[1],"un":23.4,"brl":10507.3},{"produto":"MASTIJET VACA SECA  (Múltiplo de 20)","tri":[1],"un":22.0,"brl":6936.28},{"produto":"PANACOXX SUSPENSÃO -  1L","tri":[2],"un":6.1,"brl":7594.96},{"produto":"PANACOXX SUSPENSÃO -  250ML","tri":[2],"un":1.0,"brl":338.66},{"produto":"Solution 3,5% - 500 ml","tri":[1],"un":6.8,"brl":1835.01},{"produto":"TICK GARD POUR ON 1L","tri":[1,4],"un":2.0,"brl":467.48},{"produto":"TICK GARD POUR ON 5L (S/APLICADOR)","tri":[1,4],"un":4.1,"brl":4129.02}],"cestaMeta":[26375.39,7933.62,0,7096.8]},"GUSTAVO":{"nome":"Gustavo Mulineth","vendedor":"Claudio","prime":[366315.94,252103.11,326679.04,258216.98],"primeReal2026":[1080578,743667,963655,761702],"territorio":[3910917.57,3997812.31,3764823.26,2234410.02],"cesta":[{"produto":"EXZOLT 5% POUR-ON 1X1L 150","tri":[1,4],"un":0.7,"brl":1979.76},{"produto":"EXZOLT 5% POUR-ON 1X250ML 150","tri":[1,4],"un":0.3,"brl":270.52},{"produto":"Mastijet Forte 8x20inj 150","tri":[1],"un":61.0,"brl":27410.18},{"produto":"MASTIJET VACA SECA  (Múltiplo de 20)","tri":[1],"un":86.8,"brl":27317.98},{"produto":"MASTI-SEAL 4G  (Múltiplo de 100)","tri":[1],"un":1661.1,"brl":16179.11},{"produto":"PANACOXX SUSPENSÃO -  250ML","tri":[2],"un":1.7,"brl":573.93},{"produto":"PANACUR SUSPENSÃO 10% 1L","tri":[3],"un":30.5,"brl":8198.04},{"produto":"RESFLOR GOLD 1X100 ML","tri":[2],"un":2.4,"brl":623.08},{"produto":"Solution 3,5% - 500 ml","tri":[1],"un":2.7,"brl":733.93},{"produto":"SOLUTION 3,5% 1000 ML","tri":[1],"un":1.4,"brl":660.37},{"produto":"TICK GARD POUR ON 1L","tri":[1,4],"un":6.8,"brl":1558.38},{"produto":"TICK GARD POUR ON 5L (S/APLICADOR)","tri":[1,4],"un":22.0,"brl":24145.27},{"produto":"ZUPREVO 50 ML","tri":[3],"un":1.4,"brl":840.72}],"cestaMeta":[86278.53,1197.01,9038.76,13976.97]},"GABRIEL S":{"nome":"Gabriel Schonhalz","vendedor":"Leandro","prime":[341675.39,233774.06,342052.02,175112.82],"primeReal2026":[1007892,689599,1009003,516557],"territorio":[1402341.3,1213071.95,1517353.83,1061552.51],"cesta":[{"produto":"EXZOLT 5% POUR-ON 1X1L 150","tri":[1,4],"un":4.1,"brl":11302.26},{"produto":"EXZOLT 5% POUR-ON 1X250ML 150","tri":[1,4],"un":0.7,"brl":528.16},{"produto":"Mastijet Forte 8x20inj 150","tri":[1],"un":83.1,"brl":37308.31},{"produto":"MASTIJET VACA SECA  (Múltiplo de 20)","tri":[1],"un":100.0,"brl":31480.9},{"produto":"MASTI-SEAL 4G  (Múltiplo de 100)","tri":[1],"un":644.1,"brl":6273.53},{"produto":"PANACOXX SUSPENSÃO -  1L","tri":[2],"un":0.3,"brl":423.75},{"produto":"PANACOXX SUSPENSÃO -  250ML","tri":[2],"un":1.0,"brl":338.66},{"produto":"PANACUR SUSPENSÃO 10% 1L","tri":[3],"un":13.6,"brl":3727.64},{"produto":"Solution 3,5% - 500 ml","tri":[1],"un":21.7,"brl":5945.38},{"produto":"SOLUTION 3,5% 1000 ML","tri":[1],"un":5.1,"brl":2476.06},{"produto":"TICK GARD POUR ON 1L","tri":[1,4],"un":50.2,"brl":11531.42},{"produto":"TICK GARD POUR ON 5L (S/APLICADOR)","tri":[1,4],"un":4.4,"brl":4513.78}],"cestaMeta":[97421.99,762.41,3727.64,13937.81]},"AROLDO":{"nome":"Aroldo Munhoz Santili","vendedor":"Francisco","prime":[276570.1,244359.34,232249.24,181058.2],"primeReal2026":[815841,720824,685101,534095],"territorio":[1432966.56,1406324.55,1246764.03,997802.43],"cesta":[{"produto":"EXZOLT 5% POUR-ON 1X1L 150","tri":[1,4],"un":48.8,"brl":146925.99},{"produto":"EXZOLT 5% POUR-ON 1X250ML 150","tri":[1,4],"un":3.4,"brl":2692.68},{"produto":"Mastijet Forte 8x20inj 150","tri":[1],"un":7.5,"brl":3350.0},{"produto":"MASTIJET VACA SECA  (Múltiplo de 20)","tri":[1],"un":2.4,"brl":750.55},{"produto":"PANACOXX SUSPENSÃO -  1L","tri":[2],"un":1.0,"brl":1271.25},{"produto":"PANACUR SUSPENSÃO 10% 1L","tri":[3],"un":2.7,"brl":669.86},{"produto":"Solution 3,5% - 500 ml","tri":[1],"un":11.9,"brl":3333.05},{"produto":"SOLUTION 3,5% 1000 ML","tri":[1],"un":28.8,"brl":14029.85},{"produto":"ZUPREVO 50 ML","tri":[3],"un":1.0,"brl":622.06}],"cestaMeta":[96272.79,1271.25,1291.92,74809.33]},"LUCAS":{"nome":"Lucas Drummond Reis","vendedor":"Eloy","prime":[156410.87,158116.04,263314.86,162492.87],"primeReal2026":[461389,466419,776740,479330],"territorio":[1126041.61,1191255.04,1595946.46,857343.43],"cesta":[{"produto":"EXZOLT 5% POUR-ON 1X1L 150","tri":[1,4],"un":2.0,"brl":5288.4},{"produto":"Mastijet Forte 8x20inj 150","tri":[1],"un":8.1,"brl":3591.03},{"produto":"MASTIJET VACA SECA  (Múltiplo de 20)","tri":[1],"un":6.1,"brl":1881.11},{"produto":"MASTI-SEAL 4G  (Múltiplo de 100)","tri":[1],"un":67.8,"brl":646.81},{"produto":"PANACOXX SUSPENSÃO -  1L","tri":[2],"un":5.8,"brl":6990.18},{"produto":"PANACOXX SUSPENSÃO -  250ML","tri":[2],"un":0.7,"brl":226.45},{"produto":"PANACUR SUSPENSÃO 10% 1L","tri":[3],"un":2.0,"brl":502.4},{"produto":"RESFLOR GOLD 1X100 ML","tri":[2],"un":2.7,"brl":697.66},{"produto":"Solution 3,5% - 500 ml","tri":[1],"un":61.0,"brl":17332.73},{"produto":"SOLUTION 3,5% 1000 ML","tri":[1],"un":16.9,"brl":8252.95},{"produto":"TICK GARD POUR ON 1L","tri":[1,4],"un":8.1,"brl":2031.29},{"produto":"TICK GARD POUR ON 5L (S/APLICADOR)","tri":[1,4],"un":3.4,"brl":3953.42}],"cestaMeta":[37341.18,7914.29,502.4,5636.56]},"PEDRO":{"nome":"Pedro Henrique Nunes da Silva","vendedor":"Dall'Alba","prime":[277152.5,309117.83,199039.44,214591.07],"primeReal2026":[817559,911852,587137,633012],"territorio":[2766845.68,2474467.22,2477428.95,1844428.94],"cesta":[{"produto":"EXZOLT 5% POUR-ON 1X1L 150","tri":[1,4],"un":6.8,"brl":18598.9},{"produto":"Mastijet Forte 8x20inj 150","tri":[1],"un":12.9,"brl":5786.73},{"produto":"MASTIJET VACA SECA  (Múltiplo de 20)","tri":[1],"un":19.7,"brl":6189.46},{"produto":"MASTI-SEAL 4G  (Múltiplo de 100)","tri":[1],"un":135.6,"brl":1331.59},{"produto":"PANACOXX SUSPENSÃO -  1L","tri":[2],"un":1.7,"brl":2118.75},{"produto":"PANACOXX SUSPENSÃO -  250ML","tri":[2],"un":2.4,"brl":795.29},{"produto":"PANACUR SUSPENSÃO 10% 1L","tri":[3],"un":10.2,"brl":2511.99},{"produto":"RESFLOR GOLD 1X100 ML","tri":[2],"un":3.4,"brl":877.33},{"produto":"Solution 3,5% - 500 ml","tri":[1],"un":1.4,"brl":367.14},{"produto":"SOLUTION 3,5% 1000 ML","tri":[1],"un":9.5,"brl":4621.59},{"produto":"TICK GARD POUR ON 1L","tri":[1,4],"un":74.6,"brl":17420.53},{"produto":"TICK GARD POUR ON 5L (S/APLICADOR)","tri":[1,4],"un":3.4,"brl":4034.1}],"cestaMeta":[38323.28,3791.37,2511.99,20026.76]},"KAUANA":{"nome":"Kauana Caroline Garcia Molinari","vendedor":"Dall'Alba","prime":[98850.37,76270.25,114650.82,42071.93],"primeReal2026":[291594,224986,338203,124106],"territorio":[2766845.68,2474467.22,2477428.95,1844428.94],"cesta":[{"produto":"EXZOLT 5% POUR-ON 1X1L 150","tri":[1,4],"un":2.0,"brl":5593.5},{"produto":"Mastijet Forte 8x20inj 150","tri":[1],"un":3.7,"brl":1675.0},{"produto":"MASTIJET VACA SECA  (Múltiplo de 20)","tri":[1],"un":16.9,"brl":5335.86},{"produto":"MASTI-SEAL 4G  (Múltiplo de 100)","tri":[1],"un":271.2,"brl":2607.93},{"produto":"PANACOXX SUSPENSÃO -  250ML","tri":[2],"un":2.0,"brl":693.59},{"produto":"PANACUR SUSPENSÃO 10% 1L","tri":[3],"un":3.4,"brl":838.69},{"produto":"Solution 3,5% - 500 ml","tri":[1],"un":3.4,"brl":917.67},{"produto":"SOLUTION 3,5% 1000 ML","tri":[1],"un":23.7,"brl":11389.04},{"produto":"TICK GARD POUR ON 1L","tri":[1,4],"un":11.5,"brl":2985.91},{"produto":"TICK GARD POUR ON 5L (S/APLICADOR)","tri":[1,4],"un":1.4,"brl":1396.68}],"cestaMeta":[26913.55,693.59,838.69,4988.05]},"MARIANA":{"nome":"Mariana dos Santos Favaro","vendedor":"Jair","prime":[156151.2,139397.48,115475.6,92108.33],"primeReal2026":[460623,411202,340636,271706],"territorio":[1407774.34,1386477.23,1284834.86,966030.22],"cesta":[{"produto":"EXZOLT 5% POUR-ON 1X1L 150","tri":[1,4],"un":49.5,"brl":147437.88},{"produto":"EXZOLT 5% POUR-ON 1X250ML 150","tri":[1,4],"un":1.7,"brl":1339.73},{"produto":"Mastijet Forte 8x20inj 150","tri":[1],"un":7.5,"brl":3363.56},{"produto":"MASTIJET VACA SECA  (Múltiplo de 20)","tri":[1],"un":19.3,"brl":6086.41},{"produto":"MASTI-SEAL 4G  (Múltiplo de 100)","tri":[1],"un":101.7,"brl":1021.07},{"produto":"PANACOXX SUSPENSÃO -  250ML","tri":[2],"un":2.4,"brl":790.21},{"produto":"PANACUR SUSPENSÃO 10% 1L","tri":[3],"un":3.4,"brl":875.3},{"produto":"TICK GARD POUR ON 1L","tri":[1,4],"un":2.7,"brl":672.58}],"cestaMeta":[85196.14,790.21,875.3,74725.1]}};

// Faixas do regulamento: <90% = 0; 90% = 50% e +5 pontos por ponto de atingimento até 100%;
// acima de 100%, +2 pontos por ponto até 150% (200%, que é o teto). Fração vale a faixa inteira de baixo.
function multiplicador(pct) {
  const p = Math.floor((Number(pct) || 0) + 1e-9);
  if (p < 90) return 0;
  if (p < 100) return (50 + (p - 90) * 5) / 100;
  return Math.min(200, 100 + (p - 100) * 2) / 100;
}

const CACHE = new Map();
const CACHE_MS = 5 * 60 * 1000;

function hojeBR() { return new Date(Date.now() - 3 * 3600 * 1000).toISOString().slice(0, 10); }
function limitesTri(ano, t) {
  const m0 = (t - 1) * 3 + 1;
  const ini = `${ano}-${String(m0).padStart(2, "0")}-01`;
  const ult = new Date(Date.UTC(ano, m0 + 2, 0)).getUTCDate();
  const fim = `${ano}-${String(m0 + 2).padStart(2, "0")}-${String(ult).padStart(2, "0")}`;
  return { ini, fim };
}
function chaveConsultor(nome) { return String(nome || "").trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }

async function faturamentoTerritorio(cods, ano, t, hoje) {
  const { ini, fim } = limitesTri(ano, t);
  if (hoje < ini || !cods.length) return 0;
  const ref = hoje < fim ? hoje : fim;
  const k = ref + "|" + ini + "|" + cods.join(",");
  const c = CACHE.get(k);
  if (c && Date.now() - c.t < CACHE_MS) return c.v;
  const d = await chamarPortal(`/integracao/vet/vendedores?cod_reps=${cods.join(",")}&ref=${ref}&ini=${ini}`);
  const v = (d.vendedores || []).reduce((s, x) => s + (Number(x.faturamento_mes) || 0), 0);
  CACHE.set(k, { t: Date.now(), v });
  return v;
}

// Junta metas, realizados e regras (incluindo o acumulado do semestre) e calcula o prêmio estimado.
function calcular(dados, realizados, ano, hoje) {
  const status = t => { const { ini, fim } = limitesTri(ano, t); return hoje < ini ? "futuro" : (hoje > fim ? "fechado" : "andamento"); };
  const inds = INDICADORES.map(ind => {
    const base = BASE_TRIMESTRE * ind.peso;
    const tri = [1, 2, 3, 4].map(t => {
      const meta = ind.id === "qualitativo" ? 100 : (ind.id === "territorio" ? dados.territorio[t - 1] : (ind.id === "prime" ? dados.prime[t - 1] : dados.cestaMeta[t - 1]));
      const real = realizados[ind.id][t - 1];
      const st = status(t);
      const pct = real == null || !meta ? null : (ind.id === "qualitativo" ? real : real / meta * 100);
      const mult = pct == null ? 0 : multiplicador(pct);
      return { t, status: st, meta, real, pct, mult, premio: pct == null ? 0 : base * mult, lancado: real != null };
    });
    const sem = [0, 1].map(s => {
      const a = tri[s * 2], b = tri[s * 2 + 1];
      const meta = a.meta + b.meta;
      const real = (a.real || 0) + (b.real || 0);
      const lanc = a.lancado || b.lancado;
      const pct = !lanc ? null : (ind.id === "qualitativo" ? ((a.real == null ? 0 : a.real) + (b.real == null ? 0 : b.real)) / (a.lancado && b.lancado ? 2 : 1) : (meta ? real / meta * 100 : 0));
      const mult = pct == null ? 0 : multiplicador(pct);
      const separado = a.premio + b.premio;
      const acumulado = pct == null ? 0 : base * 2 * mult;
      return { s: s + 1, meta, real: lanc ? real : null, pct, mult, premioSeparado: separado, premioAcumulado: acumulado, premio: Math.max(separado, acumulado), recuperou: acumulado > separado };
    });
    return { id: ind.id, nome: ind.nome, peso: ind.peso, auto: ind.auto, valorBase: base, tri, sem };
  });
  const trimestres = [1, 2, 3, 4].map(t => {
    const segundo = t % 2 === 0, s = Math.floor((t - 1) / 2);
    let estimado = 0;
    const por = inds.map(i => {
      const q = i.tri[t - 1].premio;
      const v = segundo ? Math.max(i.sem[s].premio - i.tri[t - 2].premio, i.tri[t - 1].premio) : q;
      estimado += v;
      return { id: i.id, valor: v };
    });
    return { t, status: status(t), estimado, por, teto: BASE_TRIMESTRE * 2, base: BASE_TRIMESTRE };
  });
  const total = trimestres.reduce((s, x) => s + x.estimado, 0);
  return { indicadores: inds, trimestres, total };
}

async function montar(consultor, ano, supabase) {
  const chave = chaveConsultor(consultor);
  const dados = DADOS[chave];
  if (!dados) { const e = new Error("Sem metas de premiação cadastradas para " + consultor + "."); e.status = 404; throw e; }
  const hoje = hojeBR();
  const realizados = { territorio: [null, null, null, null], prime: [null, null, null, null], cesta: [null, null, null, null], qualitativo: [null, null, null, null] };
  let aviso = "";
  const vin = await supabase.from("vinculo_consultor_codrep").select("cod_rep").eq("consultor", consultor);
  const cods = [...new Set((vin.data || []).map(x => Number(x.cod_rep)))].sort((a, b) => a - b);
  if (!cods.length) aviso = "Seus vendedores ainda não foram vinculados: o número do território aparece quando o gestor fizer o vínculo.";
  else {
    try {
      for (let t = 1; t <= 4; t++) {
        const { ini } = limitesTri(ano, t);
        if (hoje >= ini) realizados.territorio[t - 1] = await faturamentoTerritorio(cods, ano, t, hoje);
      }
    } catch (e) { aviso = "Não consegui buscar as vendas no Portal agora (" + e.message + ")."; }
  }
  const l = await supabase.from("premiacao_lancamentos").select("trimestre, indicador, valor, obs, atualizado_em").eq("consultor", consultor).eq("ano", ano);
  if (l.error) aviso = (aviso ? aviso + " " : "") + "Tabela premiacao_lancamentos não encontrada: rode o sql_premiacao.sql no Supabase.";
  const obs = {};
  for (const x of (l.data || [])) if (realizados[x.indicador]) { realizados[x.indicador][x.trimestre - 1] = Number(x.valor); obs[x.indicador + x.trimestre] = x.obs || ""; }
  const calc = calcular(dados, realizados, ano, hoje);
  // Produtos da cesta por trimestre (o que vender para pontuar)
  const cesta = [1, 2, 3, 4].map(t => dados.cesta.filter(p => p.tri.includes(t)).map(p => ({ produto: p.produto, un: p.un, brl: p.brl / p.tri.length, tris: p.tri })));
  return { consultor, nome: dados.nome, vendedor: dados.vendedor, ano, hoje, base: BASE_TRIMESTRE, vinculado: cods.length > 0, aviso, cesta, obs, ...calc };
}

async function tratarPremiacao(req, res, { usuario, ehGestor, supabase }) {
  const q = req.query || {};
  const acao = String(q.acao || "meu");
  const ano = Number(q.ano) || 2027;
  try {
    if (!ehGestor && !LIBERADA) { res.status(403).json({ erro: "Premiação ainda não liberada." }); return; }
    if (acao === "meu") {
      if (req.method !== "GET") { res.status(405).json({ erro: "Use GET." }); return; }
      const consultor = ehGestor ? String(q.consultor || "").trim() : usuario.nome;
      if (!consultor) { res.status(400).json({ erro: "Informe o consultor." }); return; }
      res.status(200).json(await montar(consultor, ano, supabase));
      return;
    }
    if (acao === "equipe") {
      if (!ehGestor) { res.status(403).json({ erro: "Só Gerente/Desenvolvedor." }); return; }
      const u = await supabase.from("usuarios").select("nome, cargo");
      const nomes = (u.data || []).map(x => x.nome).filter(n => DADOS[chaveConsultor(n)]);
      const lista = [];
      for (const n of nomes) {
        try {
          const m = await montar(n, ano, supabase);
          lista.push({ consultor: n, nome: m.nome, vendedor: m.vendedor, total: m.total, trimestres: m.trimestres.map(x => ({ t: x.t, status: x.status, estimado: x.estimado })), indicadores: m.indicadores.map(i => ({ id: i.id, tri: i.tri.map(x => ({ pct: x.pct, status: x.status })) })) });
        } catch (e) { lista.push({ consultor: n, erro: e.message }); }
      }
      res.status(200).json({ ano, base: BASE_TRIMESTRE, consultores: lista });
      return;
    }
    if (acao === "lancar") {
      if (!ehGestor) { res.status(403).json({ erro: "Só Gerente/Desenvolvedor." }); return; }
      if (req.method !== "POST") { res.status(405).json({ erro: "Use POST." }); return; }
      const c = req.body || {};
      const consultor = String(c.consultor || "").trim();
      const t = Number(c.trimestre), ind = String(c.indicador || "");
      if (!DADOS[chaveConsultor(consultor)]) { res.status(400).json({ erro: "Consultor sem metas de premiação." }); return; }
      if (![1, 2, 3, 4].includes(t)) { res.status(400).json({ erro: "Trimestre inválido." }); return; }
      if (!["prime", "cesta", "qualitativo"].includes(ind)) { res.status(400).json({ erro: "O território é automático; lance prime, cesta ou qualitativo." }); return; }
      if (c.valor === null || c.valor === "" || c.valor === undefined) {
        const del = await supabase.from("premiacao_lancamentos").delete().eq("consultor", consultor).eq("ano", ano).eq("trimestre", t).eq("indicador", ind);
        if (del.error) throw del.error;
        res.status(200).json({ status: "ok", removido: true }); return;
      }
      const valor = Number(c.valor);
      if (!Number.isFinite(valor) || valor < 0 || valor > 1e9) { res.status(400).json({ erro: "Valor inválido." }); return; }
      const up = await supabase.from("premiacao_lancamentos").upsert({ consultor, ano, trimestre: t, indicador: ind, valor, obs: String(c.obs || "").slice(0, 300), atualizado_por: usuario.nome, atualizado_em: new Date().toISOString() }, { onConflict: "consultor,ano,trimestre,indicador" });
      if (up.error) throw up.error;
      res.status(200).json({ status: "ok" });
      return;
    }
    res.status(400).json({ erro: "Ação desconhecida." });
  } catch (err) {
    res.status(err.status || 502).json({ erro: err.message || "Falha ao montar a premiação." });
  }
}

module.exports = { tratarPremiacao, calcular, multiplicador, DADOS, INDICADORES };
