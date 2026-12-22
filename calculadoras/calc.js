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
      o.ano26 = { lim, tol, sit: rec26 <= lim ? 'dentro' : rec26 <= tol ? 'automatico' : rec26 <= L27 ? 'pedir' : 'fora' };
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
  // regime: presumido, simplesFora, real, realMisto, simplesDas ou mei.
  function estoque({ regime, comum = 0, direto = 0, distribuidor = 0, importado = 0, mesLanca = 3 }) {
    if (regime === 'simplesDas' || regime === 'mei') return { usa: false };
    const c = v => r2(v * 0.0925), cumul = regime === 'presumido' || regime === 'simplesFora';
    let certo = c(direto), confirmar = c(distribuidor), semDireito = 0;
    if (cumul) { certo += c(comum) + importado; }
    else { confirmar += importado; if (regime === 'realMisto') confirmar += c(comum); else semDireito = comum; }
    certo = r2(certo); confirmar = r2(confirmar);
    return { usa: true, certo, confirmar, semDireito, parcela: r2(certo / 12), mesPrimeira: mesLanca + 1 };
  }
  return { valor, mei, estoque };
})();
if (typeof module !== 'undefined') module.exports = Calc;
