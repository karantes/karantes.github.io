// Contas das calculadoras. Sem acesso à página, para poder testar com node testar.js
const Calc = (() => {
  const L26 = 81000, M26 = 6750, L27 = 110000, M27 = 9166.67;
  const r2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
  // Aceita 81000, 81.000, 81.000,50 e R$ 81000.50. Devolve null se não for um valor.
  function valor(s) {
    s = String(s).replace(/R\$|\s/g, '');
    if (!s || !/^\d[\d.,]*$/.test(s)) return null;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  // abertura: 'antes', '2026' ou '2027'. mes: 1 a 12, usado quando abriu em 2026 ou 2027.
  function mei({ abertura, mes = 1, rec26 = null, media27 = null }) {
    const meses = 13 - mes, o = {};
    if (abertura !== '2027' && rec26 !== null) {
      const lim = abertura === '2026' ? M26 * meses : L26, tol = r2(lim * 1.2);
      // Res. CGSN 140/2018, art. 144-G, II e III: o teto para pedir a volta também é proporcional para quem abriu em 2026
      const teto = abertura === '2026' ? Math.min(L27, r2(M27 * meses)) : L27;
      o.ano26 = { lim, tol, teto, sit: rec26 <= lim ? 'dentro' : rec26 <= tol ? 'automatico' : rec26 <= teto ? 'pedir' : 'fora' };
    }
    if (o.ano26 && o.ano26.sit === 'fora') return o;
    const m = abertura === '2027' ? meses : 12, ini = 13 - m;
    const lim = Math.min(L27, r2(M27 * m));
    o.ano27 = { lim, meses: m, porMes: r2(lim / m) };
    if (media27 !== null) {
      const total = r2(media27 * m), tol = r2(lim * 1.2);
      Object.assign(o.ano27, { total, tol, sit: total <= lim ? 'dentro' : total <= tol ? 'ate20' : 'acima20' });
      if (total > lim) o.ano27.mesPassa = ini + Math.floor(lim / media27 + 1e-9);
    }
    return o;
  }
  // Dec. 12.955/2026, art. 605: o regime de 31/12/2026 define o direito; o de 2027 só diz se a CBS é paga por fora do DAS.
  // regime26: cumulativo, real, realMisto ou simples (inclui MEI). regime27: presumido, real, simplesFora, simplesDas ou mei.
  function estoque({ regime26, regime27, comum = 0, direto = 0, distribuidor = 0, importado = 0, mesLanca = 3 }) {
    if (regime27 === 'simplesDas' || regime27 === 'mei') return { usa: false };
    const c = v => r2(v * 0.0925);
    let certo = c(direto), confirmar = c(distribuidor), semDireito = 0;
    if (regime26 === 'cumulativo') certo += c(comum) + importado;
    else { confirmar += importado; if (regime26 === 'real') semDireito = comum; else confirmar += c(comum); }
    certo = r2(certo); confirmar = r2(confirmar);
    return { usa: true, certo, confirmar, semDireito, parcela: r2(certo / 12), mesPrimeira: mesLanca + 1 };
  }
  // Guia mensal do MEI em 2027. atividade: icms, iss, ambos, nenhum, e as três primeiras com 'Cam' para caminhoneiro.
  const SAL26 = 1621, SAL27 = 1743, MES_CBS = 3; // salário de 2027 anunciado, falta o decreto; CBS e IBS a partir de março
  const VENCE = '2027-01-20 2027-02-22 2027-03-22 2027-04-20 2027-05-20 2027-06-21 2027-07-20 2027-08-20 2027-09-20 2027-10-20 2027-11-22 2027-12-20 2028-01-20'.split(' ');
  function das({ atividade, inicio = 1 }) {
    const cam = atividade.endsWith('Cam'), a = atividade.replace('Cam', ''), pct = cam ? 0.12 : 0.05;
    const fixo = (a === 'icms' || a === 'ambos' ? 1 : 0) + (a === 'iss' || a === 'ambos' ? 5 : 0);
    const antes = r2(SAL27 * pct + fixo), depois = r2(antes + 1), guias = [];
    if (inicio === 1) guias.push({ nome: 'dez/2026', vence: VENCE[0], valor: r2(SAL26 * pct + fixo) });
    const NOMES = 'jan fev mar abr mai jun jul ago set out nov dez'.split(' ');
    let total = 0;
    for (let m = inicio; m <= 12; m++) { const v = m < MES_CBS ? antes : depois; total = r2(total + v); guias.push({ nome: NOMES[m - 1] + '/2027', vence: VENCE[m], valor: v }); }
    return { inicio, antes, depois, total, guias };
  }
  // Imposto de quem passou do limite em 2026. atividade: comercio, industria, servicos, ambos ou nenhum.
  function excesso({ abertura, mes = 1, rec, atividade }) {
    const { lim, teto, sit } = mei({ abertura, mes, rec26: rec }).ano26, passou = r2(Math.max(0, rec - lim)), o = { lim, teto, sit, passou };
    if (sit === 'automatico') {
      // Percentuais do Manual da DASN-SIMEI, item 4.7.1
      const T = { comercio: 0.0302, industria: 0.0302, servicos: 0.0461, nenhum: 0.0166 }, meio = r2(passou / 2);
      o.aliq = T[atividade];
      o.imposto = atividade === 'ambos' ? r2(r2(meio * 0.0302) + r2((passou - meio) * 0.0461)) : r2(passou * o.aliq);
    } else if (sit !== 'dentro') {
      // Primeira faixa do Simples, até R$ 180 mil em 12 meses. Quem abriu em 2026 usa a média do ano.
      const ano = abertura === '2026' ? rec / (13 - mes) * 12 : rec;
      const T = { comercio: [0.04], industria: [0.045], servicos: [0.06, 0.155], ambos: [0.04, 0.155] }[atividade];
      if (T && ano <= 180000) { o.aliqs = T; o.min = r2(rec * T[0]); o.max = r2(rec * T[T.length - 1]); }
    }
    return o;
  }
  return { valor, mei, estoque, das, excesso };
})();
if (typeof module !== 'undefined') module.exports = Calc;
