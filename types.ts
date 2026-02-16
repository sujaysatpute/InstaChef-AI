
export interface Recipe {
  title: string;
  description: string;
  prepTime: string;
  cookTime: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  dietary: 'Veg' | 'Non-Veg' | 'Vegan';
  cuisine: string;
  ingredients: { item: string; amount: string }[];
  instructions: string[];
  servings: number;
  substitutions: { original: string; replacement: string; reason: string }[];
}

export type ViewMode = 'text' | 'audio' | 'image';
export type InputMode = 'ingredients' | 'dish';

export interface Filters {
  diet: 'All' | 'Veg' | 'Non-Veg' | 'Vegan';
  difficulty: 'All' | 'Easy' | 'Medium' | 'Hard';
  maxTime: number; // in minutes
  cuisine: string;
}

export interface AppState {
  inputMode: InputMode;
  ingredients: string[];
  dishName: string;
  recipe: Recipe | null;
  imageUrl: string | null;
  loading: boolean;
  audioPlaying: boolean;
  error: string | null;
  filters: Filters;
  viewMode: ViewMode;
  isDarkMode: boolean;
  favorites: Recipe[];
  history: string[][];
}
