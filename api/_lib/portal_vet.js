// Números dos vendedores da veterinária (vindos do Portal Agro Hara) para o consultor acompanhar.
// Roteado por api/agenda.js?recurso=portal_vet (não cria função nova: limite de 12 do Vercel).
//
// Fluxo: consultor logado -> tabela Supabase "vinculo_consultor_codrep" (consultor -> COD_REP) ->
// chamada servidor-a-servidor ao Portal (Render) com a chave PORTAL_INTEGRACAO_KEY (nunca vai ao
// navegador) -> devolve ao app os números + situação de cada meta (batida/no ritmo/atrasada).
//
//  GET  ?recurso=portal_vet&acao=vendedores[&ref=AAAA-MM-DD][&periodo=mes|trimestre|semestre|ano]        consultor: os dele | gestor: &consultor=NOME ou todos
//  GET  ?recurso=portal_vet&acao=vinculos                           gestor: vínculos + consultores + representantes do portal
//  POST ?recurso=portal_vet&acao=vinculos {consultor, cod_reps[]}   gestor: substitui os vínculos do consultor
//
// Variáveis de ambiente (Vercel): PORTAL_API_URL (ex.: https://portal-agrohara.onrender.com),
// PORTAL_INTEGRACAO_KEY (a mesma INTEGRACAO_KEY do Render). SQL: sql_portal_vet.sql.

const CACHE = new Map(); // chave -> { t, dados }
const CACHE_MS = 5 * 60 * 1000;

function hojeBR() {
  const d = new Date(Date.now() - 3 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}
function diasEntre(a, b) { return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000); }

async function chamarPortal(caminho) {
  const base = String(process.env.PORTAL_API_URL || "").replace(/\/+$/, "");
  const chave = process.env.PORTAL_INTEGRACAO_KEY;
  if (!base || !chave) { const e = new Error("Integração com o Portal não configurada (PORTAL_API_URL / PORTAL_INTEGRACAO_KEY)."); e.status = 503; throw e; }
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 25000); // o Render pode estar "dormindo": a 1ª chamada demora
  try {
    const r = await fetch(base + caminho, { headers: { "X-Integracao-Key": chave }, signal: ctl.signal });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.detail || "O Portal recusou a consulta."); e.status = r.status === 401 ? 502 : r.status; throw e; }
    return d;
  } catch (err) {
    if (err.name === "AbortError") { const e = new Error("O Portal demorou para responder. Tente de novo em alguns segundos."); e.status = 504; throw e; }
    throw err;
  } finally { clearTimeout(timer); }
}

// Situação da meta no dia de referência (mesma ideia das metas do app: ritmo linear por dias corridos).
function avaliarMeta(m, ref) {
  const total = Math.max(1, diasEntre(m.data_inicio, m.data_fim) + 1);
  const dec = Math.max(0, Math.min(total, diasEntre(m.data_inicio, ref) + 1));
  const esperado = m.meta * dec / total;
  const pct = m.meta > 0 ? m.realizado / m.meta * 100 : 0;
  let situacao = "atrasada";
  if (ref < m.data_inicio) situacao = "futura";
  else if (m.realizado >= m.meta && m.meta > 0) situacao = "batida";
  else if (m.realizado >= esperado) situacao = "no_ritmo";
  return {
    escopo: "cesta", cesta: m.cesta, tipo: m.tipo === "QUANTIDADE" ? "quantidade" : "valor",
    unidade: m.tipo === "QUANTIDADE" ? "un" : "R$",
    ini: m.data_inicio, fim: m.data_fim, meta: m.meta, realizado: m.realizado,
    falta: Math.max(0, m.meta - m.realizado), esperado, percentual: pct,
    diasRestantes: Math.max(0, total - dec), situacao,
    rotulo: m.data_inicio.slice(8, 10) + "/" + m.data_inicio.slice(5, 7) + " a " + m.data_fim.slice(8, 10) + "/" + m.data_fim.slice(5, 7)
  };
}

// Início do período (até a data de referência): mês, trimestre, semestre ou ano corrente da referência.
const PERIODOS = { mes: "Mês", trimestre: "Trimestre", semestre: "Semestre", ano: "Ano" };
function inicioDoPeriodo(periodo, ref) {
  const a = ref.slice(0, 4), m = Number(ref.slice(5, 7));
  if (periodo === "ano") return a + "-01-01";
  if (periodo === "semestre") return a + (m <= 6 ? "-01-01" : "-07-01");
  if (periodo === "trimestre") return a + "-" + String(Math.floor((m - 1) / 3) * 3 + 1).padStart(2, "0") + "-01";
  return a + "-" + String(m).padStart(2, "0") + "-01";
}
function rotuloPeriodo(periodo, ref) {
  const a = ref.slice(0, 4), m = Number(ref.slice(5, 7));
  const meses = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  if (periodo === "ano") return "Ano de " + a;
  if (periodo === "semestre") return (m <= 6 ? "1º" : "2º") + " semestre de " + a;
  if (periodo === "trimestre") return (Math.floor((m - 1) / 3) + 1) + "º trimestre de " + a;
  return meses[m - 1].charAt(0).toUpperCase() + meses[m - 1].slice(1) + " de " + a;
}

