import { HealthAnalysis, CalorieEstimation } from "../types";

export interface AIServiceOptions {
  openAiApiKey?: string;
  preferredProvider?: 'gemini' | 'openai';
}

/**
 * Fallback to OpenAI Vision / Chat if explicitly configured by user
 */
const analyzeWithOpenAI = async (
  prompt: string, 
  systemInstruction: string, 
  imageBase64?: string, 
  apiKey?: string
): Promise<any> => {
  const key = apiKey || (process.env.OPENAI_API_KEY as string);
  if (!key) {
    throw new Error("OpenAI API key not configured");
  }

  const messages: any[] = [
    { role: "system", content: systemInstruction }
  ];

  if (imageBase64) {
    messages.push({
      role: "user",
      content: [
        { type: "text", text: prompt },
        { 
          type: "image_url", 
          image_url: { url: `data:image/jpeg;base64,${imageBase64}` } 
        }
      ]
    });
  } else {
    messages.push({ role: "user", content: prompt });
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${key}`
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages,
      response_format: { type: "json_object" },
      temperature: 0.2
    })
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.error?.message || `OpenAI API returned status ${res.status}`);
  }

  const data = await res.json();
  const rawText = data.choices?.[0]?.message?.content || '{}';
  return JSON.parse(rawText);
};

/**
 * Health & Clinical-Educational Symptom Scanner (Server-Side Gemini API)
 */
export const analyzeHealthCondition = async (
  input: string, 
  imageBase64?: string,
  options?: AIServiceOptions
): Promise<HealthAnalysis> => {
  if (options?.preferredProvider === 'openai' && options?.openAiApiKey) {
    try {
      const openAiResult = await analyzeWithOpenAI(
        input || "Exhaustively analyze this visual clinical symptom presentation and provide differential likelihoods.",
        `You are Doc AI Clinical Health Intelligence. Return a strict JSON object with:
        "possibleConditions": array of { "name", "likelihood": "Low"|"Medium"|"High", "description", "howItOccurs", "physiologicalMechanism", "differentialDiagnosis": string[], "recommendedQuestionsForDoctor": string[] },
        "triageUrgency": "Routine"|"Moderate"|"Urgent"|"Emergency",
        "howToAvoid": string,
        "healthAdvice": string,
        "nutritionalAdvice": string,
        "whenToSeeDoctor": string,
        "preventativeProtocols": string[],
        "clinicalSummary": string`,
        imageBase64,
        options.openAiApiKey
      );
      return normalizeHealthResponse(openAiResult);
    } catch (openAiErr) {
      console.warn("OpenAI fallback failed, trying server Gemini endpoint:", openAiErr);
    }
  }

  try {
    const res = await fetch('/api/health-analysis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input, imageBase64 })
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.error || `Health analysis request failed (${res.status}).`);
    }

    return normalizeHealthResponse(data);
  } catch (error: any) {
    console.error("Health Analysis Error:", error);

    // Optional OpenAI fallback only if user explicitly configured a key
    if (options?.openAiApiKey || process.env.OPENAI_API_KEY) {
      try {
        const openAiResult = await analyzeWithOpenAI(
          input || "Exhaustively analyze this visual clinical symptom presentation and provide differential likelihoods.",
          `You are Doc AI Clinical Health Intelligence. Return a strict JSON object with:
          "possibleConditions": array of { "name", "likelihood": "Low"|"Medium"|"High", "description", "howItOccurs", "physiologicalMechanism", "differentialDiagnosis": string[], "recommendedQuestionsForDoctor": string[] },
          "triageUrgency": "Routine"|"Moderate"|"Urgent"|"Emergency",
          "howToAvoid": string,
          "healthAdvice": string,
          "nutritionalAdvice": string,
          "whenToSeeDoctor": string,
          "preventativeProtocols": string[],
          "clinicalSummary": string`,
          imageBase64,
          options?.openAiApiKey
        );
        return normalizeHealthResponse(openAiResult);
      } catch (fallbackErr) {
        console.error("Both server Gemini and OpenAI fallback failed:", fallbackErr);
      }
    }

    throw new Error(error?.message || "Failed to analyze symptoms. Please check connection or refine input.");
  }
};

/**
 * Deep Multimodal Vision Food & Nutrition Estimation (Server-Side Gemini API)
 */
export const estimateNutrients = async (
  input: string, 
  imageBase64?: string,
  options?: AIServiceOptions
): Promise<CalorieEstimation> => {
  if (options?.preferredProvider === 'openai' && options?.openAiApiKey) {
    try {
      const openAiResult = await analyzeWithOpenAI(
        input || "Estimate calories, macros, exact serving size, and breakdown for this food image.",
        `You are Doc AI, the world's most accurate visual nutrition estimation engine.
Return a strict JSON object matching:
{
  "foodName": string,
  "calories": number,
  "protein": number,
  "carbs": number,
  "fat": number,
  "servingSize": string,
  "confidenceScore": number (0-100),
  "healthScore": number (1-10),
  "dietaryTags": string[],
  "micronutrients": {
    "fiberG": number,
    "sugarG": number,
    "sodiumMg": number,
    "potassiumMg": number
  },
  "breakdownItems": [
    { "name": string, "portion": string, "calories": number, "protein": number }
  ]
}`,
        imageBase64,
        options.openAiApiKey
      );
      return normalizeNutrientResponse(openAiResult);
    } catch (err) {
      console.warn("OpenAI nutrient fallback failed, falling back to server Gemini endpoint:", err);
    }
  }

  try {
    const res = await fetch('/api/estimate-nutrients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input, imageBase64 })
    });

    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error(data?.error || `Nutrition analysis request failed (${res.status}).`);
    }

    return normalizeNutrientResponse(data);
  } catch (error: any) {
    console.error("Nutrient Estimation Error:", error);

    if (options?.openAiApiKey || process.env.OPENAI_API_KEY) {
      try {
        const openAiResult = await analyzeWithOpenAI(
          input || "Estimate calories, macros, exact serving size, and breakdown for this food image.",
          `You are Doc AI visual nutrition engine. Return a strict JSON object with foodName, calories, protein, carbs, fat, servingSize, confidenceScore, healthScore, dietaryTags, micronutrients, breakdownItems.`,
          imageBase64,
          options?.openAiApiKey
        );
        return normalizeNutrientResponse(openAiResult);
      } catch (fallbackErr) {
        console.error("Both server Gemini and OpenAI fallback failed for nutrition scan:", fallbackErr);
      }
    }

    throw new Error(error?.message || "Failed to scan meal. Please try again with clear lighting or detail.");
  }
};

/**
 * Normalization helpers to ensure robust UI fallback
 */
function normalizeHealthResponse(data: any): HealthAnalysis {
  return {
    possibleConditions: Array.isArray(data.possibleConditions) ? data.possibleConditions.map((c: any) => ({
      name: c.name || "Observed Presentation",
      likelihood: ["Low", "Medium", "High"].includes(c.likelihood) ? c.likelihood : "Medium",
      description: c.description || "Potential symptom pattern identified.",
      howItOccurs: c.howItOccurs || "Corresponds to typical physiological response.",
      physiologicalMechanism: c.physiologicalMechanism || "Underlying biological cascade or irritation.",
      differentialDiagnosis: Array.isArray(c.differentialDiagnosis) ? c.differentialDiagnosis : [],
      recommendedQuestionsForDoctor: Array.isArray(c.recommendedQuestionsForDoctor) ? c.recommendedQuestionsForDoctor : []
    })) : [
      {
        name: "General Health Observation",
        likelihood: "Medium",
        description: "Further medical evaluation recommended for precise determination.",
        howItOccurs: "Multiple systemic factors can produce similar findings."
      }
    ],
    triageUrgency: ["Routine", "Moderate", "Urgent", "Emergency"].includes(data.triageUrgency) 
      ? data.triageUrgency 
      : "Routine",
    howToAvoid: data.howToAvoid || "Maintain balanced rest, hydration, and monitor changes.",
    healthAdvice: data.healthAdvice || "Track symptom frequency and consult a healthcare professional.",
    nutritionalAdvice: data.nutritionalAdvice || "Focus on anti-inflammatory, nutrient-rich whole foods.",
    whenToSeeDoctor: data.whenToSeeDoctor || "If symptoms persist beyond 48 hours, worsen, or cause acute distress.",
    preventativeProtocols: Array.isArray(data.preventativeProtocols) ? data.preventativeProtocols : [
      "Consistent sleep schedule and stress mitigation",
      "Adequate electrolyte balance and hydration",
      "Regular clinical check-ups"
    ],
    clinicalSummary: data.clinicalSummary || "Holistic educational synthesis of reported symptoms."
  };
}

function normalizeNutrientResponse(data: any): CalorieEstimation {
  return {
    foodName: data.foodName || "Logged Meal",
    calories: Math.round(Number(data.calories) || 350),
    protein: Math.round(Number(data.protein) || 20),
    carbs: Math.round(Number(data.carbs) || 35),
    fat: Math.round(Number(data.fat) || 12),
    servingSize: data.servingSize || "1 standard portion",
    confidenceScore: Math.min(Math.max(Math.round(Number(data.confidenceScore) || 88), 10), 99),
    healthScore: Math.min(Math.max(Math.round(Number(data.healthScore) || 8), 1), 10),
    dietaryTags: Array.isArray(data.dietaryTags) && data.dietaryTags.length > 0 
      ? data.dietaryTags 
      : ["Whole Food", "Balanced"],
    micronutrients: {
      fiberG: Number(data.micronutrients?.fiberG) || 4,
      sugarG: Number(data.micronutrients?.sugarG) || 5,
      sodiumMg: Number(data.micronutrients?.sodiumMg) || 320,
      potassiumMg: Number(data.micronutrients?.potassiumMg) || 450
    },
    breakdownItems: Array.isArray(data.breakdownItems) ? data.breakdownItems : []
  };
}
