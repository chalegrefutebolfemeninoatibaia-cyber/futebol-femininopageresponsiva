document.addEventListener("DOMContentLoaded", () => {
  // --- 1. SISTEMA DE CURTIDAS (LOCAL STORAGE) ---
  const curtidas = JSON.parse(localStorage.getItem("curtidasAtibaia")) || { 1: 0, 2: 0, 3: 0 };
  const jaVotou = JSON.parse(localStorage.getItem("votosAtibaia")) || {};

  document.querySelectorAll(".btn-curtir").forEach(btn => {
    const id = btn.getAttribute("data-foto");
    
    document.getElementById(`likes-${id}`).textContent = `${curtidas[id]} curtidas`;
    
    if (jaVotou[id]) {
      btn.classList.add("votado");
      btn.textContent = "❤️ Curtido";
    }

    btn.addEventListener("click", () => {
      if (jaVotou[id]) return;

      curtidas[id]++;
      jaVotou[id] = true;

      localStorage.setItem("curtidasAtibaia", JSON.stringify(curtidas));
      localStorage.setItem("votosAtibaia", JSON.stringify(jaVotou));

      document.getElementById(`likes-${id}`).textContent = `${curtidas[id]} curtidas`;
      btn.classList.add("votado");
      btn.textContent = "❤️ Curtido";
    });
  });

  // --- 2. MODAL DE IMAGEM ---
  const modal = document.getElementById("fotoModal");
  const modalImg = document.getElementById("imgAmpliada");
  const modalLegenda = document.getElementById("modalLegenda");
  const fechar = document.querySelector(".fechar");

  document.querySelectorAll(".galeria-img").forEach(img => {
    img.addEventListener("click", () => {
      modal.style.display = "block";
      modalImg.src = img.src;
      modalLegenda.textContent = img.alt;
    });
  });

  fechar.addEventListener("click", () => modal.style.display = "none");
  window.addEventListener("click", (e) => { if (e.target === modal) modal.style.display = "none"; });

  // --- 3. TABELA DO CAMPEONATO (LOCAL STORAGE) ---
  let times = JSON.parse(localStorage.getItem("tabelaAtibaia")) || {
    "Real Atibaia FC": { P: 0, J: 0, V: 0, SG: 0 },
    "G.R. Cerejeiras": { P: 0, J: 0, V: 0, SG: 0 },
    "Inter Atibaia": { P: 0, J: 0, V: 0, SG: 0 },
    "União Alvinópolis": { P: 0, J: 0, V: 0, SG: 0 },
    "Esporte Maristela": { P: 0, J: 0, V: 0, SG: 0 }
  };

  function renderTabela() {
    const corpo = document.getElementById("corpoTabela");
    corpo.innerHTML = "";
    const ordenados = Object.keys(times).sort((a, b) => times[b].P - times[a].P || times[b].SG - times[a].SG);
    
    ordenados.forEach((nome, index) => {
      const t = times[nome];
      corpo.innerHTML += `<tr><td>${index + 1}</td><td>${nome}</td><td>${t.P}</td><td>${t.J}</td><td>${t.V}</td><td>${t.SG}</td></tr>`;
    });
  }

  document.getElementById("formJogo").addEventListener("submit", (e) => {
    e.preventDefault();
    const tA = document.getElementById("timeA").value;
    const tB = document.getElementById("timeB").value;
    const gA = parseInt(document.getElementById("golsA").value);
    const gB = parseInt(document.getElementById("golsB").value);

    if (tA === tB) return alert("Escolha times diferentes!");

    times[tA].J++; times[tB].J++;
    times[tA].SG += (gA - gB);
    times[tB].SG += (gB - gA);

    if (gA > gB) {
      times[tA].P += 3; times[tA].V++;
    } else if (gB > gA) {
      times[tB].P += 3; times[tB].V++;
    } else {
      times[tA].P += 1; times[tB].P += 1;
    }

    localStorage.setItem("tabelaAtibaia", JSON.stringify(times));
    renderTabela();
    e.target.reset();
  });

  document.getElementById("btnResetTabela").addEventListener("click", () => {
    if(confirm("Deseja mesmo resetar o campeonato?")) {
      localStorage.removeItem("tabelaAtibaia");
      location.reload();
    }
  });

  renderTabela();

  // --- 4. FORMULÁRIO, FILTRO E EXPORTAÇÃO DE INSCRIÇÕES ---
  const corpoInscritas = document.getElementById("corpoInscritas");
  const filtroIdade = document.getElementById("filtroIdade");
  let listaInscritas = JSON.parse(localStorage.getItem("listaInscritasAtibaia")) || [];

  function renderInscritas() {
    corpoInscritas.innerHTML = "";
    const filtro = filtroIdade.value;

    // Filtra a lista com base na categoria de idade selecionada
    const listaFiltrada = listaInscritas.filter(atleta => {
      const idade = parseInt(atleta.idade);
      if (filtro === "sub15") return idade <= 15;
      if (filtro === "sub17") return idade === 16 || idade === 17;
      if (filtro === "adulto") return idade >= 18;
      return true; // "todos"
    });

    if (listaFiltrada.length === 0) {
      corpoInscritas.innerHTML = `<tr><td colspan="3" style="text-align:center; color:#777;">Nenhuma atleta encontrada nesta categoria.</td></tr>`;
      return;
    }

    listaFiltrada.forEach(atleta => {
      corpoInscritas.innerHTML += `
        <tr>
          <td>${atleta.nome}</td>
          <td>${atleta.idade} anos</td>
          <td>${atleta.posicao}</td>
        </tr>
      `;
    });
  }

  // Escuta a mudança no campo de seleção do filtro
  filtroIdade.addEventListener("change", renderInscritas);

  document.getElementById("formInscricao").addEventListener("submit", (e) => {
    e.preventDefault();
    const novaAtleta = {
      nome: document.getElementById("nome").value,
      idade: document.getElementById("idade").value,
      posicao: document.getElementById("posicao").value
    };

    listaInscritas.push(novaAtleta);
    localStorage.setItem("listaInscritasAtibaia", JSON.stringify(listaInscritas));

    renderInscritas();
    document.getElementById("msgInscricao").textContent = `Obrigada, ${novaAtleta.nome}! Inscrição salva com sucesso.`;
    e.target.reset();
    
    setTimeout(() => { document.getElementById("msgInscricao").textContent = ""; }, 4000);
  });

  // Função para exportar os dados salvos em arquivo CSV
  document.getElementById("btnExportarCSV").addEventListener("click", () => {
    if (listaInscritas.length === 0) return alert("Não há nenhuma atleta cadastrada para exportar!");

    // Monta o cabeçalho e o conteúdo do CSV (formato legível por Excel)
    let csvContent = "\uFEFF"; // Código BOM para corrigir acentos no Excel
    csvContent += "Nome Completo;Idade;Posição Favorita\n";

    listaInscritas.forEach(atleta => {
      csvContent += `"${atleta.nome}";"${atleta.idade} anos";"${atleta.posicao}"\n`;
    });

    // Cria o link invisível para download do arquivo
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "atletas_inscritas_atibaia.csv");
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  });

  document.getElementById("btnResetInscricoes").addEventListener("click", () => {
    if(confirm("Deseja mesmo limpar toda a lista de atletas inscritas?")) {
      localStorage.removeItem("listaInscritasAtibaia");
      listaInscritas = [];
      renderInscritas();
    }
  });

  renderInscritas();

  // --- 5. MURAL DE COMENTÁRIOS COM RESET (LOCAL STORAGE) ---
  const listaComentarios = document.getElementById("listaComentarios");
  let comentariosSalvos = JSON.parse(localStorage.getItem("muralComentariosAtibaia")) || [];

  function renderComentarios() {
    listaComentarios.innerHTML = "";
    if (comentariosSalvos.length === 0) {
      listaComentarios.innerHTML = `<p style="color:#777; font-style:italic;">Nenhum comentário enviado. Seja a primeira a apoiar!</p>`;
      return;
    }
    comentariosSalvos.forEach(c => {
      listaComentarios.innerHTML += `
        <div class="comentario-box">
          <strong>${c.nome}</strong>
          <p>${c.texto}</p>
        </div>
      `;
    });
  }

  document.getElementById("formComentario").addEventListener("submit", (e) => {
    e.preventDefault();
    const novoComentario = {
      nome: document.getElementById("nomeComentario").value,
      texto: document.getElementById("textoComentario").value
    };

    comentariosSalvos.push(novoComentario);
    localStorage.setItem("muralComentariosAtibaia", JSON.stringify(comentariosSalvos));

    renderComentarios();
    e.target.reset();
  });

  document.getElementById("btnResetMural").addEventListener("click", () => {
    if(confirm("Deseja mesmo apagar todas as mensagens do mural?")) {
      localStorage.removeItem("muralComentariosAtibaia");
      comentariosSalvos = [];
      renderComentarios();
    }
  });

  renderComentarios();
});
