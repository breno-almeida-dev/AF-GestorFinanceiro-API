import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';

const app = express();

// API aceita JSON
app.use(express.json());

// CORS liberando o Angular na porta 4200
app.use(
  cors({
    origin: 'http://localhost:4200',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
  }),
);

// Conexão MongoDB Atlas – db GestorFinanceiro (nome livre)
mongoose
  .connect(process.env.MONGODB_URI, { dbName: 'GestorFinanceiro' })
  .then(() => console.log('Conectado ao MongoDB'))
  .catch((err) => console.error('Erro na conexão:', err.message));

const lancamentoSchema = new mongoose.Schema(
  {
    tipo: {
      type: String,
      enum: ['receita', 'despesa'],
      required: true,
    },
    categoria: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
    },
    descricao: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
    },
    data: {
      type: Date,
      required: true,
    },
    valor: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { collection: 'Lancamentos', timestamps: true },
);

const Lancamento = mongoose.model('Lancamento', lancamentoSchema, 'Lancamentos');

// ====== ROTAS ======

// Rota inicial
app.get('/', (req, res) => res.json({ msg: 'API Gestor Financeiro rodando' }));

// Criar lançamento
app.post('/lancamentos', async (req, res) => {
  try {
    const lancamento = await Lancamento.create(req.body);
    res.status(201).json(lancamento);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Listar lançamentos
app.get('/lancamentos', async (req, res) => {
  const lancamentos = await Lancamento.find().sort({ data: -1, createdAt: -1 });
  res.json(lancamentos);
});

// Buscar lançamento por ID
app.get('/lancamentos/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const lancamento = await Lancamento.findById(req.params.id);
    if (!lancamento) return res.status(404).json({ error: 'Lançamento não encontrado' });
    res.json(lancamento);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Atualizar parcialmente
app.patch('/lancamentos/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const lancamento = await Lancamento.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true },
    );
    if (!lancamento) return res.status(404).json({ error: 'Lançamento não encontrado' });
    res.json(lancamento);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Delete
app.delete('/lancamentos/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: 'ID inválido' });
    }
    const lancamento = await Lancamento.findByIdAndDelete(req.params.id);
    if (!lancamento) return res.status(404).json({ error: 'Lançamento não encontrado' });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ROTA DE RESUMO (saldo + totais + categorias)
app.get('/resumo', async (req, res) => {
  const lancamentos = await Lancamento.find();

  let totalReceitas = 0;
  let totalDespesas = 0;
  const porCategoria = {};

  lancamentos.forEach((l) => {
    if (l.tipo === 'receita') {
      totalReceitas += l.valor;
    } else if (l.tipo === 'despesa') {
      totalDespesas += l.valor;
    }

    const chave = l.categoria;
    porCategoria[chave] = (porCategoria[chave] || 0) + l.valor;
  });

  const saldo = totalReceitas - totalDespesas;

  res.json({
    totalReceitas,
    totalDespesas,
    saldo,
    porCategoria,
  });
});

// Iniciar servidor
app.listen(process.env.PORT, () =>
  console.log(`Servidor rodando em http://localhost:${process.env.PORT}`),
);
