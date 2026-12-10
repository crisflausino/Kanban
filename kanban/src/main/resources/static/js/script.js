// =============================================================
// Kanban - front-end ligado à API REST do back-end Java
//
// Como usar na tela:
//   - Criar:       botão "+ Nova atividade" no topo, ou o + de cada bloco
//   - Novo bloco:  botão "+ Novo bloco" no topo
//   - Procurar:    campo de busca do bloco (filtra por título, descrição e prioridade)
//   - Editar:      botão ✎ no cartão (ou dois cliques no cartão)
//   - Mover:       arraste o cartão para outro bloco
//   - Excluir:     botão ✕ no cartão; o ✕ do bloco exclui o bloco (se estiver vazio)
// =============================================================

// Endereço da API (o back-end Java precisa estar rodando nessa porta)
const API_URL = 'http://localhost:8080/api';

const PRIORIDADES = ['Baixa', 'Média', 'Alta'];

// Cor da faixa no topo de cada bloco (vai alternando)
const CORES_BLOCOS = ['#64748b', '#3b82f6', '#f97316', '#a855f7', '#eab308', '#22c55e', '#06b6d4', '#ec4899'];

// Usados só quando o back-end está desligado, para a tela não ficar vazia
const COLUNAS_PADRAO = [
    { id: 'planejamento', nome: 'Planejamento', ordem: 1 },
    { id: 'a-fazer', nome: 'A Fazer', ordem: 2 },
    { id: 'fazendo', nome: 'Fazendo', ordem: 3 },
    { id: 'em-revisao', nome: 'Em Revisão', ordem: 4 },
    { id: 'para-ajustes', nome: 'Para Ajustes', ordem: 5 },
    { id: 'concluido', nome: 'Concluído', ordem: 6 },
];
const TAREFA_EXEMPLO = {
    id: 'exemplo',
    titulo: 'Desenvolver Landing Page',
    descricao: 'Desenvolver a LP para o novo produto.',
    dataEntrega: '2024-06-20',
    prioridade: 'Alta',
    colunaId: 'planejamento',
};

// Estado da tela
let colunas = [];           // [{ id, nome, ordem }]
const tarefas = new Map();  // id -> { id, titulo, descricao, dataEntrega, prioridade, colunaId }

const quadro = document.getElementById('quadro');
const avisoEl = document.getElementById('aviso');
const dialogoTarefa = document.getElementById('dialogo_tarefa');
const dialogoBloco = document.getElementById('dialogo_bloco');

// -------------------------------------------------------------
// Comunicação com a API
// -------------------------------------------------------------
async function chamarApi(caminho, metodo = 'GET', corpo = null) {
    const opcoes = { method: metodo };
    if (corpo !== null) {
        opcoes.headers = { 'Content-Type': 'application/json' };
        opcoes.body = JSON.stringify(corpo);
    }

    const resposta = await fetch(API_URL + caminho, opcoes);
    if (!resposta.ok) {
        throw new Error(`A API respondeu ${resposta.status} em ${metodo} ${API_URL + caminho}`);
    }
    // 204 = sucesso sem conteúdo (usado no DELETE)
    return resposta.status === 204 ? null : resposta.json();
}

// -------------------------------------------------------------
// Avisos na parte de baixo da tela
// -------------------------------------------------------------
let temporizadorAviso;

function avisar(mensagem, tipo = 'info', duracaoMs = 3500) {
    clearTimeout(temporizadorAviso);
    avisoEl.textContent = mensagem;
    avisoEl.classList.toggle('erro', tipo === 'erro');
    avisoEl.hidden = false;
    if (duracaoMs > 0) {
        temporizadorAviso = setTimeout(() => { avisoEl.hidden = true; }, duracaoMs);
    }
}

function avisarErro(acao, erro) {
    console.error(`Erro ao ${acao}:`, erro);
    avisar(`Não foi possível ${acao}. Verifique se o back-end Java está rodando.`, 'erro', 6000);
}