async function tratarPortalVet(req, res, { usuario, ehGestor, supabase }) {
  const acao = String((req.query && req.query.acao) || "vendedores");
  try {
    if (acao === "vinculos") {
      if (!ehGestor) { res.status(403).json({ erro: "Só Gerente/Desenvolvedor." }); return; }
      if (req.method === "GET") {
        const [v, u] = await Promise.all([
          supabase.from("vinculo_consultor_codrep").select("consultor, cod_rep").order("consultor"),
          supabase.from("usuarios").select("nome, cargo").order("nome")
        ]);
        if (v.error) throw v.error;
        let reps = [], avisoPortal = "";
        try { reps = (await chamarPortal("/integracao/vet/representantes")).representantes || []; }
        catch (e) { avisoPortal = e.message; }
        const consultores = (u.data || []).filter(x => String(x.cargo || "").toLowerCase().includes("promotor")).map(x => x.nome);
        res.status(200).json({ vinculos: v.data || [], consultores, representantes: reps, avisoPortal });
        return;
      }
      if (req.method === "POST") {
        const c = req.body || {};
        const consultor = String(c.consultor || "").trim();
        const cods = [...new Set((Array.isArray(c.cod_reps) ? c.cod_reps : []).map(Number).filter(n => Number.isInteger(n) && n > 0))];
        if (!consultor) { res.status(400).json({ erro: "Informe o consultor." }); return; }
        if (cods.length > 60) { res.status(400).json({ erro: "Máximo de 60 vendedores por consultor." }); return; }
        const del = await supabase.from("vinculo_consultor_codrep").delete().eq("consultor", consultor);
        if (del.error) throw del.error;
        if (cods.length) {
          const ins = await supabase.from("vinculo_consultor_codrep").insert(cods.map(n => ({ consultor, cod_rep: n, criado_por: usuario.nome })));
          if (ins.error) throw ins.error;
        }
        for (const k of [...CACHE.keys()]) CACHE.delete(k);
        res.status(200).json({ status: "ok", total: cods.length });
        return;
      }
      res.status(405).json({ erro: "Use GET ou POST." }); return;
    }

    if (acao === "vendedores") {
      if (req.method !== "GET") { res.status(405).json({ erro: "Use GET." }); return; }
      const consultor = ehGestor ? String((req.query && req.query.consultor) || "").trim() : usuario.nome;
      let q = supabase.from("vinculo_consultor_codrep").select("consultor, cod_rep");
      if (consultor) q = q.eq("consultor", consultor);
      const { data, error } = await q;
      if (error) throw error;
      const cods = [...new Set((data || []).map(x => Number(x.cod_rep)))].sort((a, b) => a - b);
      const refPedida = String((req.query && req.query.ref) || "");
      const ref = /^\d{4}-\d{2}-\d{2}$/.test(refPedida) && refPedida <= hojeBR() ? refPedida : hojeBR();
      if (!cods.length) { res.status(200).json({ referencia: ref, vendedores: [], semVinculo: true }); return; }
      const periodoPedido = String((req.query && req.query.periodo) || "mes");
      const periodo = PERIODOS[periodoPedido] ? periodoPedido : "mes";
      const ini = inicioDoPeriodo(periodo, ref);
      const chave = ref + "|" + ini + "|" + cods.join(",");
      const c = CACHE.get(chave);
      let dados, cache = false;
      if (c && Date.now() - c.t < CACHE_MS) { dados = c.dados; cache = true; }
      else {
        dados = await chamarPortal(`/integracao/vet/vendedores?cod_reps=${cods.join(",")}&ref=${ref}&ini=${ini}`);
        CACHE.set(chave, { t: Date.now(), dados });
      }
      const vendedores = (dados.vendedores || []).map(v => ({
        cod_rep: v.cod_rep, representante: v.representante, segmento: v.segmento,
        faturamento_mes: v.faturamento_mes, faturamento_mes_ano_anterior: v.faturamento_mes_ano_anterior,
        clientes_mes: v.clientes_mes,
        variacao: v.faturamento_mes_ano_anterior > 0 ? (v.faturamento_mes / v.faturamento_mes_ano_anterior - 1) * 100 : null,
        metas: (v.metas || []).map(m => avaliarMeta(m, dados.referencia || ref))
      }));
      res.status(200).json({ referencia: dados.referencia || ref, periodo, rotuloPeriodo: rotuloPeriodo(periodo, ref), inicioPeriodo: ini, periodoAnoAnterior: dados.periodo_ano_anterior, vendedores, cache });
      return;
    }
    res.status(400).json({ erro: "Ação desconhecida." });
  } catch (err) {
    res.status(err.status || 502).json({ erro: err.message || "Falha ao consultar o Portal." });
  }
}

module.exports = { tratarPortalVet, avaliarMeta, chamarPortal };
