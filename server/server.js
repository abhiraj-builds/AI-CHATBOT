import express from "express";
import cors from "cors";
import dotenv from "dotenv";
// import { OpenAI } from "openai/client.js";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();

app.use(cors({
  origin: "http://localhost:5173",
}));

app.use(express.json());

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

// POST /api/chat
app.post("/api/chat", async (req, res) => {
  try {
    const { messages = [] } = req.body || {};

    const systemInstruction = messages
      .filter((msg) => msg.role === "system")
      .map((msg) => msg.content)
      .join("\n");

    const contents = messages
      .filter((msg) => msg.role !== "system")
      .map(({ role, content }) => ({
        role: role === "assistant" ? "model" : "user",
        parts: [{ text: String(content ?? "") }],
      }));

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      ...(systemInstruction && {
        config: { systemInstruction },
      }),
    });

    res.json({
      text: response.text || "(No response generated)",
    });

  } catch (err) {
    console.error("Gemini API Error:", err);

    res.status(err.status || 500).json({
      error: err.message || "Something went wrong",
    });
  }
});

const PORT = process.env.PORT || 3001;

app.listen(PORT, () => {
  console.log(`✅ Gemini API ready on http://localhost:${PORT}`);
});