// -------------------------------------------------------------
// Utilidades
// -------------------------------------------------------------

// A API usa "2024-06-20" e a tela mostra "20/06/2024"
function dataParaTela(dataIso) {
    if (!dataIso) return 'sem data';
    const [ano, mes, dia] = dataIso.split('-');
    return `${dia}/${mes}/${ano}`;
}

function criarElemento(tag, classe, texto) {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (texto !== undefined) el.textContent = texto;
    return el;
}

function criarBotaoIcone(simbolo, rotulo, perigo = false) {
    const botao = criarElemento('button', 'botao_icone' + (perigo ? ' perigo' : ''), simbolo);
    botao.type = 'button';
    botao.title = rotulo;
    botao.setAttribute('aria-label', rotulo);
    return botao;
}

// Abre uma janela <dialog> e espera a pessoa responder.
// Devolve true se ela clicou em salvar (ou apertou Enter) e false se cancelou (botão Cancelar ou Esc).
function abrirDialogo(dialogo) {
    const form = dialogo.querySelector('form');
    const botaoCancelar = dialogo.querySelector('.btn_cancelar');

    return new Promise(resolver => {
        let terminou = false;

        const aoSalvar = evento => {
            evento.preventDefault(); // nós mesmos fechamos a janela
            terminar(true);
        };
        const aoCancelar = () => terminar(false);

        function terminar(salvou) {
            if (terminou) return;
            terminou = true;
            form.removeEventListener('submit', aoSalvar);
            botaoCancelar.removeEventListener('click', aoCancelar);
            dialogo.removeEventListener('close', aoCancelar);
            if (dialogo.open) dialogo.close();
            resolver(salvou);
        }

        form.addEventListener('submit', aoSalvar);
        botaoCancelar.addEventListener('click', aoCancelar);
        dialogo.addEventListener('close', aoCancelar); // Esc fecha a janela
        dialogo.showModal();
    });
}

function blocoPorId(colunaId) {
    return quadro.querySelector(`.blocos[data-id="${CSS.escape(colunaId)}"]`);
}

function cartaoPorId(tarefaId) {
    return quadro.querySelector(`.cards[data-id="${CSS.escape(tarefaId)}"]`);
}

