// Aplica o tema salvo no aparelho antes de pintar a tela.
(function () {
  var tema = 'claro';
  try { tema = localStorage.getItem('domino-tema') || 'claro'; } catch (e) { /* sem armazenamento */ }
  if (tema === 'escuro') document.documentElement.setAttribute('data-tema', 'escuro');
})();
