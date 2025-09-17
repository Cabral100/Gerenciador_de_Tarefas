// server.js

// 1. Importar as bibliotecas necessárias
const express = require('express'); // Para criar o servidor
const fs = require('fs').promises; // Para ler e escrever arquivos de forma assíncrona
const path = require('path'); // Para trabalhar com caminhos de arquivos

// 2. Inicializar o servidor
const app = express();
const PORT = 3000; // A porta em que nosso servidor vai rodar

// 3. Middlewares: Funções que preparam nosso servidor
app.use(express.json()); // Permite que o servidor entenda JSON vindo do front-end
app.use(express.static(__dirname)); // Serve os arquivos estáticos (HTML, CSS, JS da pasta raiz)

// --- Funções Auxiliares para ler e escrever nos arquivos JSON ---
const usuariosFilePath = path.join(__dirname, 'Usuarios.json');
const tarefasFilePath = path.join(__dirname, 'Tarefas.json');

const lerBancoDeDados = async (filePath) => {
    try {
        const data = await fs.readFile(filePath, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        // Se o arquivo não existir ou estiver vazio, retorna um objeto vazio
        return {};
    }
};

const escreverBancoDeDados = async (filePath, data) => {
    await fs.writeFile(filePath, JSON.stringify(data, null, 4), 'utf-8');
};

// --- API: Os "endereços" que o front-end vai chamar ---

// Endpoint para REGISTRAR um novo usuário
app.post('/api/register', async (req, res) => {
    const { username, passwordHash } = req.body;
    
    const usuarios = await lerBancoDeDados(usuariosFilePath);
    if (usuarios[username]) {
        return res.status(400).json({ success: false, message: 'Nome de usuário já existe.' });
    }

    usuarios[username] = { username, passwordHash };
    await escreverBancoDeDados(usuariosFilePath, usuarios);
    
    const tarefas = await lerBancoDeDados(tarefasFilePath);
    tarefas[username] = []; // Cria a lista de tarefas vazia para o novo usuário
    await escreverBancoDeDados(tarefasFilePath, tarefas);

    res.status(201).json({ success: true, message: 'Usuário registrado com sucesso!' });
});

// Endpoint para LOGIN
app.post('/api/login', async (req, res) => {
    const { username, passwordHash } = req.body;
    const usuarios = await lerBancoDeDados(usuariosFilePath);
    
    const user = usuarios[username];
    if (user && user.passwordHash === passwordHash) {
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, message: 'Usuário ou senha inválidos.' });
    }
});

// Endpoint para BUSCAR as tarefas de um usuário
app.get('/api/tasks/:username', async (req, res) => {
    const { username } = req.params;
    const tarefas = await lerBancoDeDados(tarefasFilePath);
    res.json(tarefas[username] || []);
});

// Endpoint para SALVAR as tarefas de um usuário
app.post('/api/tasks/:username', async (req, res) => {
    const { username } = req.params;
    const userTasks = req.body;
    
    const tarefas = await lerBancoDeDados(tarefasFilePath);
    tarefas[username] = userTasks;
    await escreverBancoDeDados(tarefasFilePath, tarefas);
    
    res.json({ success: true, message: 'Tarefas salvas com sucesso!' });
});


// 4. Ligar o servidor
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
    console.log('Agora você pode acessar a aplicação no seu navegador!');
    console.log('Os arquivos Usuarios.json e Tarefas.json serão atualizados automaticamente.');
});