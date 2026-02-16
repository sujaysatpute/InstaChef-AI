
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ChefHat, Utensils, Clock, Users, Flame, Volume2, Plus, X, RefreshCw, Sparkles, Camera,
  Mic, Heart, History, Settings, Moon, Sun, ChevronRight, BookOpen, Layers, Image as ImageIcon,
  CheckCircle2, Search, Filter, Soup
} from 'lucide-react';
import { Recipe, AppState, Filters, ViewMode, InputMode } from './types';
import { RecipeService } from './services/geminiService';

const recipeService = new RecipeService();

const PANTRY_SUGGESTIONS = ["Eggs", "Flour", "Milk", "Onion", "Garlic", "Tomato", "Pasta", "Chicken", "Rice", "Butter"];

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(() => {
    const savedFavs = localStorage.getItem('instachef_favorites');
    const savedHist = localStorage.getItem('instachef_history');
    return {
      inputMode: 'ingredients',
      ingredients: [],
      dishName: '',
      recipe: null,
      imageUrl: null,
      loading: false,
      audioPlaying: false,
      error: null,
      filters: {
        diet: 'All',
        difficulty: 'All',
        maxTime: 60,
        cuisine: '',
      },
      viewMode: 'text',
      isDarkMode: window.matchMedia('(prefers-color-scheme: dark)').matches,
      favorites: savedFavs ? JSON.parse(savedFavs) : [],
      history: savedHist ? JSON.parse(savedHist) : [],
    };
  });

  const [inputVal, setInputVal] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (state.isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [state.isDarkMode]);

  useEffect(() => {
    localStorage.setItem('instachef_favorites', JSON.stringify(state.favorites));
    localStorage.setItem('instachef_history', JSON.stringify(state.history));
  }, [state.favorites, state.history]);

  const addIngredient = (val: string) => {
    const trimmed = val.trim();
    if (trimmed && !state.ingredients.includes(trimmed)) {
      setState(prev => ({ ...prev, ingredients: [...prev.ingredients, trimmed] }));
      setInputVal('');
    }
  };

  const removeIngredient = (ingredient: string) => {
    setState(prev => ({ ...prev, ingredients: prev.ingredients.filter(i => i !== ingredient) }));
  };

  const handleVoiceInput = () => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitRecognition;
    if (!Recognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }
    const recognition = new Recognition();
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (state.inputMode === 'dish') {
        setState(prev => ({ ...prev, dishName: transcript }));
        setInputVal(transcript);
      } else {
        const items = transcript.split(/\s+and\s+|,/).map((s: string) => s.trim());
        items.forEach((item: string) => addIngredient(item));
      }
    };
    recognition.start();
  };

  const generateRecipe = async () => {
    if (state.inputMode === 'ingredients' && state.ingredients.length === 0) {
      setState(prev => ({ ...prev, error: "Tell us what's in your kitchen first!" }));
      return;
    }
    if (state.inputMode === 'dish' && !state.dishName.trim()) {
      setState(prev => ({ ...prev, error: "Enter the dish name first!" }));
      return;
    }

    setState(prev => ({ 
      ...prev, 
      loading: true, 
      error: null, 
      recipe: null, 
      imageUrl: null, 
      viewMode: 'text',
      history: state.inputMode === 'ingredients' ? [state.ingredients, ...prev.history].slice(0, 10) : prev.history
    }));
    
    try {
      const recipe = await recipeService.generateRecipe(
        state.inputMode === 'ingredients' ? state.ingredients : [], 
        state.filters,
        state.inputMode === 'dish' ? state.dishName : undefined
      );
      setState(prev => ({ ...prev, recipe }));

      try {
        const imageUrl = await recipeService.generateRecipeImage(recipe.title);
        setState(prev => ({ ...prev, imageUrl }));
      } catch (e) { console.error("Img error", e); }
      
      setState(prev => ({ ...prev, loading: false }));
    } catch (err: any) {
      setState(prev => ({ ...prev, loading: false, error: "Cooking failed. Check your input!" }));
    }
  };

  const toggleFavorite = (recipe: Recipe) => {
    setState(prev => {
      const isFav = prev.favorites.some(f => f.title === recipe.title);
      return {
        ...prev,
        favorites: isFav 
          ? prev.favorites.filter(f => f.title !== recipe.title) 
          : [...prev.favorites, recipe]
      };
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-neutral-950 transition-colors">
      {/* Premium Header */}
      <header className="glass border-b border-neutral-200 dark:border-neutral-800 sticky top-0 z-50 px-6 py-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="bg-gradient-to-tr from-orange-500 to-amber-400 p-2.5 rounded-2xl text-white shadow-lg shadow-orange-500/20">
              <ChefHat size={28} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-neutral-900 dark:text-white tracking-tighter">
                INSTACHEF <span className="text-orange-500">AI</span>
              </h1>
              <p className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Smart Kitchen Assistant</p>
            </div>
          </motion.div>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => setState(prev => ({ ...prev, isDarkMode: !prev.isDarkMode }))}
              className="p-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400 transition-colors"
            >
              {state.isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </button>
            <button 
              onClick={() => setState(prev => ({ ...prev, ingredients: [], dishName: '', recipe: null, imageUrl: null }))}
              className="p-2.5 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-500 dark:text-neutral-400 transition-colors"
            >
              <RefreshCw size={20} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        
        {/* Left Column: Inputs & Logic */}
        <div className="lg:col-span-4 space-y-8">
          <motion.div 
            layout
            className="bg-white dark:bg-neutral-900 p-8 rounded-3xl shadow-xl shadow-neutral-200/50 dark:shadow-none border border-neutral-100 dark:border-neutral-800"
          >
            {/* Input Mode Switcher */}
            <div className="flex bg-neutral-100 dark:bg-neutral-800/50 p-1 rounded-xl mb-8">
              {(['ingredients', 'dish'] as InputMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    setState(prev => ({ ...prev, inputMode: mode, error: null }));
                    setInputVal(mode === 'dish' ? state.dishName : '');
                  }}
                  className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${state.inputMode === mode ? 'bg-white dark:bg-neutral-700 text-orange-500 shadow-sm' : 'text-neutral-400 hover:text-neutral-600'}`}
                >
                  {mode === 'ingredients' ? 'The Ingredients' : 'The Dish'}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold flex items-center gap-2">
                {state.inputMode === 'ingredients' ? <Search className="text-orange-500" size={22} /> : <Soup className="text-orange-500" size={22} />}
                {state.inputMode === 'ingredients' ? 'The Ingredients' : 'The Dish Name'}
              </h2>
              <button 
                onClick={() => setShowFilters(!showFilters)}
                className={`p-2 rounded-lg transition-colors ${showFilters ? 'bg-orange-100 text-orange-600' : 'text-neutral-400 hover:bg-neutral-50'}`}
              >
                <Filter size={18} />
              </button>
            </div>

            <AnimatePresence>
              {showFilters && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="mb-6 space-y-4 overflow-hidden border-b border-neutral-100 dark:border-neutral-800 pb-6"
                >
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase text-neutral-400">Dietary</label>
                      <select 
                        value={state.filters.diet}
                        onChange={(e) => setState(prev => ({ ...prev, filters: { ...prev.filters, diet: e.target.value as any } }))}
                        className="w-full bg-slate-50 dark:bg-neutral-800 border-none rounded-lg p-2 text-sm focus:ring-2 ring-orange-500/20 outline-none"
                      >
                        <option>All</option>
                        <option>Veg</option>
                        <option>Non-Veg</option>
                        <option>Vegan</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold uppercase text-neutral-400">Cuisine</label>
                      <input 
                        placeholder="e.g. Italian"
                        value={state.filters.cuisine}
                        onChange={(e) => setState(prev => ({ ...prev, filters: { ...prev.filters, cuisine: e.target.value } }))}
                        className="w-full bg-slate-50 dark:bg-neutral-800 border-none rounded-lg p-2 text-sm focus:ring-2 ring-orange-500/20 outline-none"
                      />
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <form onSubmit={(e) => { 
              e.preventDefault(); 
              if (state.inputMode === 'ingredients') addIngredient(inputVal); 
              else generateRecipe();
            }} className="relative mb-6">
              <input 
                value={inputVal}
                onChange={(e) => {
                  setInputVal(e.target.value);
                  if (state.inputMode === 'dish') setState(prev => ({ ...prev, dishName: e.target.value }));
                }}
                placeholder={state.inputMode === 'ingredients' ? "What do you have?" : "Enter the dish name"} 
                className="w-full bg-slate-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-2xl py-4 pl-5 pr-24 focus:ring-4 ring-orange-500/10 outline-none transition-all placeholder:text-neutral-400"
              />
              <div className="absolute right-2 top-2 bottom-2 flex gap-1">
                <button 
                  type="button"
                  onClick={handleVoiceInput}
                  className={`aspect-square px-3 rounded-xl flex items-center justify-center transition-all ${isListening ? 'bg-red-500 text-white animate-pulse' : 'bg-neutral-100 dark:bg-neutral-700 text-neutral-500 hover:text-orange-500'}`}
                >
                  <Mic size={18} />
                </button>
                {state.inputMode === 'ingredients' && (
                  <button 
                    type="submit"
                    className="bg-orange-500 text-white px-3 rounded-xl hover:bg-orange-600 transition-colors"
                  >
                    <Plus size={18} />
                  </button>
                )}
              </div>
            </form>

            {state.inputMode === 'ingredients' && (
              <div className="flex flex-wrap gap-2 mb-8">
                <AnimatePresence mode="popLayout">
                  {state.ingredients.map(ing => (
                    <motion.span 
                      key={ing}
                      layout
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 0.8, opacity: 0 }}
                      className="bg-orange-500/10 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 group border border-orange-500/10"
                    >
                      {ing}
                      <button onClick={() => removeIngredient(ing)} className="hover:text-red-500">
                        <X size={14} />
                      </button>
                    </motion.span>
                  ))}
                </AnimatePresence>
              </div>
            )}

            {state.inputMode === 'ingredients' && (
              <div className="space-y-3">
                <p className="text-[10px] font-bold uppercase text-neutral-400 tracking-widest">Pantry Quick Picks</p>
                <div className="flex flex-wrap gap-1.5">
                  {PANTRY_SUGGESTIONS.filter(s => !state.ingredients.includes(s)).slice(0, 6).map(s => (
                    <button 
                      key={s}
                      onClick={() => addIngredient(s)}
                      className="bg-neutral-50 dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-500 dark:text-neutral-400 px-3 py-1.5 rounded-lg text-[10px] font-medium transition-colors"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <motion.button 
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={generateRecipe}
              disabled={state.loading || (state.inputMode === 'ingredients' ? state.ingredients.length === 0 : !state.dishName.trim())}
              className="w-full mt-10 bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 py-5 rounded-2xl font-black text-sm uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-30 disabled:grayscale transition-all shadow-2xl shadow-neutral-400/20 dark:shadow-none"
            >
              {state.loading ? <RefreshCw className="animate-spin" size={18} /> : <Sparkles size={18} />}
              {state.loading ? "Whipping it up..." : "Cook Magic Recipe"}
            </motion.button>
          </motion.div>

          {/* Favorites Snippet */}
          {state.favorites.length > 0 && (
            <div className="bg-white dark:bg-neutral-900 p-6 rounded-3xl border border-neutral-100 dark:border-neutral-800">
              <h3 className="text-sm font-bold flex items-center gap-2 mb-4">
                <Heart size={16} className="text-rose-500 fill-rose-500" /> 
                Saved Favorites
              </h3>
              <div className="space-y-3">
                {state.favorites.slice(0, 3).map((fav, i) => (
                  <button 
                    key={i} 
                    onClick={() => setState(prev => ({ ...prev, recipe: fav }))}
                    className="w-full text-left text-xs text-neutral-500 hover:text-orange-500 flex justify-between items-center group"
                  >
                    {fav.title}
                    <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Results */}
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {state.error && (
               <motion.div 
               key="error"
               initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
               className="mb-8 p-4 bg-red-50 dark:bg-red-500/10 border border-red-100 dark:border-red-500/20 text-red-600 dark:text-red-400 rounded-2xl text-xs font-bold text-center"
             >
               {state.error}
             </motion.div>
            )}

            {!state.recipe && !state.loading ? (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="h-full min-h-[500px] border-2 border-dashed border-neutral-200 dark:border-neutral-800 rounded-[40px] flex flex-col items-center justify-center bg-white/50 dark:bg-neutral-900/30 backdrop-blur-sm"
              >
                <div className="w-24 h-24 bg-neutral-100 dark:bg-neutral-800 rounded-full flex items-center justify-center mb-6 text-neutral-300 dark:text-neutral-700">
                  <Utensils size={40} />
                </div>
                <h3 className="text-2xl font-serif font-bold text-neutral-900 dark:text-white">Ready for your order</h3>
                <p className="text-neutral-400 mt-2 text-center max-w-xs">Input your {state.inputMode} to see the culinary magic unfold.</p>
              </motion.div>
            ) : state.loading ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="space-y-8"
              >
                <div className="h-80 bg-neutral-200 dark:bg-neutral-800 rounded-[40px] animate-pulse" />
                <div className="space-y-4">
                  <div className="h-10 bg-neutral-200 dark:bg-neutral-800 rounded-xl w-2/3 animate-pulse" />
                  <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded-lg w-full animate-pulse" />
                  <div className="h-4 bg-neutral-200 dark:bg-neutral-800 rounded-lg w-5/6 animate-pulse" />
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="recipe"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-neutral-900 rounded-[40px] shadow-2xl dark:shadow-none border border-neutral-100 dark:border-neutral-800 overflow-hidden"
              >
                {/* View Tabs */}
                <div className="flex bg-neutral-100 dark:bg-neutral-800/50 m-4 p-1.5 rounded-2xl">
                  {(['text', 'audio', 'image'] as ViewMode[]).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setState(prev => ({ ...prev, viewMode: mode }))}
                      className={`flex-1 py-2.5 rounded-xl text-xs font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${state.viewMode === mode ? 'bg-white dark:bg-neutral-700 text-orange-500 shadow-sm' : 'text-neutral-400 hover:text-neutral-600'}`}
                    >
                      {mode === 'text' && <BookOpen size={16} />}
                      {mode === 'audio' && <Volume2 size={16} />}
                      {mode === 'image' && <ImageIcon size={16} />}
                      {mode}
                    </button>
                  ))}
                </div>

                <div className="relative">
                  {/* Action Buttons Overlay */}
                  <div className="absolute top-6 right-6 z-10 flex gap-2">
                    <button 
                      onClick={() => toggleFavorite(state.recipe!)}
                      className="w-12 h-12 glass shadow-lg rounded-2xl flex items-center justify-center text-rose-500 hover:scale-110 transition-transform"
                    >
                      <Heart size={20} className={state.favorites.some(f => f.title === state.recipe!.title) ? "fill-rose-500" : ""} />
                    </button>
                  </div>

                  {/* Dynamic Content Views */}
                  <div className="p-8">
                    {state.viewMode === 'image' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="aspect-video w-full rounded-[32px] overflow-hidden bg-neutral-100 dark:bg-neutral-800 relative group">
                        {state.imageUrl ? (
                          <img src={state.imageUrl} alt={state.recipe!.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                        ) : (
                          <div className="h-full flex flex-col items-center justify-center text-neutral-400 italic">
                            <Sparkles className="animate-pulse mb-3" />
                            Rendering Masterpiece...
                          </div>
                        )}
                      </motion.div>
                    )}

                    {state.viewMode === 'audio' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-96 flex flex-col items-center justify-center gap-10">
                        <div className="flex items-end gap-1.5 h-20">
                          {[...Array(12)].map((_, i) => (
                            <motion.div 
                              key={i}
                              animate={{ height: state.audioPlaying ? [20, 80, 20] : 20 }}
                              transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.1 }}
                              className="w-2.5 bg-orange-500 rounded-full"
                            />
                          ))}
                        </div>
                        <div className="text-center">
                          <h4 className="text-xl font-bold mb-2">Recipe Audio Guide</h4>
                          <p className="text-neutral-500 text-sm max-w-xs">Listen to instructions while you prep. Hands-free cooking mode.</p>
                        </div>
                        <button 
                          onClick={async () => {
                            if (!state.recipe) return;
                            setState(prev => ({ ...prev, audioPlaying: true }));
                            await recipeService.speakRecipe(state.recipe);
                            setState(prev => ({ ...prev, audioPlaying: false }));
                          }}
                          disabled={state.audioPlaying}
                          className="w-20 h-20 bg-orange-500 text-white rounded-full flex items-center justify-center shadow-2xl shadow-orange-500/40 hover:scale-110 transition-transform disabled:opacity-50"
                        >
                          <Volume2 size={32} />
                        </button>
                      </motion.div>
                    )}

                    {state.viewMode === 'text' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-12">
                        <header className="max-w-2xl">
                          <div className="flex items-center gap-3 mb-4 text-xs font-bold uppercase tracking-widest text-orange-500 bg-orange-50 dark:bg-orange-500/10 w-fit px-3 py-1 rounded-full border border-orange-500/10">
                            <Layers size={14} /> {state.recipe!.cuisine} • {state.recipe!.difficulty}
                          </div>
                          <h2 className="text-4xl md:text-5xl font-serif font-black text-neutral-900 dark:text-white leading-tight mb-4">{state.recipe!.title}</h2>
                          <p className="text-lg text-neutral-500 italic leading-relaxed">"{state.recipe!.description}"</p>
                        </header>

                        <div className="flex flex-wrap gap-8 border-y border-neutral-100 dark:border-neutral-800 py-8">
                          <div className="flex flex-col"><span className="text-[10px] font-bold uppercase text-neutral-400">Prep</span><span className="font-bold flex items-center gap-1.5"><Clock size={16} />{state.recipe!.prepTime}</span></div>
                          <div className="flex flex-col"><span className="text-[10px] font-bold uppercase text-neutral-400">Cook</span><span className="font-bold flex items-center gap-1.5"><Flame size={16} />{state.recipe!.cookTime}</span></div>
                          <div className="flex flex-col"><span className="text-[10px] font-bold uppercase text-neutral-400">Serves</span><span className="font-bold flex items-center gap-1.5"><Users size={16} />{state.recipe!.servings}</span></div>
                        </div>

                        <div className="grid md:grid-cols-2 gap-16">
                          <div>
                            <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
                              <CheckCircle2 className="text-secondary" size={24} /> 
                              Ingredients
                            </h3>
                            <ul className="space-y-4">
                              {state.recipe!.ingredients.map((ing, idx) => (
                                <li key={idx} className="flex justify-between items-center group">
                                  <span className="text-neutral-700 dark:text-neutral-300 font-medium group-hover:text-orange-500 transition-colors">{ing.item}</span>
                                  <span className="text-xs bg-neutral-100 dark:bg-neutral-800 px-2 py-1 rounded font-bold text-neutral-500">{ing.amount}</span>
                                </li>
                              ))}
                            </ul>

                            {/* Substitutions Section */}
                            <div className="mt-10 p-5 bg-blue-50 dark:bg-blue-500/5 rounded-3xl border border-blue-100 dark:border-blue-500/10">
                              <h4 className="text-xs font-black uppercase text-blue-600 dark:text-blue-400 mb-4 tracking-tighter flex items-center gap-2">
                                <Sparkles size={14} /> Smart Substitutions
                              </h4>
                              <div className="space-y-3">
                                {state.recipe!.substitutions.map((sub, i) => (
                                  <div key={i} className="text-[11px] text-blue-800/70 dark:text-blue-300/60 leading-tight">
                                    <span className="font-bold text-blue-900 dark:text-blue-300">No {sub.original}?</span> Try {sub.replacement}. {sub.reason}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div>
                            <h3 className="text-xl font-bold mb-6 flex items-center gap-3">
                              <ChefHat className="text-orange-500" size={24} /> 
                              The Steps
                            </h3>
                            <div className="space-y-8 relative">
                              {state.recipe!.instructions.map((step, idx) => (
                                <div key={idx} className="flex gap-5 group">
                                  <span className="flex-none w-10 h-10 rounded-2xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 flex items-center justify-center text-sm font-black shadow-lg shadow-neutral-400/20 dark:shadow-none transition-transform group-hover:scale-110">
                                    {idx + 1}
                                  </span>
                                  <p className="text-neutral-700 dark:text-neutral-300 leading-relaxed pt-1.5">{step}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-6 py-12 border-t border-neutral-200 dark:border-neutral-800 mt-20 flex flex-col md:flex-row items-center justify-between gap-6 opacity-40">
        <div className="flex items-center gap-2 grayscale">
          <ChefHat size={20} />
          <p className="text-xs font-black tracking-tighter">INSTACHEF AI</p>
        </div>
        <p className="text-[10px] uppercase font-bold tracking-widest">A Modern Culinary Experiment &copy; {new Date().getFullYear()}</p>
      </footer>
    </div>
  );
};

export default App;
