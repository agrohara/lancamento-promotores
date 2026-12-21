// Premiação 2027 dos consultores: metas por trimestre, números realizados e simulação do prêmio.
// Roteado por api/agenda.js?recurso=premiacao (sem função nova: limite de 12 do Vercel).
//
//  GET  ?recurso=premiacao&acao=meu[&consultor=NOME][&ano=2027]   consultor: os dele | gestor: &consultor=NOME
//  GET  ?recurso=premiacao&acao=equipe[&ano=2027]                 gestor: resumo de todos
//  POST ?recurso=premiacao&acao=lancar {consultor, ano, trimestre, indicador, valor}   gestor
//        indicador: somente qualitativo (valor = % de atingimento)
//
// Território: vendas dos vendedores vinculados (Portal, endpoint já existente). Prime (por revenda) e Cesta
// (por produto): contabilizados automaticamente dos pedidos que o consultor lança no app (tabela lancamentos).
// Só o Qualitativo é lançado pelo gestor (premiacao_lancamentos).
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

const DADOS = {"JOAO TALES":{"nome":"João Tales Lara dos Santos","vendedor":"Altair","prime":[301881.87,419698.61,461492.23,218368.54],"primeReal2026":[890507,1238049,1361334,644155],"territorio":[1929915.7,1497753.98,1613954.14,1654575.38],"cestaMeta":[121931.86,7384.1,10896.48,52476.86],"clientes":[{"nome":"AGROPECUARIA APOEMA","peso":0.3217,"app":"AGROPECUARIA APOEMA LTDA"},{"nome":"COCARI","peso":0.1875,"app":"COCARI - COOPERATIVA AGROPECUARIA E INDUSTRIAL"},{"nome":"AGRO-MANICA","peso":0.1129,"app":"AGRO-MANICA COMERCIO E REPRESENTACOES DE PRODUTOS AGROPECUARIOS LTDA"},{"nome":"D L DA SILVA LTDA","peso":0.1071,"app":"D L DA SILVA LTDA"},{"nome":"P BODNAR","peso":0.1029,"app":"P BODNAR AGROPECUARIA - ME"},{"nome":"COAMIG AGROINDUSTRIAL","peso":0.0966,"app":"COAMIG AGROINDUSTRIAL COOPERATIVA"},{"nome":"KATUAGRO","peso":0.0714,"app":"KATUAGRO COMERCIO DE PRODUTOS AGROPECUARIOS LTDA - EPP"}],"familias":[{"nome":"EXZOLT","padrao":"EXZOLT","tri":[40855.09,0,0,40855.09]},{"nome":"MASTI-SEAL","padrao":"MASTI-SEAL","tri":[3316.44,0,0,0]},{"nome":"MASTIJET FORTE","padrao":"MASTIJET FORTE","tri":[25807.39,0,0,0]},{"nome":"MASTIJET VACA SECA","padrao":"MASTIJET VACA SECA","tri":[18579.91,0,0,0]},{"nome":"PANACOXX SUSPENSÃO","padrao":"PANACOXX","tri":[0,6523.04,0,0]},{"nome":"PANACUR SUSPENSÃO","padrao":"PANACUR","tri":[0,0,8164.14,0]},{"nome":"RESFLOR GOLD","padrao":"RESFLOR GOLD","tri":[0,861.06,0,0]},{"nome":"SOLUTION","padrao":"SOLUTION","tri":[21751.26,0,0,0]},{"nome":"TICK GARD POUR ON","padrao":"TICK GARD","tri":[11621.77,0,0,11621.77]},{"nome":"ZUPREVO","padrao":"ZUPREVO","tri":[0,0,2732.34,0]}]},"GABRIEL":{"nome":"Gabriel Hossadczuk","vendedor":"Claudio","prime":[289560.24,498843.58,340490.24,156666.14],"primeReal2026":[854160,1471515,1004396,462142],"territorio":[3910917.57,3997812.31,3764823.26,2234410.02],"cestaMeta":[232640.11,10515.1,19819.97,39041.61],"clientes":[{"nome":"VALE NUTRICAO","peso":0.4229,"app":"VALE NUTRICAO E SAUDE ANIMAL LTDA"},{"nome":"COOPERATIVA - CAMISC","peso":0.2927,"app":"COOPERATIVA AGRICOLA MISTA SAO CRISTOVAO LTDA"},{"nome":"CODEPA","peso":0.1479,"app":null},{"nome":"NUTRE VALE LTDA","peso":0.1365,"app":null}],"familias":[{"nome":"EXZOLT","padrao":"EXZOLT","tri":[15538.23,0,0,15538.23]},{"nome":"MASTI-SEAL","padrao":"MASTI-SEAL","tri":[23924.59,0,0,0]},{"nome":"MASTIJET FORTE","padrao":"MASTIJET FORTE","tri":[86021.59,0,0,0]},{"nome":"MASTIJET VACA SECA","padrao":"MASTIJET VACA SECA","tri":[69461.44,0,0,0]},{"nome":"PANACOXX SUSPENSÃO","padrao":"PANACOXX","tri":[0,9892.02,0,0]},{"nome":"PANACUR SUSPENSÃO","padrao":"PANACUR","tri":[0,0,18558.89,0]},{"nome":"RESFLOR GOLD","padrao":"RESFLOR GOLD","tri":[0,623.08,0,0]},{"nome":"SOLUTION","padrao":"SOLUTION","tri":[14190.88,0,0,0]},{"nome":"TICK GARD POUR ON","padrao":"TICK GARD","tri":[23503.38,0,0,23503.38]},{"nome":"ZUPREVO","padrao":"ZUPREVO","tri":[0,0,1261.08,0]}]},"GUSTAVO":{"nome":"Gustavo Mulineth","vendedor":"Claudio","prime":[366315.94,252103.11,326679.04,258216.98],"primeReal2026":[1080578,743667,963655,761702],"territorio":[3910917.57,3997812.31,3764823.26,2234410.02],"cestaMeta":[232640.11,10515.1,19819.97,39041.61],"clientes":[{"nome":"H P AGRONUTRI","peso":0.3211,"app":"H P AGRONUTRI COMERCIO E REPRESENTAÇÃO LTDA  - ME"},{"nome":"COASUL COOPERATIVA","peso":0.2725,"app":"COASUL COOPERATIVA AGROINDUSTRIAL"},{"nome":"COMERCIAL MALYS","peso":0.2252,"app":"COMERCIAL AGROVETERINARIA MALYS LTDA"},{"nome":"CLEISO CELLA & CIA LTDA - ME","peso":0.1811,"app":"CLEISO CELLA & CIA LTDA  - ME"}],"familias":[{"nome":"EXZOLT","padrao":"EXZOLT","tri":[15538.23,0,0,15538.23]},{"nome":"MASTI-SEAL","padrao":"MASTI-SEAL","tri":[23924.59,0,0,0]},{"nome":"MASTIJET FORTE","padrao":"MASTIJET FORTE","tri":[86021.59,0,0,0]},{"nome":"MASTIJET VACA SECA","padrao":"MASTIJET VACA SECA","tri":[69461.44,0,0,0]},{"nome":"PANACOXX SUSPENSÃO","padrao":"PANACOXX","tri":[0,9892.02,0,0]},{"nome":"PANACUR SUSPENSÃO","padrao":"PANACUR","tri":[0,0,18558.89,0]},{"nome":"RESFLOR GOLD","padrao":"RESFLOR GOLD","tri":[0,623.08,0,0]},{"nome":"SOLUTION","padrao":"SOLUTION","tri":[14190.88,0,0,0]},{"nome":"TICK GARD POUR ON","padrao":"TICK GARD","tri":[23503.38,0,0,23503.38]},{"nome":"ZUPREVO","padrao":"ZUPREVO","tri":[0,0,1261.08,0]}]},"GABRIEL S":{"nome":"Gabriel Schonhalz","vendedor":"Leandro","prime":[341675.39,233774.06,342052.02,175112.82],"primeReal2026":[1007892,689599,1009003,516557],"territorio":[1402341.3,1213071.95,1517353.83,1061552.51],"cestaMeta":[114145.19,1219.04,7933.62,20296.78],"clientes":[{"nome":"BOFF & BOFF LTDA","peso":0.25,"app":"BOFF & BOFF LTDA"},{"nome":"MARTINS DISTRIBUIDORA","peso":0.2252,"app":null},{"nome":"COAGRO","peso":0.1914,"app":"COAGRO COOPERATIVA AGROINDUSTRIAL"},{"nome":"CARLOS ROBERTO","peso":0.1683,"app":"CARLOS ROBERTO BUENO & CIA LTDA - ME"},{"nome":"COOPERATIVA SALTO DO LONTRA","peso":0.1651,"app":"COOPERATIVA DE LEITE DA AGRICULTURA FAMILIAR DE SALTO DO LONTRA"}],"familias":[{"nome":"EXZOLT","padrao":"EXZOLT","tri":[6062.68,0,0,6062.68]},{"nome":"MASTI-SEAL","padrao":"MASTI-SEAL","tri":[7934.63,0,0,0]},{"nome":"MASTIJET FORTE","padrao":"MASTIJET FORTE","tri":[49371.28,0,0,0]},{"nome":"MASTIJET VACA SECA","padrao":"MASTIJET VACA SECA","tri":[30413.72,0,0,0]},{"nome":"PANACOXX SUSPENSÃO","padrao":"PANACOXX","tri":[0,1219.04,0,0]},{"nome":"PANACUR SUSPENSÃO","padrao":"PANACUR","tri":[0,0,7933.62,0]},{"nome":"SOLUTION","padrao":"SOLUTION","tri":[6128.78,0,0,0]},{"nome":"TICK GARD POUR ON","padrao":"TICK GARD","tri":[14234.1,0,0,14234.1]}]},"AROLDO":{"nome":"Aroldo Munhoz Santili","vendedor":"Francisco","prime":[276570.1,244359.34,232249.24,181058.2],"primeReal2026":[815841,720824,685101,534095],"territorio":[1432966.56,1406324.55,1246764.03,997802.43],"cestaMeta":[158484.2,5624.35,2602.5,123305.83],"clientes":[{"nome":"GRACIOSA","peso":0.4359,"app":"GRACIOSA AGROPECUARIA LTDA"},{"nome":"CASA RURAL LOANDA","peso":0.2646,"app":"CASA RURAL AGROPECUARIA LOANDA LTDA"},{"nome":"AGROPECUARIA POMARO","peso":0.1509,"app":"GRUPO POMARO"},{"nome":"EPA PIRES & PIRES LTDA","peso":0.1486,"app":"EPA PIRES & PIRES LTDA"}],"familias":[{"nome":"EXZOLT","padrao":"EXZOLT","tri":[123305.83,0,0,123305.83]},{"nome":"MASTIJET FORTE","padrao":"MASTIJET FORTE","tri":[6438.63,0,0,0]},{"nome":"MASTIJET VACA SECA","padrao":"MASTIJET VACA SECA","tri":[1177.35,0,0,0]},{"nome":"PANACOXX SUSPENSÃO","padrao":"PANACOXX","tri":[0,5624.35,0,0]},{"nome":"PANACUR SUSPENSÃO","padrao":"PANACUR","tri":[0,0,1362.44,0]},{"nome":"SOLUTION","padrao":"SOLUTION","tri":[27562.39,0,0,0]},{"nome":"ZUPREVO","padrao":"ZUPREVO","tri":[0,0,1240.06,0]}]},"LUCAS":{"nome":"Lucas Drummond Reis","vendedor":"Eloy","prime":[156410.87,158116.04,263314.86,162492.87],"primeReal2026":[461389,466419,776740,479330],"territorio":[1126041.61,1191255.04,1595946.46,857343.43],"cestaMeta":[62556.18,8313.3,763.09,9077.58],"clientes":[{"nome":"SOLUÇÃO","peso":0.3826,"app":"SOLUCAO PRODUTOS AGROPECUARIOS LTDA"},{"nome":"GRUPO OLIVEIRA","peso":0.336,"app":null},{"nome":"RURAL","peso":0.1906,"app":"RURAL NORTE DISTRIBUIDORA DE INSUMOS AGRICOLAS LTDA"},{"nome":"AGROP. IBAITI","peso":0.0909,"app":"COMERCIAL IBAITI"}],"familias":[{"nome":"EXZOLT","padrao":"EXZOLT","tri":[6038.61,0,0,6038.61]},{"nome":"MASTI-SEAL","padrao":"MASTI-SEAL","tri":[646.81,0,0,0]},{"nome":"MASTIJET FORTE","padrao":"MASTIJET FORTE","tri":[11909.41,0,0,0]},{"nome":"MASTIJET VACA SECA","padrao":"MASTIJET VACA SECA","tri":[5634.18,0,0,0]},{"nome":"PANACOXX SUSPENSÃO","padrao":"PANACOXX","tri":[0,7437.66,0,0]},{"nome":"PANACUR SUSPENSÃO","padrao":"PANACUR","tri":[0,0,763.09,0]},{"nome":"RESFLOR GOLD","padrao":"RESFLOR GOLD","tri":[0,875.64,0,0]},{"nome":"SOLUTION","padrao":"SOLUTION","tri":[35288.2,0,0,0]},{"nome":"TICK GARD POUR ON","padrao":"TICK GARD","tri":[3038.97,0,0,3038.97]}]},"PEDRO":{"nome":"Pedro Henrique Nunes da Silva","vendedor":"Dall'Alba","prime":[277152.5,309117.83,199039.44,214591.07],"primeReal2026":[817559,911852,587137,633012],"territorio":[2766845.68,2474467.22,2477428.95,1844428.94],"cestaMeta":[131946.59,8311.61,12065.01,35202.77],"clientes":[{"nome":"ALCIONEI BRANDIELLI","peso":0.5374,"app":"GRUPO BRANDIELLI"},{"nome":"VICTOR LUIZ ZAGO ME","peso":0.1824,"app":"VICTOR LUIZ ZAGO ME"},{"nome":"SIMIONATTO & SANSIGOLO LTDA","peso":0.1093,"app":"SIMIONATTO & SANSIGOLO LTDA"},{"nome":"A F GALERA & CIA LTDA","peso":0.0888,"app":"GRUPO GALERA"},{"nome":"D. C. DE LIMA","peso":0.0821,"app":null}],"familias":[{"nome":"EXZOLT","padrao":"EXZOLT","tri":[17904.62,0,0,17904.62]},{"nome":"MASTI-SEAL","padrao":"MASTI-SEAL","tri":[7555.63,0,0,0]},{"nome":"MASTIJET FORTE","padrao":"MASTIJET FORTE","tri":[23636.44,0,0,0]},{"nome":"MASTIJET VACA SECA","padrao":"MASTIJET VACA SECA","tri":[18699.92,0,0,0]},{"nome":"PANACOXX SUSPENSÃO","padrao":"PANACOXX","tri":[0,6544.06,0,0]},{"nome":"PANACUR SUSPENSÃO","padrao":"PANACUR","tri":[0,0,12065.01,0]},{"nome":"RESFLOR GOLD","padrao":"RESFLOR GOLD","tri":[0,1767.55,0,0]},{"nome":"SOLUTION","padrao":"SOLUTION","tri":[46851.83,0,0,0]},{"nome":"TICK GARD POUR ON","padrao":"TICK GARD","tri":[17298.15,0,0,17298.15]}]},"KAUANA":{"nome":"Kauana Caroline Garcia Molinari","vendedor":"Dall'Alba","prime":[98850.37,76270.25,114650.82,42071.93],"primeReal2026":[291594,224986,338203,124106],"territorio":[2766845.68,2474467.22,2477428.95,1844428.94],"cestaMeta":[131946.59,8311.61,12065.01,35202.77],"clientes":[{"nome":"COAGRU","peso":0.3502,"app":null},{"nome":"AMIGOS DO CAMPO","peso":0.3256,"app":"AMIGOS DO CAMPO AGROPECUARIA LTDA"},{"nome":"OLADIR ANTONIO","peso":0.3242,"app":"OLADIR ANTONIO COMELLI LTDA"}],"familias":[{"nome":"EXZOLT","padrao":"EXZOLT","tri":[17904.62,0,0,17904.62]},{"nome":"MASTI-SEAL","padrao":"MASTI-SEAL","tri":[7555.63,0,0,0]},{"nome":"MASTIJET FORTE","padrao":"MASTIJET FORTE","tri":[23636.44,0,0,0]},{"nome":"MASTIJET VACA SECA","padrao":"MASTIJET VACA SECA","tri":[18699.92,0,0,0]},{"nome":"PANACOXX SUSPENSÃO","padrao":"PANACOXX","tri":[0,6544.06,0,0]},{"nome":"PANACUR SUSPENSÃO","padrao":"PANACUR","tri":[0,0,12065.01,0]},{"nome":"RESFLOR GOLD","padrao":"RESFLOR GOLD","tri":[0,1767.55,0,0]},{"nome":"SOLUTION","padrao":"SOLUTION","tri":[46851.83,0,0,0]},{"nome":"TICK GARD POUR ON","padrao":"TICK GARD","tri":[17298.15,0,0,17298.15]}]},"MARIANA":{"nome":"Mariana dos Santos Favaro","vendedor":"Jair","prime":[156151.2,139397.48,115475.6,92108.33],"primeReal2026":[460623,411202,340636,271706],"territorio":[1407774.34,1386477.23,1284834.86,966030.22],"cestaMeta":[184951.29,2745.9,6304.72,145807.63],"clientes":[{"nome":"COOPERATIVA COOPELE","peso":0.5611,"app":"COOPERATIVA DOS PRODUTORES DE LEITE DO TERRITORIO ENTRE RIOS - COOPELE"},{"nome":"APEROLEITE","peso":0.4389,"app":"ASSOCIACAO DOS PRODUTORES DE LEITE DE PEROLA - APEROLEITE"}],"familias":[{"nome":"EXZOLT","padrao":"EXZOLT","tri":[143793.63,0,0,143793.63]},{"nome":"MASTI-SEAL","padrao":"MASTI-SEAL","tri":[2382.49,0,0,0]},{"nome":"MASTIJET FORTE","padrao":"MASTIJET FORTE","tri":[10885.97,0,0,0]},{"nome":"MASTIJET VACA SECA","padrao":"MASTIJET VACA SECA","tri":[9184.87,0,0,0]},{"nome":"PANACOXX SUSPENSÃO","padrao":"PANACOXX","tri":[0,2400.12,0,0]},{"nome":"PANACUR SUSPENSÃO","padrao":"PANACUR","tri":[0,0,6304.72,0]},{"nome":"RESFLOR GOLD","padrao":"RESFLOR GOLD","tri":[0,345.78,0,0]},{"nome":"SOLUTION","padrao":"SOLUTION","tri":[16690.33,0,0,0]},{"nome":"TICK GARD POUR ON","padrao":"TICK GARD","tri":[2014.0,0,0,2014.0]}]}};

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

