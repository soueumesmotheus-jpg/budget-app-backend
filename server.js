import express from 'express';
import cors from 'cors';
import { Resend } from 'resend';

const app = express();
const resend = new Resend('re_V9eUtkbL_NTtwsEc4yu6aQCGRVgcypb7E');

app.use(cors());
app.use(express.json());

const pendingVerifications = new Map();

const generateCode = () => Math.floor(100000 + Math.random() * 900000).toString();

app.post('/api/send-verification', async (req, res) => {
  try {
    const { email, name } = req.body;

    if (!email || !name) {
      return res.status(400).json({ error: 'Email e nome são obrigatórios' });
    }

    const code = generateCode();
    const expiresAt = Date.now() + 15 * 60 * 1000;

    pendingVerifications.set(email, { code, name, expiresAt });

    await resend.emails.send({
      from: 'onboarding@resend.dev',
      to: email,
      subject: '🔐 Código de Verificação - Orçamento App',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto;">
          <h2 style="color: #2563eb;">Bem-vindo ao Orçamento App! 👋</h2>
          <p>Olá ${name},</p>
          <p>Para completar seu cadastro, use o código abaixo:</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
            <p style="font-size: 32px; font-weight: bold; color: #2563eb; letter-spacing: 5px; margin: 0;">
              ${code}
            </p>
          </div>
          <p style="color: #666;">Este código expira em 15 minutos.</p>
          <p style="color: #999; font-size: 12px;">Se você não solicitou este código, ignore este email.</p>
        </div>
      `,
    });

    res.json({ success: true, message: 'Código enviado para o email' });
  } catch (error) {
    console.error('Erro ao enviar email:', error);
    res.status(500).json({ error: 'Erro ao enviar email' });
  }
});

app.post('/api/verify-code', async (req, res) => {
  try {
    const { email, code } = req.body;

    if (!email || !code) {
      return res.status(400).json({ error: 'Email e código são obrigatórios' });
    }

    const verification = pendingVerifications.get(email);

    if (!verification) {
      return res.status(400).json({ error: 'Email não encontrado' });
    }

    if (Date.now() > verification.expiresAt) {
      pendingVerifications.delete(email);
      return res.status(400).json({ error: 'Código expirado' });
    }

    if (verification.code !== code) {
      return res.status(400).json({ error: 'Código incorreto' });
    }

    pendingVerifications.delete(email);
    res.json({ 
      success: true, 
      message: 'Email verificado com sucesso!',
      data: { email, name: verification.name }
    });
  } catch (error) {
    console.error('Erro ao verificar código:', error);
    res.status(500).json({ error: 'Erro ao verificar código' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server rodando em porta ${PORT}`);
  console.log('📧 Verificação por email ativada!');
});
