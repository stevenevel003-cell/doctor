export type Likelihood = "Low" | "Medium" | "High";
export type TriageUrgency = "Routine" | "Moderate" | "Urgent" | "Emergency";

export interface PossibleCondition {
  name: string;
  likelihood: Likelihood;
  description: string;
  howItOccurs: string;
  physiologicalMechanism?: string;
  differentialDiagnosis?: string[];
  recommendedQuestionsForDoctor?: string[];
}

export interface HealthAnalysis {
  possibleConditions: PossibleCondition[];
  triageUrgency: TriageUrgency;
  howToAvoid: string;
  healthAdvice: string;
  nutritionalAdvice: string;
  whenToSeeDoctor: string;
  preventativeProtocols?: string[];
  clinicalSummary?: string;
  recommendedDietaryFocus?: string[];
}

export interface Micronutrients {
  fiberG?: number;
  sugarG?: number;
  sodiumMg?: number;
  potassiumMg?: number;
  calciumMg?: number;
  ironMg?: number;
  vitaminC?: string;
  cholesterolMg?: number;
}

export interface CalorieEstimation {
  foodName: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize: string;
  confidenceScore?: number;
  healthScore?: number; // 1-10 scale
  micronutrients?: Micronutrients;
  dietaryTags?: string[];
  breakdownItems?: {
    name: string;
    portion: string;
    calories: number;
    protein: number;
  }[];
}

export interface FoodLog {
  id: string;
  userId?: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  servingSize?: string;
  confidenceScore?: number;
  healthScore?: number;
  micronutrients?: Micronutrients;
  mealType?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  imageUrl?: string;
  timestamp: number;
}

export interface SavedHealthReport {
  id: string;
  userId?: string;
  input: string;
  imageUrl?: string;
  analysis: HealthAnalysis;
  timestamp: number;
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}

export type Scene = 'HOME' | 'TRACKER' | 'HISTORY' | 'SETTINGS';
export type AppMode = 'HEALTH' | 'CALORIES';
export type Theme = 'light' | 'dark';
export type Language = 'en' | 'es' | 'fr';

export interface NutritionTargets {
  dailyCalorieTarget: number;
  targetProtein: number;
  targetCarbs: number;
  targetFat: number;
}

export interface UserSettings {
  theme: Theme;
  language: Language;
  openAiApiKey?: string;
  elevenLabsApiKey?: string;
  elevenLabsVoiceId?: string;
  autoTtsEnabled?: boolean;
}
