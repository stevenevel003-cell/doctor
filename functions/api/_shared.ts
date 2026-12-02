import { GoogleGenAI, Type } from "@google/genai/web";

export interface Env {
  GEMINI_API_KEY?: string;
}

export function getCloudflareGeminiClient(env: Env): GoogleGenAI {
  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY environment variable is missing. Configure it in Cloudflare Pages Settings > Environment variables."
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

export async function runHealthAnalysis(
  ai: GoogleGenAI,
  input: string,
  imageBase64?: string
): Promise<unknown> {
  const contents: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [
    {
      text: input
        ? `Clinical symptom analysis query: ${input}`
        : "Analyze this physical manifestation or symptom shown in the image with clinical-educational depth.",
    },
  ];

  if (imageBase64) {
    const cleanBase64 = imageBase64.includes(",")
      ? imageBase64.split(",")[1]
      : imageBase64;
    contents.push({
      inlineData: { mimeType: "image/jpeg", data: cleanBase64 },
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: { parts: contents },
    config: {
      systemInstruction: `You are Doc AI Clinical-Educational Health Intelligence. 
Conduct a thorough, evidence-based symptom and presentation evaluation.
Identify differential likelihoods, exact physiological mechanisms, clinical triage urgency, actionable preventative protocols, and safe next steps.
Return purely valid JSON matching the schema.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          possibleConditions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                likelihood: { type: Type.STRING, enum: ["Low", "Medium", "High"] },
                description: { type: Type.STRING },
                howItOccurs: { type: Type.STRING },
                physiologicalMechanism: { type: Type.STRING },
                differentialDiagnosis: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                recommendedQuestionsForDoctor: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["name", "likelihood", "description", "howItOccurs"],
            },
          },
          triageUrgency: {
            type: Type.STRING,
            enum: ["Routine", "Moderate", "Urgent", "Emergency"],
          },
          howToAvoid: { type: Type.STRING },
          healthAdvice: { type: Type.STRING },
          nutritionalAdvice: { type: Type.STRING },
          whenToSeeDoctor: { type: Type.STRING },
          preventativeProtocols: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          clinicalSummary: { type: Type.STRING },
        },
        required: [
          "possibleConditions",
          "triageUrgency",
          "howToAvoid",
          "healthAdvice",
          "nutritionalAdvice",
          "whenToSeeDoctor",
        ],
      },
    },
  });

  return JSON.parse(response.text || "{}");
}

export async function runNutrientEstimation(
  ai: GoogleGenAI,
  input: string,
  imageBase64?: string
): Promise<unknown> {
  const promptText = input
    ? `Conduct an exact nutritional volumetric breakdown and macronutrient count for: "${input}". Examine the image visually if provided.`
    : "Conduct an exact nutritional volumetric breakdown and macronutrient count for the food items in this meal image.";

  const contents: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [{ text: promptText }];

  if (imageBase64) {
    const cleanBase64 = imageBase64.includes(",")
      ? imageBase64.split(",")[1]
      : imageBase64;
    contents.push({
      inlineData: { mimeType: "image/jpeg", data: cleanBase64 },
    });
  }

  const response = await ai.models.generateContent({
    model: "gemini-3.5-flash-lite",
    contents: { parts: contents },
    config: {
      systemInstruction: `You are Doc AI premier visual nutrition engine. 
Analyze the food image and description with forensic nutritional precision:
1. Identify each distinct food ingredient and estimate volume/weight.
2. Calculate total calories (kcal), protein (g), net carbohydrates (g), and healthy/total fats (g).
3. Determine exact serving size.
4. Output a calibrated confidenceScore (0 to 100).
5. Output a healthScore (1 to 10).
6. Provide key micronutrients (fiber, sugar, sodium) and dietary tags.
7. Provide an itemized breakdown of constituent foods.
Always return purely valid JSON adhering to the provided schema.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          foodName: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          protein: { type: Type.NUMBER },
          carbs: { type: Type.NUMBER },
          fat: { type: Type.NUMBER },
          servingSize: { type: Type.STRING },
          confidenceScore: { type: Type.NUMBER },
          healthScore: { type: Type.NUMBER },
          dietaryTags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          micronutrients: {
            type: Type.OBJECT,
            properties: {
              fiberG: { type: Type.NUMBER },
              sugarG: { type: Type.NUMBER },
              sodiumMg: { type: Type.NUMBER },
              potassiumMg: { type: Type.NUMBER },
            },
          },
          breakdownItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                portion: { type: Type.STRING },
                calories: { type: Type.NUMBER },
                protein: { type: Type.NUMBER },
              },
              required: ["name", "portion", "calories", "protein"],
            },
          },
        },
        required: ["foodName", "calories", "protein", "carbs", "fat", "servingSize"],
      },
    },
  });

  return JSON.parse(response.text || "{}");
}

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
