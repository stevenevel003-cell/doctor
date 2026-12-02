import { Env, jsonResponse } from "./_shared";

export const onRequestGet: PagesFunction<Env> = async () => {
  return jsonResponse({
    status: "ok",
    service: "Doc AI Nutrition & Health Intelligence Server",
    runtime: "cloudflare-pages",
    timestamp: Date.now(),
  });
};