// Tira acentos e deixa em minúsculas, para "manutencao" achar "Manutenção"
function normalizarTexto(texto) {
    return (texto || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

// Aplica a busca de cada bloco (esconde os cartões que não batem) e atualiza o contador
function atualizarBlocos() {
    quadro.querySelectorAll('.blocos').forEach(bloco => {
        const busca = normalizarTexto(bloco.querySelector('.busca').value.trim());
        const cartoes = [...bloco.querySelectorAll('.lista > .cards')];
        let visiveis = 0;

        cartoes.forEach(cartao => {
            const tarefa = tarefas.get(cartao.dataset.id) || {};
            const texto = normalizarTexto([tarefa.titulo, tarefa.descricao, tarefa.prioridade].join(' '));
            const aparece = !busca || texto.includes(busca);
            cartao.hidden = !aparece;
            if (aparece) visiveis++;
        });

        bloco.querySelector('.contador').textContent = busca ? `${visiveis} de ${cartoes.length}` : cartoes.length;
        bloco.querySelector('.lista').classList.toggle('sem_resultado', cartoes.length > 0 && visiveis === 0);
    });
}

// -------------------------------------------------------------
// Montagem dos blocos (colunas)
// -------------------------------------------------------------
function criarElementoBloco(coluna, indice) {
    const bloco = criarElemento('div', 'blocos');
    bloco.dataset.id = coluna.id;
    bloco.style.setProperty('--cor-bloco', CORES_BLOCOS[indice % CORES_BLOCOS.length]);

    const cabecalho = criarElemento('div', 'bloco_cabecalho');
    const acoes = criarElemento('div', 'bloco_acoes');
    const btnNovaTarefa = criarBotaoIcone('+', `Nova atividade em ${coluna.nome}`);
    btnNovaTarefa.classList.add('btn_nova_tarefa');
    const btnExcluir = criarBotaoIcone('✕', `Excluir o bloco ${coluna.nome}`, true);
    btnExcluir.classList.add('btn_excluir_bloco');
    acoes.append(btnNovaTarefa, btnExcluir);
    cabecalho.append(criarElemento('h3', null, coluna.nome), criarElemento('span', 'contador', '0'), acoes);

    const busca = criarElemento('input', 'busca');
    busca.type = 'search';
    busca.placeholder = 'Procurar atividade...';
    busca.setAttribute('aria-label', `Procurar atividade em ${coluna.nome}`);

    const lista = criarElemento('div', 'lista');

    bloco.append(cabecalho, busca, lista);

    // Eventos do bloco
    btnNovaTarefa.addEventListener('click', () => criarTarefa(coluna.id));
    btnExcluir.addEventListener('click', () => excluirBloco(coluna.id));
    busca.addEventListener('input', atualizarBlocos);

    bloco.addEventListener('dragover', evento => {
        evento.preventDefault(); // necessário para permitir soltar aqui
        evento.dataTransfer.dropEffect = 'move';
        bloco.classList.add('arrastando_sobre');
    });
    bloco.addEventListener('dragleave', evento => {
        if (!bloco.contains(evento.relatedTarget)) bloco.classList.remove('arrastando_sobre');
    });
    bloco.addEventListener('drop', evento => {
        evento.preventDefault();
        bloco.classList.remove('arrastando_sobre');
        const id = evento.dataTransfer.getData('text/plain');
        if (id) moverTarefa(id, coluna.id);
    });

    return bloco;
}

// -------------------------------------------------------------
// Montagem dos cartões (tarefas)
// -------------------------------------------------------------
function criarParagrafoRotulo(classe, rotulo, valor) {
    const p = criarElemento('p', classe);
    p.append(criarElemento('strong', null, rotulo), ' ' + valor);
    return p;
}

function criarElementoCartao(tarefa) {
    const caixa = criarElemento('div', 'cards');
    caixa.dataset.id = tarefa.id;
    caixa.dataset.prioridade = tarefa.prioridade || '';
    caixa.draggable = true;

    const card = criarElemento('div', 'card');

    const titulo = criarElemento('p', 'card_title');
    titulo.append(criarElemento('strong', null, tarefa.titulo));

    const descricao = criarElemento('p', 'description', tarefa.descricao || '');

    const rodape = criarElemento('div', 'card_footer');
    rodape.append(
        criarParagrafoRotulo('date', 'Entrega:', dataParaTela(tarefa.dataEntrega)),
        criarParagrafoRotulo('priority', 'Prioridade:', tarefa.prioridade || '-'),
    );

    const acoes = criarElemento('div', 'card_acoes');
    const btnEditar = criarBotaoIcone('✎', 'Editar atividade');
    const btnExcluir = criarBotaoIcone('✕', 'Excluir atividade', true);
    acoes.append(btnEditar, btnExcluir);

    card.append(titulo, descricao, rodape);
    caixa.append(card, acoes);

    // Eventos do cartão
    btnEditar.addEventListener('click', () => editarTarefa(tarefa.id));
    btnExcluir.addEventListener('click', () => excluirTarefa(tarefa.id));
    caixa.addEventListener('dblclick', evento => {
        if (!evento.target.closest('button')) editarTarefa(tarefa.id);
    });
    caixa.addEventListener('dragstart', evento => {
        evento.dataTransfer.setData('text/plain', tarefa.id);
        evento.dataTransfer.effectAllowed = 'move';
        caixa.classList.add('arrastando');
    });
    caixa.addEventListener('dragend', () => {
        caixa.classList.remove('arrastando');
        quadro.querySelectorAll('.arrastando_sobre').forEach(b => b.classList.remove('arrastando_sobre'));
    });

    return caixa;
}

// Coloca o cartão na tela (ou substitui o que já existe com o mesmo id)
function mostrarTarefa(tarefa) {
    tarefas.set(tarefa.id, tarefa);
    const novo = criarElementoCartao(tarefa);
    const atual = cartaoPorId(tarefa.id);

    // Atividade de um bloco que não existe mais vai para o primeiro bloco
    const bloco = blocoPorId(tarefa.colunaId) || quadro.querySelector('.blocos');
    const lista = bloco?.querySelector('.lista');

    if (atual && atual.parentElement === lista) {
        atual.replaceWith(novo);    // continua no mesmo bloco
    } else {
        atual?.remove();            // mudou de bloco (ou é nova)
        lista?.append(novo);
    }
}

function desenharQuadro(listaColunas, listaTarefas) {
    colunas = [...listaColunas].sort((a, b) => a.ordem - b.ordem);
    tarefas.clear();
    quadro.replaceChildren(...colunas.map(criarElementoBloco));
    listaTarefas.forEach(mostrarTarefa);
    atualizarBlocos();
}

// -------------------------------------------------------------
// Ações: carregar
// -------------------------------------------------------------
async function carregarQuadro() {
    try {
        const [listaColunas, listaTarefas] = await Promise.all([
            chamarApi('/colunas'),
            chamarApi('/tarefas'),
        ]);
        desenharQuadro(listaColunas, listaTarefas);
    } catch (erro) {
        console.error('Erro ao carregar o quadro:', erro);
        desenharQuadro(COLUNAS_PADRAO, [TAREFA_EXEMPLO]);
        avisar('Back-end desligado: mostrando um quadro de exemplo. Nada será salvo.', 'erro', 0);
    }
}

// -------------------------------------------------------------
// Ações: tarefas
// -------------------------------------------------------------
// A mesma janela serve para criar e para editar
function preencherFormularioTarefa(tituloJanela, tarefa) {
    const form = dialogoTarefa.querySelector('form');
    dialogoTarefa.querySelector('h2').textContent = tituloJanela;
    form.titulo.value = tarefa.titulo || '';
    form.descricao.value = tarefa.descricao || '';
    form.dataEntrega.value = tarefa.dataEntrega || '';
    form.prioridade.value = PRIORIDADES.includes(tarefa.prioridade) ? tarefa.prioridade : 'Média';

    // Lista de blocos para escolher onde a atividade fica
    form.colunaId.replaceChildren(...colunas.map(c => new Option(c.nome, c.id)));
    form.colunaId.value = colunas.some(c => c.id === tarefa.colunaId) ? tarefa.colunaId : colunas[0]?.id;
}

// Lê a janela e devolve os dados para a API (ou null se o título ficou vazio)
function lerFormularioTarefa() {
    const form = dialogoTarefa.querySelector('form');
    const titulo = form.titulo.value.trim();
    if (!titulo) {
        avisar('O título não pode ficar vazio.', 'erro');
        return null;
    }
    return {
        titulo,
        descricao: form.descricao.value.trim(),
        dataEntrega: form.dataEntrega.value || null,
        prioridade: form.prioridade.value,
        colunaId: form.colunaId.value,
    };
}

// colunaId vem do + de um bloco; pelo botão do topo, começa no primeiro bloco
async function criarTarefa(colunaId) {
    preencherFormularioTarefa('Nova atividade', { prioridade: 'Média', colunaId });
    if (!await abrirDialogo(dialogoTarefa)) return;

    const dados = lerFormularioTarefa();
    if (!dados) return;

    try {
        const nova = await chamarApi('/tarefas', 'POST', dados);
        mostrarTarefa(nova);
        atualizarBlocos();
        cartaoPorId(nova.id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        avisar('Atividade criada.');
    } catch (erro) {
        avisarErro('criar a atividade', erro);
    }
}

async function editarTarefa(id) {
    const tarefa = tarefas.get(id);
    if (!tarefa) return;

    preencherFormularioTarefa('Editar atividade', tarefa);
    if (!await abrirDialogo(dialogoTarefa)) return;

    const dados = lerFormularioTarefa();
    if (!dados) return;

    try {
        const atualizada = await chamarApi(`/tarefas/${encodeURIComponent(id)}`, 'PUT', dados);
        mostrarTarefa(atualizada);
        atualizarBlocos();
        avisar('Atividade salva.');
    } catch (erro) {
        avisarErro('salvar a atividade', erro);
    }
}

async function moverTarefa(id, novaColunaId) {
    const tarefa = tarefas.get(id);
    if (!tarefa || tarefa.colunaId === novaColunaId) return;

    // Move na tela na hora e desfaz se a API der erro
    const cartao = cartaoPorId(id);
    const listaOrigem = cartao.parentElement;
    const proximo = cartao.nextSibling;
    blocoPorId(novaColunaId).querySelector('.lista').append(cartao);
    atualizarBlocos();

    try {
        const atualizada = await chamarApi(`/tarefas/${encodeURIComponent(id)}`, 'PUT', {
            titulo: tarefa.titulo,
            descricao: tarefa.descricao,
            dataEntrega: tarefa.dataEntrega,
            prioridade: tarefa.prioridade,
            colunaId: novaColunaId,
        });
        tarefas.set(id, atualizada);
    } catch (erro) {
        listaOrigem.insertBefore(cartao, proximo);
        atualizarBlocos();
        avisarErro('mover a atividade', erro);
    }
}

async function excluirTarefa(id) {
    const tarefa = tarefas.get(id);
    if (!tarefa) return;
    if (!confirm(`Excluir a atividade "${tarefa.titulo}"?`)) return;

    try {
        await chamarApi(`/tarefas/${encodeURIComponent(id)}`, 'DELETE');
        tarefas.delete(id);
        cartaoPorId(id)?.remove();
        atualizarBlocos();
    } catch (erro) {
        avisarErro('excluir a atividade', erro);
    }
}

// -------------------------------------------------------------
// Ações: blocos
// -------------------------------------------------------------
async function criarBloco() {
    const form = dialogoBloco.querySelector('form');
    form.nome.value = '';

    if (!await abrirDialogo(dialogoBloco)) return;

    const nome = form.nome.value.trim();
    if (!nome) {
        avisar('O nome do bloco não pode ficar vazio.', 'erro');
        return;
    }

    const ordem = colunas.reduce((maior, c) => Math.max(maior, c.ordem), 0) + 1;
    try {
        const nova = await chamarApi('/colunas', 'POST', { nome, ordem });
        colunas.push(nova);
        const bloco = criarElementoBloco(nova, colunas.length - 1);
        quadro.append(bloco);
        atualizarBlocos();
        bloco.scrollIntoView({ behavior: 'smooth', inline: 'end', block: 'nearest' });
        avisar(`Bloco "${nova.nome}" criado.`);
    } catch (erro) {
        avisarErro('criar o bloco', erro);
    }
}

async function excluirBloco(colunaId) {
    const bloco = blocoPorId(colunaId);
    const coluna = colunas.find(c => c.id === colunaId);
    if (!bloco || !coluna) return;

    if (bloco.querySelector('.lista').children.length > 0) {
        avisar('Mova ou exclua as atividades deste bloco antes de excluí-lo.', 'erro');
        return;
    }
    if (!confirm(`Excluir o bloco "${coluna.nome}"?`)) return;

    try {
        await chamarApi(`/colunas/${encodeURIComponent(colunaId)}`, 'DELETE');
        colunas = colunas.filter(c => c.id !== colunaId);
        bloco.remove();
    } catch (erro) {
        avisarErro('excluir o bloco', erro);
    }
}

// -------------------------------------------------------------
// Início
// -------------------------------------------------------------
document.getElementById('btn_novo_bloco').addEventListener('click', criarBloco);
document.getElementById('btn_nova_atividade').addEventListener('click', () => criarTarefa());

carregarQuadro();
