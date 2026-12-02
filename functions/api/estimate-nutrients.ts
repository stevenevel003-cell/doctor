import {
  Env,
  getCloudflareGeminiClient,
  runNutrientEstimation,
  jsonResponse,
} from "./_shared";

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const body = (await context.request.json().catch(() => ({}))) as {
      input?: unknown;
      imageBase64?: unknown;
    };
    const input = typeof body.input === "string" ? body.input : "";
    const imageBase64 =
      typeof body.imageBase64 === "string" ? body.imageBase64 : undefined;

    if (!input.trim() && !imageBase64) {
      return jsonResponse(
        { error: "Please describe your meal or provide an image." },
        400
      );
    }

    const ai = getCloudflareGeminiClient(context.env);
    const result = await runNutrientEstimation(ai, input, imageBase64);
    return jsonResponse(result, 200);
  } catch (err: unknown) {
    const error = err as { message?: string; status?: number };
    const status =
      error?.status || (error?.message?.includes("missing") ? 500 : 502);
    return jsonResponse(
      { error: error?.message || "Failed to estimate nutrients." },
      status
    );
  }
};
