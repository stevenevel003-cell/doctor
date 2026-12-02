import { onRequestPost as __api_estimate_nutrients_ts_onRequestPost } from "/workspaces/doctor/functions/api/estimate-nutrients.ts"
import { onRequestGet as __api_health_ts_onRequestGet } from "/workspaces/doctor/functions/api/health.ts"
import { onRequestPost as __api_health_analysis_ts_onRequestPost } from "/workspaces/doctor/functions/api/health-analysis.ts"
import { onRequestGet as __api_live_ts_onRequestGet } from "/workspaces/doctor/functions/api/live.ts"

export const routes = [
    {
      routePath: "/api/estimate-nutrients",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_estimate_nutrients_ts_onRequestPost],
    },
  {
      routePath: "/api/health",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_health_ts_onRequestGet],
    },
  {
      routePath: "/api/health-analysis",
      mountPath: "/api",
      method: "POST",
      middlewares: [],
      modules: [__api_health_analysis_ts_onRequestPost],
    },
  {
      routePath: "/api/live",
      mountPath: "/api",
      method: "GET",
      middlewares: [],
      modules: [__api_live_ts_onRequestGet],
    },
  ]