async function territorioTrimestre(cods, ano, t, hoje) {
  const { ini, fim } = limitesTri(ano, t);
  if (hoje < ini || !cods.length) return null;
  const ref = hoje < fim ? hoje : fim;
  const k = "T|" + ref + "|" + ini + "|" + cods.join(",");
  const c = CACHE.get(k);
  if (c && Date.now() - c.t < CACHE_MS) return c.v;
  const d = await chamarPortal(`/integracao/vet/vendedores?cod_reps=${cods.join(",")}&ref=${ref}&ini=${ini}`);
  const v = (d.vendedores || []).reduce((s, x) => s + (Number(x.faturamento_mes) || 0), 0);
  CACHE.set(k, { t: Date.now(), v });
  return v;
}

// Prime e Cesta vêm dos PEDIDOS lançados no próprio app (tabela "lancamentos"):
//  - Prime: pedidos do consultor para as revendas da carteira Prime (nome da revenda igual ao do app);
//  - Cesta: pedidos do consultor dos produtos em foco no trimestre (só volume total, sem revenda).
const nnTxt = x => String(x || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, " ").trim();

async function pedidosDoAno(supabase, consultor, ano, hoje) {
  const k = "L|" + consultor + "|" + ano + "|" + hoje;
  const c = CACHE.get(k);
  if (c && Date.now() - c.t < 60000) return c.v;
  const out = [];
  for (let de = 0; de < 20000; de += 1000) {
    const r = await supabase.from("lancamentos").select("revenda, produto, valor_total, dia_lancamento")
      .ilike("nome_promotor", consultor).gte("dia_lancamento", ano + "-01-01").lte("dia_lancamento", ano + "-12-31").range(de, de + 999);
    if (r.error) throw r.error;
    out.push(...(r.data || []));
    if (!r.data || r.data.length < 1000) break;
  }
  CACHE.set(k, { t: Date.now(), v: out });
  return out;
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
  const detalhe = [null, null, null, null]; // vendas por revenda/produto vindas do Portal
  if (!cods.length) aviso = "Seus vendedores ainda não foram vinculados: o número do território aparece quando o gestor fizer o vínculo.";
  try {
    for (let t = 1; t <= 4; t++) { const v = await territorioTrimestre(cods, ano, t, hoje); if (v != null) realizados.territorio[t - 1] = v; }
  } catch (e) { aviso = (aviso ? aviso + " " : "") + "Não consegui buscar as vendas dos vendedores no Portal agora (" + e.message + ")."; }
  let demandaOk = true;
  try {
    const peds = await pedidosDoAno(supabase, consultor, ano, hoje);
    for (let t = 1; t <= 4; t++) {
      const { ini, fim } = limitesTri(ano, t);
      if (hoje < ini) continue;
      const doTri = peds.filter(p => String(p.dia_lancamento).slice(0, 10) >= ini && String(p.dia_lancamento).slice(0, 10) <= fim);
      const porCli = dados.clientes.map(c => ({ nome: c.nome, valor: c.app ? doTri.filter(p => nnTxt(p.revenda) === nnTxt(c.app)).reduce((s, p) => s + (Number(p.valor_total) || 0), 0) : 0 }));
      const porFam = dados.familias.filter(f => f.tri[t - 1] > 0).map(f => ({ nome: f.padrao, valor: doTri.filter(p => nnTxt(p.produto).includes(nnTxt(f.padrao))).reduce((s, p) => s + (Number(p.valor_total) || 0), 0) }));
      detalhe[t - 1] = { clientes: porCli, itens: porFam };
      realizados.prime[t - 1] = porCli.reduce((s, x) => s + x.valor, 0);
      realizados.cesta[t - 1] = porFam.reduce((s, x) => s + x.valor, 0);
    }
  } catch (e) { demandaOk = false; aviso = (aviso ? aviso + " " : "") + "Não consegui ler os pedidos lançados (" + (e.message || e) + ")."; }
  const l = await supabase.from("premiacao_lancamentos").select("trimestre, indicador, valor, obs, atualizado_em").eq("consultor", consultor).eq("ano", ano).eq("indicador", "qualitativo");
  if (l.error) aviso = (aviso ? aviso + " " : "") + "Tabela premiacao_lancamentos não encontrada: rode o sql_premiacao.sql no Supabase (necessária só para o qualitativo).";
  const obs = {};
  for (const x of (l.data || [])) if (realizados[x.indicador]) { realizados[x.indicador][x.trimestre - 1] = Number(x.valor); obs[x.indicador + x.trimestre] = x.obs || ""; }
  const calc = calcular(dados, realizados, ano, hoje);
  const nn = x => String(x || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  const casa = (a, b) => { const x = nn(a), y = nn(b); return x && y && (x.includes(y) || y.includes(x)); };
  const porRevenda = [1, 2, 3, 4].map(t => dados.clientes.map(c => {
    const d = detalhe[t - 1];
    const valor = d ? (d.clientes || []).filter(x => casa(x.nome, c.nome)).reduce((s, x) => s + (Number(x.valor) || 0), 0) : null;
    return { nome: c.nome, meta: dados.prime[t - 1] * c.peso, valor, semApp: !c.app };
  }));
  const porProduto = [1, 2, 3, 4].map(t => dados.familias.filter(f => f.tri[t - 1] > 0).map(f => {
    const d = detalhe[t - 1];
    const valor = d ? (d.itens || []).filter(x => nn(x.nome) === nn(f.padrao)).reduce((s, x) => s + (Number(x.valor) || 0), 0) : null;
    return { nome: f.nome, meta: f.tri[t - 1], valor };
  }));
  return { consultor, nome: dados.nome, vendedor: dados.vendedor, ano, hoje, base: BASE_TRIMESTRE, vinculado: cods.length > 0, aviso, demandaOk, porRevenda, porProduto, obs, ...calc };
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
      if (ind !== "qualitativo") { res.status(400).json({ erro: "Só o critério qualitativo é lançado à mão; as vendas vêm do Portal." }); return; }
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
