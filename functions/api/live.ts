import { LiveServerMessage, Modality } from "@google/genai/web";
import { Env, getCloudflareGeminiClient } from "./_shared";

export const onRequestGet: PagesFunction<Env> = async (context) => {
  const upgradeHeader = context.request.headers.get("Upgrade");
  if (!upgradeHeader || upgradeHeader.toLowerCase() !== "websocket") {
    return new Response("Expected WebSocket upgrade", { status: 426 });
  }

  const reqUrl = new URL(context.request.url);
  const mode = reqUrl.searchParams.get("mode") === "HEALTH" ? "HEALTH" : "CALORIES";

  const webSocketPair = new WebSocketPair();
  const [client, server] = Object.values(webSocketPair);
  server.accept();

  let ai;
  try {
    ai = getCloudflareGeminiClient(context.env);
  } catch (err: unknown) {
    const error = err as { message?: string };
    server.send(
      JSON.stringify({
        error: error?.message || "Gemini API key is not configured on the server.",
      })
    );
    server.close(1011, "Missing API key");
    return new Response(null, { status: 101, webSocket: client });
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
        try {
          if (msg.serverContent?.inputTranscription?.text) {
            server.send(
              JSON.stringify({
                inputTranscript: msg.serverContent.inputTranscription.text,
              })
            );
          }
          if (msg.serverContent?.outputTranscription?.text) {
            server.send(
              JSON.stringify({
                outputTranscript: msg.serverContent.outputTranscription.text,
              })
            );
          }

          for (const part of msg.serverContent?.modelTurn?.parts ?? []) {
            if (part.inlineData?.data) {
              server.send(JSON.stringify({ audio: part.inlineData.data }));
            }
          }

          if (msg.serverContent?.interrupted) {
            server.send(JSON.stringify({ interrupted: true }));
          }
        } catch {
          // Socket may already be closed
        }
      },
      onclose: () => {
        try {
          server.close(1000, "Session closed");
        } catch {
          // Ignore
        }
      },
      onerror: (e: unknown) => {
        const error = e as { message?: string };
        try {
          server.send(
            JSON.stringify({
              error:
                error?.message ||
                "Live audio session disconnected. You can retry or use text/camera.",
            })
          );
        } catch {
          // Ignore
        }
      },
    },
  });

  sessionPromise.catch((err: unknown) => {
    const error = err as { message?: string };
    try {
      server.send(
        JSON.stringify({
          error: error?.message || "Failed to connect live audio session.",
        })
      );
      server.close(1011, "Live session connection failed");
    } catch {
      // Ignore
    }
  });

  server.addEventListener("message", (event) => {
    context.waitUntil(
      (async () => {
        try {
          const parsed = JSON.parse(String(event.data));
          const session = await sessionPromise;
          if (parsed.audio) {
            session.sendRealtimeInput({
              audio: { data: parsed.audio, mimeType: "audio/pcm;rate=16000" },
            });
          }
        } catch {
          // Ignore malformed frame
        }
      })()
    );
  });

  server.addEventListener("close", () => {
    context.waitUntil(
      (async () => {
        try {
          const session = await sessionPromise;
          session.close();
        } catch {
          // Ignore
        }
      })()
    );
  });

  return new Response(null, { status: 101, webSocket: client });
};
