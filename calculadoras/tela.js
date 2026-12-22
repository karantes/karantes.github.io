const $ = id => document.getElementById(id);
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const MESES = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ');
const nota = (cor, t, p) => `<div class="nota ${cor}"><strong>${t}</strong><p>${p}</p></div>`;
// Lê um campo em reais. Vazio vira null, e texto inválido mostra o aviso.
function ler(id) {
  const c = $(id), v = Calc.valor(c.value), ruim = c.value.trim() !== '' && v === null;
  c.setAttribute('aria-invalid', ruim); $(id + '-erro').hidden = !ruim;
  return v;
}
