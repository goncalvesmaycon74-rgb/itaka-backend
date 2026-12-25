const express = require('express');
const cors = require('cors');
const axios = require('axios');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 3000;
const MONGO_URI = "mongodb+srv://itaka_user:itaka_pass@cluster0.mongodb.net/itaka?retryWrites=true&w=majority"; 
const MP_ACCESS_TOKEN = "APP_USR-1559966608042856-112420-16047013b33e0548cc0e5cbe1689801a-3874970036";

mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ Banco de Dados Conectado!"))
  .catch(err => console.log("❌ Erro ao conectar no Banco: ", err));

const UserSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true },
  saldo: { type: Number, default: 0 },
  saldoTravado: { type: Number, default: 0 },
  statusCofre: { type: String, default: "aberto" }
});
const User = mongoose.model('User', UserSchema);

app.get('/saldo/:id', async (req, res) => {
  try {
    let user = await User.findOne({ userId: req.params.id });
    if (!user) {
      user = await User.create({ userId: req.params.id, saldo: 0 });
    }
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: "Erro ao buscar saldo" });
  }
});

app.post('/pagamento', async (req, res) => {
  const { userId, valor } = req.body;
  try {
    const payment = await axios.post('https://api.mercadopago.com/v1/payments', {
      transaction_amount: parseFloat(valor),
      description: `Depósito Itaka - ${userId}`,
      payment_method_id: "pix",
      payer: { email: "cliente@email.com" }
    }, {
      headers: { Authorization: `Bearer ${MP_ACCESS_TOKEN}` }
    });
    res.json({
      qr_code: payment.data.point_of_interaction.transaction_data.qr_code,
      qr_code_base64: payment.data.point_of_interaction.transaction_data.qr_code_base64,
      payment_id: payment.data.id
    });
  } catch (e) {
    res.status(500).json({ error: "Erro ao gerar PIX" });
  }
});

app.post('/travar', async (req, res) => {
  const { userId, valor } = req.body;
  try {
    const user = await User.findOne({ userId });
    if (user.saldo < valor) return res.status(400).json({ error: "Saldo insuficiente" });
    user.saldo -= valor;
    user.saldoTravado += valor;
    user.statusCofre = "travado";
    await user.save();
    res.json(user);
  } catch (e) {
    res.status(500).json({ error: "Erro ao travar" });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor rodando na porta ${PORT}`);
});
