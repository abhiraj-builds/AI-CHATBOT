
import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const app = express();

// Allowed frontend URLs
const allowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_URL,
].filter(Boolean);

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
  })
);

app.use(express.json());

// Initialize Gemini
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// Home route
app.get("/", (req, res) => {
  res.send("AI Chatbot Backend is running!");
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

// Chat API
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

// Start local server only
if (process.env.NODE_ENV !== "production") {
  const PORT = process.env.PORT || 3001;

  app.listen(PORT, () => {
    console.log(`Gemini API ready on http://localhost:${PORT}`);
  });
}

// Export Express app for Vercel
export default app;
