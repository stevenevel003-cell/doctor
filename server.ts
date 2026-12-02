import express from "express";
import http from "http";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { WebSocketServer, WebSocket } from "ws";
import { LiveServerMessage, Modality } from "@google/genai";
import { 
  getGeminiClient,
  handleHealthAnalysis,
  handleNutrientEstimation
} from "./server/apiHandlers";

dotenv.config();

const app = express();
const PORT = 3000;

// Parse JSON with generous limit for high-res camera food photos
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "Doc AI Nutrition & Health Intelligence Server", timestamp: Date.now() });
});

// 1. Health Symptom Analysis Endpoint
app.post("/api/health-analysis", async (req, res) => {
  try {
    const { input = "", imageBase64 } = req.body || {};
    if (!String(input).trim() && !imageBase64) {
      return res.status(400).json({ error: "Please provide symptoms or an image to analyze." });
    }
    const result = await handleHealthAnalysis(String(input), imageBase64);
    res.json(result);
  } catch (err: any) {
    console.error("Error in /api/health-analysis:", err);
    const status = err.status || (err.message?.includes("missing") ? 500 : 502);
    res.status(status).json({ 
      error: err.message || "Failed to analyze symptoms." 
    });
  }
});

// 4. Calorie & Macro Estimation Endpoint
app.post("/api/estimate-nutrients", async (req, res) => {
  try {
    const { input = "", imageBase64 } = req.body || {};
    if (!String(input).trim() && !imageBase64) {
      return res.status(400).json({ error: "Please describe your meal or provide an image." });
    }
    const result = await handleNutrientEstimation(String(input), imageBase64);
    res.json(result);
  } catch (err: any) {
    console.error("Error in /api/estimate-nutrients:", err);
    const status = err.status || (err.message?.includes("missing") ? 500 : 502);
    res.status(status).json({ 
      error: err.message || "Failed to estimate nutrients." 
    });
  }
});

// Vite Middleware, Live API WebSocket Bridge & SPA serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Express 5 requires named wildcard '*all'
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  const server = http.createServer(app);

  // Server-side Gemini Live API WebSocket bridge
  const wss = new WebSocketServer({ server, path: "/api/live" });

  wss.on("connection", (clientWs, req) => {
    const reqUrl = new URL(req.url || "/api/live", "http://localhost");
    const mode = reqUrl.searchParams.get("mode") === "HEALTH" ? "HEALTH" : "CALORIES";

    let ai;
    try {
      ai = getGeminiClient();
    } catch (err: any) {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: err.message || "Gemini API key is not configured on the server." }));
        clientWs.close();
      }
      return;
    }

    const systemInstruction =
      mode === "HEALTH"
        ? "You are Doc AI Clinical Health Assistant. Help the user diagnose and evaluate health concerns via voice in a calm, informative, and professional clinical manner."
        : "You are Doc AI nutrition intelligence. Help the user estimate their calories and macronutrients for any meal they mention.";

    const sessionPromise = ai.live.connect({
      model: "gemini-3.8-live",
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Puck" } } },
        systemInstruction,
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      },
      callbacks: {
        onmessage: (msg: LiveServerMessage) => {
          if (clientWs.readyState !== WebSocket.OPEN) return;

          if (msg.serverContent?.inputTranscription?.text) {
            clientWs.send(JSON.stringify({ inputTranscript: msg.serverContent.inputTranscription.text }));
          }
          if (msg.serverContent?.outputTranscription?.text) {
            clientWs.send(JSON.stringify({ outputTranscript: msg.serverContent.outputTranscription.text }));
          }

          for (const part of msg.serverContent?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              clientWs.send(JSON.stringify({ audio: part.inlineData.data }));
            }
          }

          if (msg.serverContent?.interrupted) {
            clientWs.send(JSON.stringify({ interrupted: true }));
          }
        },
        onclose: () => {
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.close();
          }
        },
        onerror: (e: any) => {
          console.error("Live Audio Session Error:", e);
          if (clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({ error: e?.message || "Live audio session disconnected. You can retry or use text/camera." }));
          }
        },
      },
    });

    sessionPromise.catch((err: any) => {
      console.error("Failed to connect Gemini Live session:", err);
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify({ error: err?.message || "Failed to connect live audio session." }));
        clientWs.close();
      }
    });

    clientWs.on("message", async (rawData) => {
      try {
        const parsed = JSON.parse(rawData.toString());
        const session = await sessionPromise;
        if (parsed.audio) {
          session.sendRealtimeInput({
            audio: { data: parsed.audio, mimeType: "audio/pcm;rate=16000" },
          });
        }
      } catch (err) {
        console.error("Error forwarding live audio input:", err);
      }
    });

    clientWs.on("close", async () => {
      try {
        const session = await sessionPromise;
        session.close();
      } catch (_) {}
    });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Doc AI Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
