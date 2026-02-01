import 'dotenv/config.js';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenerativeAI } from '@google/generai';

const _filename = fileURLToPath(import.meta.url);
const _dirname = path.dirname(_filename);

const app = express();
const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const GEMINI_MODEL = "gemini-1.5-flash";

app.use(cors());
app.use(express.json());

app.use(express.static(path.join(_dirname, 'public')));

const PORT = 3000;
app.listen(PORT, () => console.log(`server ready on http://localhost:${PORT}`));

app.post('/api/chat', async (req, res) => {
    const { conversation } = req.body;

    try {
        if (!Array.isArray(conversation)) {
            throw new Error('Conversation history must be an array');
        }

        // Get current date and format it in Indonesian
        const currentDate = new Date().toLocaleDateString('id-ID', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
        });
        
        // Define system instruction with current date
        const systemInstruction = `
            Anda adalah asisten AI yang cerdas dan membantu. 
            Tanggal saat ini adalah ${currentDate}. 
            Gunakan informasi ini untuk memberikan jawaban yang relevan dengan waktu.
            Selalu gunakan Bahasa Indonesia untuk menjawab.
        `;

        const model = ai.getGenerativeModel({
            model: GEMINI_MODEL,
            systemInstruction: systemInstruction,
        });

        const chat = model.startChat({
            history: conversation.map(({ role, text }) => ({
                role: role === 'bot' || role === 'model' ? 'model' : 'user', // Normalize role
                parts: [{ text }],
            })),
            generationConfig: {
                maxOutputTokens: 2000,
            },
        });
        
        // Get the last user message to send
        const lastMessage = conversation.pop();
        if (!lastMessage || lastMessage.role !== 'user') {
          throw new Error('The last message in the conversation must be from the user.');
        }

        const result = await chat.sendMessage(lastMessage.text);
        const response = await result.response;
        const text = response.text();

        res.status(200).json({ result: text });

    } catch (e) {
        console.error(e);
        res.status(500).json({ error: e.message });
    }
});