
document.addEventListener('DOMContentLoaded', () => {

    const pegarElemento = (id) => document.getElementById(id);
    const pegarTodos = (seletor) => document.querySelectorAll(seletor);

    const ui = {
        corpo: document.body,
        containerAutenticacao: pegarElemento('auth-container'),
        containerApp: pegarElemento('app-container'),
        telaLogin: pegarElemento('login-view'),
        telaRegistro: pegarElemento('register-view'),
        linkMostrarRegistro: pegarElemento('show-register'),
        linkMostrarLogin: pegarElemento('show-login'),
        formularioLogin: pegarElemento('login-form'),
        formularioRegistro: pegarElemento('register-form'),
        erroLogin: pegarElemento('login-error'),
        erroRegistro: pegarElemento('register-error'),
        spanUsuarioAtual: pegarElemento('current-user'),
        botaoSair: pegarElemento('logout-btn'),
        formularioAdicionarTarefa: pegarElemento('add-task-form'),
        inputTarefa: pegarElemento('task-input'),
        inputDataTarefa: pegarElemento('task-due-date'),
        inputPrioridadeTarefa: pegarElemento('task-priority'),
        quadroTarefas: pegarElemento('task-board'),
        botoesVisibilidadeSenha: pegarTodos('.password-toggle-icon'),
        sobreposicaoModal: pegarElemento('modal-overlay'),
        modalEditarTarefa: pegarElemento('edit-task-modal'),
        modalConfirmarExclusao: pegarElemento('confirm-delete-modal'),
        formularioEditarTarefa: pegarElemento('edit-task-form'),
        botaoConfirmarExclusao: pegarElemento('confirm-delete-btn'),
        botoesFecharModal: pegarTodos('.close-modal-btn'),
        inputBusca: pegarElemento('search-input'),
        interruptorTema: pegarElemento('theme-toggle'),
    };

    let tarefas = [];
    let usuarioLogado = null;
    let idItemArrastado = null;
    let idTarefaParaModificar = null;
    let ordenacaoAtual = {}; 
    
    
    const gerarHashSenha = (senha) => {
        let hash = 0;
        if (senha.length === 0) return hash;
        for (let i = 0; i < senha.length; i++) {
            const charCode = senha.charCodeAt(i);
            hash = ((hash << 5) - hash) + charCode;
            hash |= 0;
        }
        return `hash_${hash.toString(16)}`;
    };

    
    const carregarTarefasDoUsuario = async () => {
        if (!usuarioLogado) return;
        try {
            const resposta = await fetch(`/api/tasks/${usuarioLogado}`);
            tarefas = await resposta.json();
            renderizarTarefas(); // Re-renderiza a UI com as tarefas carregadas.
        } catch (erro) {
            console.error('Erro ao buscar tarefas:', erro);
            alert('Não foi possível carregar as tarefas.');
        }
    };

   
    const salvarTarefasDoUsuario = async () => {
        if (!usuarioLogado) return;
        try {
            await fetch(`/api/tasks/${usuarioLogado}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(tarefas)
            });
        } catch (erro) {
            console.error('Erro ao salvar tarefas:', erro);
            alert('Não foi possível salvar as tarefas.');
        }
    };



    const tratarRegistro = async (e) => {
        e.preventDefault(); // Impede o recarregamento da página.
        const nomeUsuario = ui.formularioRegistro.username.value.trim().toLowerCase();
        const senha = ui.formularioRegistro.password.value.trim();
        
        if (!nomeUsuario || !senha) {
            ui.erroRegistro.textContent = 'Por favor, preencha todos os campos.';
            return;
        }

        const resposta = await fetch('/api/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: nomeUsuario, passwordHash: gerarHashSenha(senha) })
        });
        const resultado = await resposta.json();

        if (resultado.success) {
            alert('Conta criada com sucesso! Por favor, faça o login.');
            tratarTrocaAutenticacao(false); // Mostra a tela de login.
            ui.formularioRegistro.reset();
        } else {
            ui.erroRegistro.textContent = resultado.message;
        }
    };

    
    const tratarLogin = async (e) => {
        e.preventDefault();

        const nomeUsuario = ui.formularioLogin.username.value.trim().toLowerCase();
        const senha = ui.formularioLogin.password.value.trim();

        const resposta = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username: nomeUsuario, passwordHash: gerarHashSenha(senha) })
        });
        const resultado = await resposta.json();

        if (resultado.success) {
            sessionStorage.setItem('usuarioLogado', nomeUsuario);
            iniciarApp(); 
        } else {
            ui.erroLogin.textContent = 'Usuário ou senha inválidos.';
        }
    };
    
    const tratarLogout = () => { 
        sessionStorage.removeItem('usuarioLogado'); 
        iniciarApp(); 
    };

    // Adiciona uma nova tarefa ao estado e persiste a mudança.
    const tratarAdicionarTarefa = async (e) => {
        e.preventDefault();
        const textoTarefa = ui.inputTarefa.value.trim();
        const prioridade = ui.inputPrioridadeTarefa.value;
        
        if (textoTarefa && prioridade) {
            const novaTarefa = {
                id: Date.now(), 
                texto: textoTarefa,
                descricao: '', 
                status: 'aFazer',
                prioridade: prioridade,
                dataEntrega: ui.inputDataTarefa.value,
            };

            tarefas.unshift(novaTarefa);
            
            renderizarTarefas();
            await salvarTarefasDoUsuario(); 
            
            ui.formularioAdicionarTarefa.reset();
            ui.inputPrioridadeTarefa.value = "";
            ui.inputTarefa.focus(); 
        } else if (!prioridade) {
            alert('Por favor, selecione uma prioridade para a tarefa.');
        }
    };

    // Salva as edições feitas em uma tarefa existente.
    const tratarSalvarEdicaoTarefa = async (e) => {
        e.preventDefault();
        const tarefa = tarefas.find(t => t.id === idTarefaParaModificar);
        if (tarefa) {
            tarefa.texto = pegarElemento('edit-task-text').value.trim();
            tarefa.descricao = pegarElemento('edit-task-description').value.trim();
            tarefa.dataEntrega = pegarElemento('edit-task-due-date').value;
            tarefa.prioridade = pegarElemento('edit-task-priority').value;
            
            renderizarTarefas();
            await salvarTarefasDoUsuario();
            fecharModal();
        }
    };

    const tratarConfirmarExclusao = async () => {
        tarefas = tarefas.filter(t => t.id !== idTarefaParaModificar);
        renderizarTarefas();
        await salvarTarefasDoUsuario();
        fecharModal();
    };
    
    const aplicarTema = (tema) => {
        ui.corpo.classList.toggle('light-theme', tema === 'light');
        ui.interruptorTema.checked = tema !== 'light';
        localStorage.setItem('tema', tema);
    };

    const tratarMudancaTema = () => {
        const novoTema = ui.corpo.classList.contains('light-theme') ? 'dark' : 'light';
        aplicarTema(novoTema);
    };

    // Filtra as tarefas exibidas com base no termo de busca.
    const tratarBusca = () => renderizarTarefas();

    //Controle de ordenacao de tarefas.
    const tratarOrdenacao = (e) => {
        const botao = e.target.closest('.sort-btn');
        if (!botao) return;

        const { sortBy, column } = botao.dataset;
        // Verifica a direção atual ou assume 'desc' como padrão.
        const direcaoAtual = ordenacaoAtual[column]?.dir || 'desc';
        // Inverte a direção.
        const novaDirecao = direcaoAtual === 'asc' ? 'desc' : 'asc';
        
        ordenacaoAtual[column] = { by: sortBy, dir: novaDirecao };
        
        pegarTodos(`.sort-btn[data-column="${column}"]`).forEach(b => b.classList.remove('active'));
        botao.classList.add('active');
        
        renderizarTarefas();
    };

    //Renderizaçao inicial da aplicaçao.
    const iniciarApp = () => {
        usuarioLogado = sessionStorage.getItem('usuarioLogado');
        const estaLogado = !!usuarioLogado;
        
        ui.corpo.classList.toggle('auth-visible', !estaLogado);
        ui.containerAutenticacao.classList.toggle('hidden', estaLogado);
        ui.containerApp.classList.toggle('hidden', !estaLogado);
        
        if (estaLogado) {
            ui.spanUsuarioAtual.textContent = usuarioLogado;
            carregarTarefasDoUsuario();
        } else {
            tarefas = []; 
            renderizarTarefas();
        }
        
        const temaSalvo = localStorage.getItem('tema') || 'dark'; 
        aplicarTema(temaSalvo);
    };

    // Alterna entre as telas de login e registro.
    const tratarTrocaAutenticacao = (mostrarRegistro) => { 
        ui.telaLogin.classList.toggle('hidden', mostrarRegistro); 
        ui.telaRegistro.classList.toggle('hidden', !mostrarRegistro); 
        ui.erroLogin.textContent = ''; 
        ui.erroRegistro.textContent = ''; 
    };
    
    const abrirModal = (elementoModal) => { 
        ui.sobreposicaoModal.classList.remove('hidden'); 
        elementoModal.classList.remove('hidden'); 
    };

    const fecharModal = () => { 
        ui.sobreposicaoModal.classList.add('hidden'); 
        ui.modalEditarTarefa.classList.add('hidden'); 
        ui.modalConfirmarExclusao.classList.add('hidden'); 
        idTarefaParaModificar = null; 
    };

   
    const formatarData = (dataString) => { 
        if (!dataString) return ''; 
        const data = new Date(dataString); 
        return new Intl.DateTimeFormat('pt-BR', { 
            dateStyle: 'short', 
            timeStyle: 'short' 
        }).format(data); 
    };

    
    const alternarVisibilidadeSenha = (e) => { 
        const icone = e.target; 
        const input = icone.closest('.password-wrapper').querySelector('input'); 
        const ehSenha = input.type === 'password'; 
        input.type = ehSenha ? 'text' : 'password'; 
        icone.classList.toggle('ph-eye-slash', !ehSenha); 
        icone.classList.toggle('ph-eye', ehSenha); 
    };

    
    const criarElementoTarefa = (tarefa) => {
        const elemento = document.createElement('li');
        const agora = new Date();
        const dataEntrega = tarefa.dataEntrega ? new Date(tarefa.dataEntrega) : null;
        
        // Lógica para determinar se a tarefa está atrasada ou vence em breve.
        const estaAtrasada = dataEntrega && dataEntrega < agora;
        const diffDias = dataEntrega ? (dataEntrega - agora) / (1000 * 60 * 60 * 24) : null;
        const venceEmBreve = diffDias !== null && diffDias >= 0 && diffDias < 2;

        // Adiciona classes CSS condicionais para estilização.
        elemento.className = `task-item ${tarefa.status === 'concluida' ? 'completed' : ''}`;
        if (estaAtrasada) elemento.classList.add('overdue');
        else if (venceEmBreve) elemento.classList.add('due-soon');
        
        elemento.dataset.id = tarefa.id; 
        elemento.draggable = true; 

        // Mapeia prioridades para classes de ícones.
        const iconesPrioridade = {
            high: 'ph-fill ph-flag-pennant', medium: 'ph-fill ph-flag', low: 'ph-fill ph-flag'
        };

        // Cria partes do HTML condicionalmente.
        const dataHTML = tarefa.dataEntrega ? `<div class="task-due-date ${estaAtrasada ? 'overdue-text' : ''}"><i class="ph ph-calendar"></i><span>${formatarData(tarefa.dataEntrega)}</span></div>` : '';
        const descricaoHTML = tarefa.descricao ? '<i class="ph ph-text-align-left task-description-indicator" title="Esta tarefa tem uma descrição"></i>' : '';
        const botaoArquivarHTML = tarefa.status !== 'arquivada' ? `<button class="archive-btn" title="Arquivar"><i class="ph ph-archive-box"></i></button>` : '';

        elemento.innerHTML = `
            <div class="task-item-header">
                <span class="task-text">${tarefa.texto}</span>
                <i class="priority-flag priority-${tarefa.prioridade} ${iconesPrioridade[tarefa.prioridade]}" title="Prioridade: ${tarefa.prioridade}"></i>
            </div>
            <div class="task-item-footer">
                <div class="task-meta">${dataHTML}${descricaoHTML}</div>
                <div class="task-actions">
                    <button class="edit-btn" title="Editar"><i class="ph ph-pencil-simple"></i></button>
                    ${botaoArquivarHTML}
                    <button class="delete-btn" title="Excluir"><i class="ph ph-trash"></i></button>
                </div>
            </div>`;
        return elemento;
    };

    
    const renderizarTarefas = () => {
        // 1. Limpa todas as listas de tarefas existentes no DOM.
        pegarTodos('.task-list').forEach(lista => lista.innerHTML = '');

        // 2. Filtra as tarefas com base no termo de busca.
        const termoBusca = ui.inputBusca.value.toLowerCase();
        let tarefasFiltradas = termoBusca
            ? tarefas.filter(t => 
                t.texto.toLowerCase().includes(termoBusca) ||
                (t.descricao && t.descricao.toLowerCase().includes(termoBusca))
            )
            : [...tarefas]; // Usa uma cópia do array se não houver busca.

        // 3. Agrupa as tarefas filtradas por status em um novo objeto.
        const tarefasPorStatus = tarefasFiltradas.reduce((acc, t) => {
            if (!acc[t.status]) acc[t.status] = [];
            acc[t.status].push(t);
            return acc;
        }, {});

        
        for (const status in ordenacaoAtual) {
            if (tarefasPorStatus[status]) {
                const { by, dir } = ordenacaoAtual[status];
                const mult = dir === 'asc' ? 1 : -1; 
                
                // Usa o método `sort` do array para ordenar as tarefas.
                tarefasPorStatus[status].sort((a, b) => {
                    if (by === 'priority') {
                        const prioridades = { high: 3, medium: 2, low: 1 };
                        return (prioridades[a.prioridade] - prioridades[b.prioridade]) * mult;
                    }
                    if (by === 'dueDate') {
                        //Datas nulas sempre no final
                        const dataA = a.dataEntrega ? new Date(a.dataEntrega).getTime() : (dir === 'asc' ? Infinity : -Infinity);
                        const dataB = b.dataEntrega ? new Date(b.dataEntrega).getTime() : (dir === 'asc' ? Infinity : -Infinity);
                        return (dataA - dataB) * mult;
                    }
                    return 0;
                });
            }
        }
        
       
        // `mapaStatusParaId` conecta o nome do status no estado (ex: 'aFazer') com o ID do elemento da lista no HTML (ex: 'task-list-todo').
        const mapaStatusParaId = { aFazer: 'task-list-todo', emProgresso: 'task-list-inprogress', bloqueada: 'task-list-blocked', concluida: 'task-list-completed', arquivada: 'task-list-archived' };
        for (const statusId in tarefasPorStatus) {
            const listaEl = pegarElemento(mapaStatusParaId[statusId]);
            if (listaEl) {
                // Para cada tarefa nesse status, cria o elemento HTML e o adiciona à lista.
                tarefasPorStatus[statusId].forEach(tarefa => {
                    listaEl.appendChild(criarElementoTarefa(tarefa));
                });
            }
        }
        
        // Atualiza os contadores de tarefas em cada coluna.
        const contadoresTotais = tarefas.reduce((acc, t) => {
            acc[t.status] = (acc[t.status] || 0) + 1;
            return acc;
        }, {});
        pegarTodos('.task-count').forEach(span => {
            const status = span.id.replace('count-', '').replace('todo', 'aFazer').replace('inprogress', 'emProgresso').replace('completed', 'concluida').replace('blocked', 'bloqueada').replace('archived', 'arquivada');
            span.textContent = contadoresTotais[status] || 0;
        });
    };
    
    //Drag and drop
    const tratarCliqueQuadroTarefas = async (e) => {
        // Encontra o botão mais próximo que foi clicado.
        const botao = e.target.closest('button');
        // Se não for um botão ou for um botão de ordenação, ignora.
        if (!botao || botao.classList.contains('sort-btn')) return; // Ignora botões de ordenação
        
        // Encontra o card de tarefa (`<li>`) pai do elemento clicado.
        const elementoTarefa = e.target.closest('.task-item');
        if (!elementoTarefa) return;
        
        // Pega o ID da tarefa do `dataset` do elemento e a encontra no array de estado.
        idTarefaParaModificar = Number(elementoTarefa.dataset.id);
        const tarefa = tarefas.find(t => t.id === idTarefaParaModificar);
        if (!tarefa) return;
        
        // Verifica qual botão foi clicado e executa a ação correspondente.
        if (botao.classList.contains('edit-btn')) {
            // Preenche o modal de edição com os dados da tarefa.
            pegarElemento('edit-task-text').value = tarefa.texto;
            pegarElemento('edit-task-description').value = tarefa.descricao || '';
            pegarElemento('edit-task-due-date').value = tarefa.dataEntrega;
            pegarElemento('edit-task-priority').value = tarefa.prioridade;
            abrirModal(ui.modalEditarTarefa);
        } else if (botao.classList.contains('delete-btn')) {
            abrirModal(ui.modalConfirmarExclusao);
        } else if (botao.classList.contains('archive-btn')) {
            tarefa.status = 'arquivada';
            renderizarTarefas();
            await salvarTarefasDoUsuario();
        }
    };

    
    const tratarInicioArrasto = (e) => { 
        if (e.target.classList.contains('task-item')) { 
            idItemArrastado = Number(e.target.dataset.id); 
            // Adiciona a classe 'dragging' para feedback visual.
            setTimeout(() => e.target.classList.add('dragging'), 0); 
        } 
    };

    
    const tratarFimArrasto = (e) => { 
        if (e.target.classList.contains('task-item')) { 
            e.target.classList.remove('dragging'); 
            idItemArrastado = null; 
        } 
    };

    //Evento que é acionado quando o item arrastado está sobre uma área invalida.
    const tratarSobreposicaoArrasto = (e) => { 
        e.preventDefault(); 
        const coluna = e.target.closest('.status-column'); 
        if (coluna) { 
            // Adiciona a classe 'drag-over' para feedback visual na coluna alvo.
            pegarTodos('.status-column').forEach(col => col.classList.remove('drag-over')); 
            coluna.classList.add('drag-over'); 
        } 
    };

    
    const tratarSoltar = async (e) => { 
        e.preventDefault(); 
        pegarTodos('.status-column').forEach(col => col.classList.remove('drag-over')); 
        const coluna = e.target.closest('.status-column'); 
        
        if (coluna && idItemArrastado !== null) { 
            // Mapeia o ID da coluna para o status correspondente no estado.
            const mapaStatus = { 'todo': 'aFazer', 'inprogress': 'emProgresso', 'blocked': 'bloqueada', 'completed': 'concluida', 'archived': 'arquivada' }; 
            let novoStatus = mapaStatus[coluna.id.replace('col-', '')];
            
            const tarefa = tarefas.find(t => t.id === idItemArrastado); 
            
            // Se a tarefa foi movida para uma nova coluna, atualiza o estado.
            if (tarefa && tarefa.status !== novoStatus) { 
                tarefa.status = novoStatus; 
                renderizarTarefas(); 
                await salvarTarefasDoUsuario(); 
            } 
        } 
    };

    //Configura todos os ouvintes de eventos da aplicação.
    const configurarOuvintesDeEventos = () => {
        ui.linkMostrarRegistro.addEventListener('click', (e) => { e.preventDefault(); tratarTrocaAutenticacao(true); });
        ui.linkMostrarLogin.addEventListener('click', (e) => { e.preventDefault(); tratarTrocaAutenticacao(false); });
        ui.formularioRegistro.addEventListener('submit', tratarRegistro);
        ui.formularioLogin.addEventListener('submit', tratarLogin);
        ui.botaoSair.addEventListener('click', tratarLogout);
        
        ui.formularioAdicionarTarefa.addEventListener('submit', tratarAdicionarTarefa);
        ui.formularioEditarTarefa.addEventListener('submit', tratarSalvarEdicaoTarefa);
        ui.botaoConfirmarExclusao.addEventListener('click', tratarConfirmarExclusao);
        ui.botoesFecharModal.forEach(btn => btn.addEventListener('click', fecharModal));
        ui.sobreposicaoModal.addEventListener('click', (e) => { if (e.target === ui.sobreposicaoModal) fecharModal(); });
        ui.botoesVisibilidadeSenha.forEach(icone => icone.addEventListener('click', alternarVisibilidadeSenha));
        
        ui.quadroTarefas.addEventListener('click', tratarCliqueQuadroTarefas);
        ui.quadroTarefas.addEventListener('click', tratarOrdenacao); // Também usa delegação
        
        ui.quadroTarefas.addEventListener('dragstart', tratarInicioArrasto);
        ui.quadroTarefas.addEventListener('dragend', tratarFimArrasto);
        ui.quadroTarefas.addEventListener('dragover', tratarSobreposicaoArrasto);
        ui.quadroTarefas.addEventListener('drop', tratarSoltar);
        
        ui.interruptorTema.addEventListener('change', tratarMudancaTema);
        ui.inputBusca.addEventListener('input', tratarBusca);
    };

 
    configurarOuvintesDeEventos();
    iniciarApp();
});