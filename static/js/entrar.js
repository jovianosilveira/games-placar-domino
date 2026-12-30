// Tela Entrar: senha master, uma vez por aparelho.
(function () {
  var D = window.Domino;
  var form = document.getElementById('form-entrar');
  var input = document.getElementById('senha');
  var aviso = document.getElementById('aviso-entrar');
  var mostrar = document.getElementById('btn-mostrar');

  mostrar.addEventListener('click', function () {
    var visivel = input.type === 'password';
    input.type = visivel ? 'text' : 'password';
    mostrar.textContent = visivel ? 'Esconder' : 'Mostrar';
    mostrar.setAttribute('aria-pressed', visivel ? 'true' : 'false');
    input.focus();
  });

  input.addEventListener('input', function () {
    input.classList.remove('campo-invalido');
    D.aviso(aviso, '');
  });

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (!input.value) {
      D.aviso(aviso, 'Digite a senha.');
      input.classList.add('campo-invalido');
      input.focus();
      return;
    }
    var botao = form.querySelector('button[type="submit"]');
    botao.disabled = true;
    try {
      await D.api('POST', '/api/entrar', { senha: input.value }, 'Conferindo a senha');
      window.location.href = '/';
    } catch (err) {
      D.aviso(aviso, err.message);
      input.classList.add('campo-invalido');
      input.select();
      botao.disabled = false;
    }
  });

  input.focus();
})();
