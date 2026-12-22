// Additional recipes, built from a compact spec so the numbers stay consistent:
//  - ingredient grams are PER SERVING; the batch totals, the costed grocery grams (RECIPE_ITEMS) and the
//    quantities written into the method all come from the same numbers via {ingredient-id} placeholders;
//  - macros are computed from recipeNutrition.ts (approximate USDA-range values) — estimates, not lab values;
//  - diet tags are derived from the ingredients, never hand-typed, so they cannot contradict the list.
//    Wheat-bearing extras (soy sauce etc.) set `gluten: true`; oats count as not-gluten-free because they are
//    usually cross-contaminated unless certified.
//
// Data only. No UI, no React. Imports only types from recipes.ts (no import cycle).

import { PANTRY_BY_ID } from "./pantryLibrary";
import { NUTRITION_PER_100G } from "./recipeNutrition";
import type { Recipe, RecipeDiet, RecipeGoal, RecipeIngredient, RecipeMealType } from "./recipes";

type Item = [id: string, gramsPerServing: number, role?: "core" | "have"];
type Spec = {
  id: string; title: string; mealType: RecipeMealType; timeMin: number; servings: number;
  items: Item[]; extras: [name: string, qty: string][]; steps: string[]; note: string;
  gluten?: boolean; animalExtra?: boolean;
};

const MEAT_FISH = new Set(["chicken-breast", "chicken-thigh", "ground-turkey", "lean-ground-beef", "salmon", "white-fish", "shrimp", "canned-tuna", "canned-salmon", "sardines", "ground-chicken", "bacon", "sirloin-steak", "pork-tenderloin"]);
const DAIRY = new Set(["greek-yogurt", "cottage-cheese", "cheddar", "feta", "parmesan", "milk", "butter"]);
const OTHER_ANIMAL = new Set(["eggs", "honey"]);
const GLUTEN = new Set(["whole-wheat-pasta", "couscous", "farro", "whole-grain-bread", "burger-bun", "seitan", "rolled-oats", "vinaigrette"]);

const SPECS: Spec[] = [
  {
    id: "tikka-chicken-rice-bowl", title: "Tikka-Style Chicken Rice Bowl", mealType: "dinner", timeMin: 35, servings: 1,
    items: [["chicken-breast", 150, "core"], ["greek-yogurt", 60, "core"], ["brown-rice", 70, "core"], ["spinach", 60], ["cherry-tomatoes", 100], ["garlic", 4, "have"]],
    extras: [["Garam masala", "1 tsp"], ["Turmeric", "1/2 tsp"], ["Ground cumin", "1/2 tsp"], ["Lemon juice", "1 tbsp"]],
    steps: [
      "Stir {greek-yogurt} Greek yogurt with the garam masala, turmeric, cumin, lemon juice and minced garlic ({garlic}). Cut {chicken-breast} chicken breast into bite-size pieces, coat in the mix and leave 15 minutes (or longer in the fridge).",
      "Cook {brown-rice} brown rice (dry weight) in plenty of boiling water until tender, about 30 minutes, then drain.",
      "Cook the chicken in a hot non-stick skillet, turning, for 8 to 10 minutes until golden and cooked through (no pink, 74 °C inside).",
      "Add {cherry-tomatoes} cherry tomatoes and {spinach} spinach to the pan for the last 2 minutes until the spinach wilts. Serve over the rice.",
    ],
    note: "A yogurt-and-spice marinade gives the tikka flavour without a jarred sauce, so the score comes from chicken, whole-grain rice and greens.",
  },
  {
    id: "korean-style-chicken-bowl", title: "Spicy Korean-Style Chicken Bowl", mealType: "dinner", timeMin: 35, servings: 1, gluten: true,
    items: [["chicken-thigh", 150, "core"], ["brown-rice", 70, "core"], ["broccoli", 90], ["carrots", 40], ["garlic", 4, "have"]],
    extras: [["Gochujang", "1 tbsp"], ["Soy sauce", "1 tsp"], ["Toasted sesame seeds", "1 tsp"]],
    steps: [
      "Cook {brown-rice} brown rice (dry weight) in boiling water until tender, about 30 minutes, then drain.",
      "Stir the gochujang, soy sauce and minced garlic ({garlic}) with a splash of water. Slice {chicken-thigh} boneless chicken thigh into strips and coat in the sauce.",
      "Cook the chicken in a hot skillet for 8 to 10 minutes, turning, until browned and cooked through (74 °C inside).",
      "Steam or boil {broccoli} broccoli and {carrots} sliced carrot for 4 minutes. Serve over the rice, top with the chicken and sesame seeds.",
    ],
    note: "Gochujang and soy sauce are salty, so they are kept to a spoonful — flavour from the sauce, nutrition from the chicken, rice and vegetables. Gochujang and soy sauce usually contain wheat.",
  },
  {
    id: "dhal-spinach-coconut", title: "Spinach & Coconut Red Lentil Dhal", mealType: "dinner", timeMin: 30, servings: 2,
    items: [["lentils", 80, "core"], ["coconut-milk", 60], ["spinach", 60], ["red-onion", 50], ["cherry-tomatoes", 100], ["garlic", 5, "have"]],
    extras: [["Curry powder", "2 tsp"], ["Ground turmeric", "1/2 tsp"], ["Water", "500 ml"]],
    steps: [
      "Soften {red-onion} chopped red onion and {garlic} garlic in a large pot with a splash of water for 4 minutes. Stir in the curry powder and turmeric for 30 seconds.",
      "Add {lentils} dry red lentils (rinsed), {cherry-tomatoes} halved cherry tomatoes and the water. Bring to a boil, then simmer 18 to 20 minutes until the lentils collapse, stirring now and then.",
      "Stir in {coconut-milk} coconut milk and {spinach} spinach and cook 2 more minutes. Season to taste. Makes 2 servings; keeps 4 days in the fridge.",
    ],
    note: "Lentils carry the protein and fibre; coconut milk is used for creaminess in a modest amount, so saturated fat stays in check.",
  },
  {
    id: "peanut-tofu-noodles", title: "Peanut Tofu Noodles", mealType: "dinner", timeMin: 25, servings: 1, gluten: true,
    items: [["tofu", 150, "core"], ["rice-noodles", 60, "core"], ["natural-peanut-butter", 20], ["broccoli", 90], ["carrots", 40], ["garlic", 4, "have"]],
    extras: [["Soy sauce", "2 tsp"], ["Lime juice", "1 tbsp"], ["Chilli flakes", "pinch"]],
    steps: [
      "Press {tofu} firm tofu between paper towels for 10 minutes, then cut into cubes and pan-fry in a non-stick skillet until golden on all sides, about 8 minutes.",
      "Cook {rice-noodles} dry rice noodles in boiling water as the package says, adding {broccoli} broccoli florets for the last 2 minutes. Drain.",
      "Whisk {natural-peanut-butter} peanut butter with the soy sauce, lime juice, minced garlic ({garlic}) and a splash of hot water until smooth.",
      "Toss the noodles, broccoli, {carrots} julienned carrot and tofu in the sauce. Finish with chilli flakes.",
    ],
    note: "Peanut butter gives the sauce body so you need no sugary bottled peanut sauce. Soy sauce usually contains wheat.",
  },
  {
    id: "lemon-chicken-potatoes", title: "Greek-Style Lemon Chicken & Potatoes", mealType: "dinner", timeMin: 45, servings: 1,
    items: [["chicken-thigh", 150, "core"], ["potato", 200, "core"], ["green-beans", 100], ["olive-oil", 10, "have"], ["garlic", 4, "have"]],
    extras: [["Lemon juice", "2 tbsp"], ["Dried oregano", "1 tsp"]],
    steps: [
      "Heat the oven to 220 °C. Cut {potato} potato into wedges and toss with half the {olive-oil} olive oil, oregano and salt on a baking sheet. Roast 15 minutes.",
      "Toss {chicken-thigh} boneless chicken thigh with the remaining oil, lemon juice and minced garlic ({garlic}). Add to the pan with the potatoes.",
      "Roast another 20 to 25 minutes until the chicken reaches 74 °C inside and the potatoes are golden. Steam {green-beans} green beans for 5 minutes and serve alongside.",
    ],
    note: "Whole-food, one-pan, naturally gluten-free: chicken, potatoes and green beans with olive oil and lemon.",
  },
  {
    id: "turkey-taco-bowl", title: "Turkey Taco Bowl", mealType: "dinner", timeMin: 20, servings: 1,
    items: [["ground-turkey", 120, "core"], ["black-beans", 100, "core"], ["corn", 60], ["mixed-greens", 40], ["avocado", 50], ["cherry-tomatoes", 60]],
    extras: [["Chili powder", "1 tsp"], ["Ground cumin", "1/2 tsp"], ["Lime juice", "1 tbsp"]],
    steps: [
      "Brown {ground-turkey} ground turkey in a skillet over medium-high heat for 6 to 8 minutes, breaking it up, until cooked through (74 °C, no pink). Stir in the chili powder and cumin.",
      "Add {black-beans} drained black beans and {corn} corn and heat through, 2 to 3 minutes.",
      "Build the bowl on {mixed-greens} mixed greens with {cherry-tomatoes} halved cherry tomatoes and {avocado} sliced avocado. Finish with lime juice.",
    ],
    note: "A taco night without the shell or the seasoning packet: lean turkey, beans, corn and avocado, gluten-free.",
  },
  {
    id: "moroccan-chickpea-sweet-potato-stew", title: "Moroccan-Style Chickpea & Sweet Potato Stew", mealType: "dinner", timeMin: 40, servings: 2,
    items: [["chickpeas", 165, "core"], ["sweet-potato", 200, "core"], ["spinach", 60], ["red-onion", 50], ["cherry-tomatoes", 150], ["garlic", 4, "have"]],
    extras: [["Ground cumin", "1 tsp"], ["Ground cinnamon", "1/2 tsp"], ["Paprika", "1 tsp"], ["Water", "250 ml"]],
    steps: [
      "Soften {red-onion} chopped red onion and {garlic} garlic in a large pot with a splash of water for 4 minutes, then stir in the cumin, cinnamon and paprika for 30 seconds.",
      "Add {sweet-potato} diced sweet potato, {cherry-tomatoes} cherry tomatoes and the water. Cover and simmer 15 minutes until the sweet potato is tender.",
      "Stir in {chickpeas} drained chickpeas and {spinach} spinach and simmer 5 minutes more. Makes 2 servings; keeps 4 days.",
    ],
    note: "Plant protein from chickpeas, slow carbs from sweet potato and no added fat beyond the spices — vegan and gluten-free.",
  },
  {
    id: "coconut-shrimp-curry", title: "Coconut Shrimp Curry", mealType: "dinner", timeMin: 25, servings: 1,
    items: [["shrimp", 150, "core"], ["coconut-milk", 80], ["bell-peppers", 150], ["zucchini", 100], ["brown-rice", 60, "core"]],
    extras: [["Thai red curry paste", "1 tbsp"], ["Lime juice", "1 tbsp"]],
    animalExtra: true,
    steps: [
      "Cook {brown-rice} brown rice (dry weight) in boiling water until tender, about 30 minutes, starting it first, then drain.",
      "In a skillet, warm the curry paste for 30 seconds, then add {coconut-milk} coconut milk, {bell-peppers} sliced bell pepper and {zucchini} sliced zucchini. Simmer 6 minutes.",
      "Add {shrimp} peeled shrimp and cook 3 to 4 minutes until pink and curled. Finish with lime juice and serve over the rice.",
    ],
    note: "Shrimp is lean protein; the coconut milk is portioned (80 g) for flavour without turning dinner into a saturated-fat load.",
  },
  {
    id: "sheet-pan-salmon-asparagus", title: "Sheet-Pan Salmon, Asparagus & Potatoes", mealType: "dinner", timeMin: 30, servings: 1,
    items: [["salmon", 150, "core"], ["asparagus", 150], ["potato", 150, "core"], ["olive-oil", 8, "have"], ["garlic", 3, "have"]],
    extras: [["Lemon", "1/2"]],
    steps: [
      "Heat the oven to 220 °C. Cut {potato} potato into small cubes, toss with half the {olive-oil} olive oil and roast 12 minutes.",
      "Add {salmon} salmon fillet and {asparagus} trimmed asparagus to the pan, drizzle with the remaining oil, minced garlic ({garlic}) and a squeeze of lemon.",
      "Roast 10 to 12 minutes more, until the salmon flakes easily and reaches 63 °C inside.",
    ],
    note: "Omega-3 fish, a green vegetable and a whole-food starch on one pan, gluten-free and dairy-free.",
  },
  {
    id: "greek-chicken-quinoa-bowl", title: "Greek Chicken Quinoa Bowl", mealType: "lunch", timeMin: 25, servings: 1,
    items: [["chicken-breast", 150, "core"], ["quinoa", 60, "core"], ["cucumber", 100], ["cherry-tomatoes", 100], ["feta", 30], ["red-onion", 20], ["olive-oil", 8, "have"]],
    extras: [["Dried oregano", "1 tsp"], ["Lemon juice", "1 tbsp"]],
    steps: [
      "Rinse {quinoa} quinoa (dry weight) and simmer in twice its volume of water for 15 minutes; fluff and cool slightly.",
      "Rub {chicken-breast} chicken breast with half the {olive-oil} olive oil and oregano. Cook in a skillet 5 to 6 minutes per side until 74 °C inside, rest 3 minutes, slice.",
      "Toss {cucumber} diced cucumber, {cherry-tomatoes} halved cherry tomatoes, {red-onion} red onion, the rest of the oil and lemon juice. Pile on the quinoa, top with the chicken and crumble over {feta} feta.",
    ],
    note: "Complete protein from chicken plus quinoa, with feta used as a flavour accent rather than the base.",
  },
  {
    id: "mushroom-spinach-frittata", title: "Mushroom, Spinach & Feta Frittata", mealType: "breakfast", timeMin: 20, servings: 2,
    items: [["eggs", 100, "core"], ["mushrooms", 50], ["spinach", 30], ["feta", 15], ["olive-oil", 3, "have"]],
    extras: [["Black pepper", "to taste"]],
    steps: [
      "Heat the oven grill (broil) to high. Warm {olive-oil} olive oil in an oven-safe skillet and cook {mushrooms} sliced mushrooms for 4 minutes until their water cooks off.",
      "Add {spinach} spinach until wilted, then pour in {eggs} of whisked eggs (about 4 eggs) with pepper. Cook on the stove 3 minutes until the edges set.",
      "Scatter {feta} crumbled feta on top and broil 2 to 3 minutes until just set and lightly golden. Cut in half: 2 servings.",
    ],
    note: "Eggs, mushrooms and greens: high-protein, low-carb, gluten-free, and easy to eat cold the next day.",
  },
  {
    id: "spiced-sweet-potato-chickpea-hash", title: "Spiced Sweet Potato & Chickpea Egg Hash", mealType: "breakfast", timeMin: 25, servings: 1,
    items: [["sweet-potato", 150, "core"], ["chickpeas", 120], ["eggs", 100, "core"], ["spinach", 40], ["olive-oil", 8, "have"]],
    extras: [["Smoked paprika", "1 tsp"], ["Ground cumin", "1/2 tsp"]],
    steps: [
      "Dice {sweet-potato} sweet potato small. Fry in {olive-oil} olive oil in a skillet over medium heat, stirring now and then, for 10 minutes until tender and browned.",
      "Add {chickpeas} drained chickpeas, the paprika and cumin and cook 3 minutes. Stir in {spinach} spinach until wilted.",
      "Make two wells, crack in {eggs} of egg (2 eggs), cover and cook 3 to 4 minutes until the whites are set.",
    ],
    note: "A savoury breakfast with fibre from chickpeas and sweet potato and protein from eggs — vegetarian and gluten-free.",
  },
  {
    id: "mango-lassi-smoothie", title: "Mango Lassi Smoothie", mealType: "breakfast", timeMin: 5, servings: 1,
    items: [["mango", 150, "core"], ["greek-yogurt", 150, "core"], ["milk", 100]],
    extras: [["Ground cardamom", "pinch"], ["Ice", "a few cubes"]],
    steps: [
      "Add {mango} mango (fresh or frozen), {greek-yogurt} Greek yogurt, {milk} milk, a pinch of cardamom and the ice to a blender.",
      "Blend until smooth, 30 to 45 seconds, and drink right away.",
    ],
    note: "Fruit sweetness only — no added sugar — with yogurt protein.",
  },
  {
    id: "pumpkin-spice-oats", title: "Pumpkin Spice Oatmeal", mealType: "breakfast", timeMin: 10, servings: 1,
    items: [["rolled-oats", 50, "core"], ["pumpkin-puree", 80], ["milk", 150], ["walnuts", 10], ["pure-maple-syrup", 5]],
    extras: [["Ground cinnamon", "1/2 tsp"], ["Pumpkin pie spice", "1/4 tsp"]],
    steps: [
      "Combine {rolled-oats} rolled oats, {milk} milk and {pumpkin-puree} pumpkin purée (plain, not pie filling) in a small pot with the spices.",
      "Simmer over medium heat for 5 to 6 minutes, stirring, until thick. Stir in the {pure-maple-syrup} maple syrup and top with {walnuts} chopped walnuts.",
    ],
    note: "Pumpkin purée adds fibre and vitamin A for almost no calories; sweetness is limited to a teaspoon of maple.",
  },
  {
    id: "egg-black-bean-breakfast-tacos", title: "Egg & Black Bean Breakfast Tacos", mealType: "breakfast", timeMin: 15, servings: 1,
    items: [["corn-tortillas", 52, "core"], ["eggs", 100, "core"], ["black-beans", 80], ["avocado", 50], ["cherry-tomatoes", 40]],
    extras: [["Hot sauce", "to taste"]],
    steps: [
      "Scramble {eggs} of egg (2 eggs) in a non-stick skillet over medium heat until just set. Warm {black-beans} drained black beans in a small pan.",
      "Warm the corn tortillas ({corn-tortillas} total, 2 small) in a dry skillet for 30 seconds a side.",
      "Fill with the egg, beans, {avocado} sliced avocado and {cherry-tomatoes} diced cherry tomatoes.",
    ],
    note: "Corn tortillas keep it gluten-free; beans and avocado add fibre and healthy fat to the eggs.",
  },
  {
    id: "lentil-mushroom-bolognese", title: "Lentil & Mushroom Bolognese", mealType: "dinner", timeMin: 35, servings: 1,
    items: [["whole-wheat-pasta", 80, "core"], ["lentils", 40, "core"], ["cherry-tomatoes", 200], ["mushrooms", 70], ["carrots", 40], ["red-onion", 40], ["garlic", 4, "have"]],
    extras: [["Dried oregano", "1 tsp"], ["Water", "150 ml"]],
    steps: [
      "Simmer {lentils} dry green or brown lentils (rinsed) in water for 20 to 25 minutes until tender; drain if any water remains.",
      "Meanwhile soften {red-onion} chopped red onion, {carrots} grated carrot, {mushrooms} chopped mushrooms and {garlic} garlic in a skillet for 6 minutes. Add {cherry-tomatoes} halved cherry tomatoes and the oregano and cook 8 minutes until saucy, mashing the tomatoes.",
      "Stir the lentils into the sauce. Boil {whole-wheat-pasta} whole-wheat pasta (dry weight) per package directions, drain and top with the sauce.",
    ],
    note: "Lentils and mushrooms replace the mince for a plant-based sauce with fibre and no jarred sauce sugar. Contains wheat (pasta).",
  },
  {
    id: "pork-apple-cabbage-slaw", title: "Seared Pork Tenderloin with Apple Slaw", mealType: "dinner", timeMin: 30, servings: 1,
    items: [["pork-tenderloin", 150, "core"], ["apple", 80], ["cabbage", 100], ["red-onion", 20], ["olive-oil", 8, "have"]],
    extras: [["Apple cider vinegar", "1 tbsp"], ["Dijon mustard", "1 tsp"]],
    steps: [
      "Slice {pork-tenderloin} pork tenderloin into medallions about 2 cm thick. Sear in a hot skillet with half the {olive-oil} olive oil for 3 to 4 minutes per side until 63 °C inside, then rest 3 minutes.",
      "Shred {cabbage} cabbage, slice {apple} apple into matchsticks and thin {red-onion} red onion. Toss with the remaining oil, vinegar and mustard.",
      "Serve the pork on the slaw.",
    ],
    note: "Lean pork with a crunchy fruit-and-cabbage slaw; gluten-free and dairy-free.",
  },
  {
    id: "turkey-meatball-veg-soup", title: "Turkey Meatball & Vegetable Soup", mealType: "dinner", timeMin: 40, servings: 2,
    items: [["ground-turkey", 100, "core"], ["spinach", 40], ["carrots", 60], ["potato", 100], ["garlic", 4, "have"], ["red-onion", 40]],
    extras: [["Dried parsley", "1 tsp"], ["Water or low-sodium broth", "800 ml"]],
    steps: [
      "Mix {ground-turkey} ground turkey with half the minced garlic and the parsley; roll into small meatballs.",
      "Simmer {carrots} diced carrots, {potato} diced potato, {red-onion} chopped red onion and the rest of the {garlic} garlic in the water or broth for 12 minutes.",
      "Drop in the meatballs and simmer 10 minutes until cooked through (74 °C). Stir in {spinach} spinach for the last 2 minutes. Makes 2 servings; keeps 3 days.",
    ],
    note: "A broth-based soup with lean meatballs and vegetables — filling for the calories. Use low-sodium broth to keep sodium down.",
  },
  {
    id: "teriyaki-style-salmon-rice", title: "Honey-Soy Salmon with Broccoli & Rice", mealType: "dinner", timeMin: 35, servings: 1, gluten: true,
    items: [["salmon", 150, "core"], ["brown-rice", 70, "core"], ["broccoli", 90], ["honey", 6]],
    extras: [["Soy sauce", "2 tsp"], ["Grated ginger", "1 tsp"]],
    steps: [
      "Cook {brown-rice} brown rice (dry weight) in boiling water until tender, about 30 minutes, then drain.",
      "Whisk the {honey} honey with the soy sauce and ginger. Brush over {salmon} salmon fillet.",
      "Cook the salmon in a non-stick skillet, skin side down first, 4 to 5 minutes per side until it reaches 63 °C inside. Steam {broccoli} broccoli for 4 minutes and serve with the rice.",
    ],
    note: "Only a teaspoon-scale glaze instead of bottled teriyaki, which is mostly sugar. Soy sauce usually contains wheat.",
  },
  {
    id: "chana-masala-style-rice", title: "Chana Masala-Style Chickpeas & Rice", mealType: "dinner", timeMin: 35, servings: 1,
    items: [["chickpeas", 165, "core"], ["cherry-tomatoes", 150], ["red-onion", 55], ["garlic", 4, "have"], ["spinach", 40], ["brown-rice", 60, "core"]],
    extras: [["Garam masala", "1 tsp"], ["Ground coriander", "1 tsp"], ["Ground turmeric", "1/4 tsp"]],
    steps: [
      "Cook {brown-rice} brown rice (dry weight) in boiling water until tender, about 30 minutes, then drain.",
      "Soften {red-onion} chopped red onion and {garlic} garlic in a skillet with a splash of water for 4 minutes. Add the spices for 30 seconds.",
      "Add {cherry-tomatoes} cherry tomatoes and cook 6 minutes until they burst, then stir in {chickpeas} drained chickpeas and {spinach} spinach for 4 minutes. Serve over the rice.",
    ],
    note: "A vegan, gluten-free staple: chickpeas for protein and fibre, whole-grain rice, tomato-based sauce.",
  },
  {
    id: "aloo-gobi-style-curry", title: "Cauliflower & Potato Curry", mealType: "dinner", timeMin: 30, servings: 1,
    items: [["cauliflower", 200, "core"], ["potato", 150, "core"], ["peas", 50], ["red-onion", 40], ["garlic", 4, "have"], ["olive-oil", 8, "have"]],
    extras: [["Curry powder", "2 tsp"], ["Ground turmeric", "1/4 tsp"], ["Water", "100 ml"]],
    steps: [
      "Cut {cauliflower} cauliflower into florets and {potato} potato into small cubes. In a large skillet or pot over medium heat, soften {red-onion} chopped red onion and {garlic} garlic in {olive-oil} olive oil for 3 minutes, then stir in the curry powder and turmeric.",
      "Add the potato and the water, cover and simmer 8 minutes. Add the cauliflower and {peas} peas, cover and simmer 8 to 10 minutes more until everything is tender.",
    ],
    note: "Vegetables as the main event; vegan and gluten-free. Add a side of lentils or yogurt for more protein.",
  },
  {
    id: "chicken-peanut-cabbage-salad", title: "Chicken & Peanut Crunch Salad", mealType: "lunch", timeMin: 20, servings: 1,
    items: [["chicken-breast", 120, "core"], ["cabbage", 150], ["carrots", 50], ["natural-peanut-butter", 15], ["cucumber", 50]],
    extras: [["Lime juice", "1 tbsp"], ["Chilli flakes", "pinch"]],
    steps: [
      "Cook {chicken-breast} chicken breast in a skillet 5 to 6 minutes per side until 74 °C inside; rest 3 minutes, then slice.",
      "Whisk {natural-peanut-butter} peanut butter with the lime juice, chilli flakes and a splash of warm water until pourable.",
      "Toss {cabbage} shredded cabbage, {carrots} grated carrot and {cucumber} sliced cucumber with the dressing and top with the chicken.",
    ],
    note: "A crunchy, high-protein lunch that is gluten-free and dairy-free, with a short homemade dressing.",
  },
  {
    id: "egg-drop-veggie-soup", title: "Egg Drop Vegetable Soup", mealType: "lunch", timeMin: 15, servings: 1, gluten: true,
    items: [["eggs", 100, "core"], ["mushrooms", 70], ["spinach", 40], ["carrots", 30], ["garlic", 3, "have"]],
    extras: [["Low-sodium broth or water", "400 ml"], ["Soy sauce", "1 tsp"]],
    steps: [
      "Simmer {carrots} thinly sliced carrot, {mushrooms} sliced mushrooms and {garlic} garlic in the broth for 5 minutes.",
      "Stir the broth in a steady circle and slowly pour in {eggs} of beaten egg (2 eggs) so it forms ribbons. Add {spinach} spinach and the soy sauce and cook 1 minute.",
    ],
    note: "Light, protein-forward and quick. Use low-sodium broth; soy sauce usually contains wheat.",
  },
  {
    id: "tofu-bibimbap-style-bowl", title: "Tofu & Egg Bibimbap-Style Bowl", mealType: "dinner", timeMin: 35, servings: 1, gluten: true,
    items: [["tofu", 150, "core"], ["brown-rice", 70, "core"], ["spinach", 40], ["carrots", 50], ["mushrooms", 50], ["eggs", 50]],
    extras: [["Gochujang", "2 tsp"], ["Soy sauce", "1 tsp"], ["Toasted sesame oil", "1/2 tsp"]],
    steps: [
      "Cook {brown-rice} brown rice (dry weight) in boiling water until tender, about 30 minutes, then drain.",
      "Pan-fry {tofu} cubed firm tofu in a non-stick skillet until golden, about 8 minutes. In the same pan, cook {mushrooms} sliced mushrooms and {carrots} julienned carrot for 4 minutes, and wilt {spinach} spinach for 1 minute.",
      "Fry {eggs} of egg (1 egg) sunny side up. Arrange the rice, tofu and vegetables in a bowl, top with the egg and dress with gochujang, soy sauce and sesame oil.",
    ],
    note: "Rice, tofu, egg and four vegetables in one bowl. Gochujang and soy sauce usually contain wheat.",
  },
  {
    id: "tzatziki-chicken-plate", title: "Chicken & Tzatziki Quinoa Plate", mealType: "lunch", timeMin: 25, servings: 1,
    items: [["chicken-breast", 150, "core"], ["greek-yogurt", 60], ["cucumber", 100], ["cherry-tomatoes", 80], ["quinoa", 50, "core"]],
    extras: [["Garlic clove", "1 small"], ["Lemon juice", "1 tbsp"], ["Fresh dill or mint", "1 tbsp"]],
    steps: [
      "Simmer {quinoa} quinoa (dry weight) in twice its volume of water for 15 minutes, then fluff.",
      "Season {chicken-breast} chicken breast and cook in a skillet 5 to 6 minutes per side until 74 °C inside; rest 3 minutes and slice.",
      "Grate half of {cucumber} cucumber into the {greek-yogurt} yogurt with the garlic, lemon juice and herbs to make tzatziki. Dice the rest of the cucumber with {cherry-tomatoes} cherry tomatoes.",
      "Plate the quinoa, chicken and salad with the tzatziki alongside.",
    ],
    note: "Tzatziki from plain Greek yogurt instead of a bottled dip; gluten-free and high in protein.",
  },
  {
    id: "spiced-cod-sweet-potato-mash", title: "Spiced Cod with Sweet Potato Mash", mealType: "dinner", timeMin: 30, servings: 1,
    items: [["white-fish", 180, "core"], ["sweet-potato", 200, "core"], ["green-beans", 100], ["olive-oil", 5, "have"]],
    extras: [["Smoked paprika", "1 tsp"], ["Lemon", "1/2"]],
    steps: [
      "Peel and cube {sweet-potato} sweet potato, boil 12 to 15 minutes until soft, drain and mash with a little black pepper.",
      "Rub {white-fish} cod or tilapia with the paprika. Cook in a non-stick skillet with the {olive-oil} olive oil for 3 to 4 minutes per side until it flakes easily (63 °C).",
      "Steam {green-beans} green beans for 5 minutes. Serve the fish on the mash with the beans and a squeeze of lemon.",
    ],
    note: "A very lean, low-fat dinner: gluten-free and dairy-free.",
  },
  {
    id: "beef-bean-chili", title: "Beef & Bean Chili", mealType: "dinner", timeMin: 40, servings: 2,
    items: [["lean-ground-beef", 100, "core"], ["black-beans", 150, "core"], ["cherry-tomatoes", 200], ["bell-peppers", 100], ["red-onion", 40], ["garlic", 4, "have"]],
    extras: [["Chili powder", "2 tsp"], ["Ground cumin", "1 tsp"], ["Water", "250 ml"]],
    steps: [
      "Brown {lean-ground-beef} lean ground beef in a large pot, breaking it up, 6 to 8 minutes until cooked through (71 °C). Spoon off excess fat.",
      "Add {red-onion} chopped red onion, {bell-peppers} diced bell pepper and {garlic} garlic and cook 4 minutes. Stir in the chili powder and cumin.",
      "Add {cherry-tomatoes} cherry tomatoes, {black-beans} drained black beans and the water. Simmer 20 minutes, stirring. Makes 2 servings; freezes well.",
    ],
    note: "Beans stretch the beef for more fibre per dollar and per serving; gluten-free and dairy-free.",
  },
  {
    id: "cocoa-almond-date-bites", title: "Cocoa Almond Date Bites", mealType: "snack", timeMin: 10, servings: 4,
    items: [["dates", 15, "core"], ["almonds", 6, "core"], ["cocoa-powder", 2], ["rolled-oats", 5]],
    extras: [["Pinch of sea salt", "1"]],
    steps: [
      "Soak {dates} pitted dates in hot water for 5 minutes if firm, then drain well.",
      "Pulse the dates, {almonds} almonds, {cocoa-powder} cocoa powder, {rolled-oats} rolled oats and the salt in a blender or food processor until a sticky dough forms.",
      "Roll into 8 small balls and chill 15 minutes. Makes 4 servings of 2 bites; keeps 1 week in the fridge.",
    ],
    note: "Sweetness comes from the dates, no added sugar. A treat-sized snack: dates are still concentrated sugar.",
  },
  {
    id: "berry-yogurt-oat-crumble", title: "Berry Yogurt Oat Crumble Cup", mealType: "dessert", timeMin: 15, servings: 1,
    items: [["greek-yogurt", 150, "core"], ["berries", 100, "core"], ["rolled-oats", 20], ["almonds", 10], ["honey", 6]],
    extras: [["Cinnamon", "pinch"]],
    steps: [
      "Toast {rolled-oats} rolled oats and {almonds} chopped almonds in a dry skillet over medium heat for 4 to 5 minutes, stirring, until fragrant. Stir in the cinnamon and {honey} honey and let cool.",
      "Layer {greek-yogurt} Greek yogurt and {berries} berries in a cup and top with the crunchy oat mix.",
    ],
    note: "A dessert-style cup that still delivers protein and fibre, with sweetness limited to a teaspoon of honey.",
  },
];

function fmtG(g: number): string { return `${Math.round(g)} g`; }

function build(spec: Spec): { recipe: Recipe; items: [string, number][] } {
  const items: [string, number][] = spec.items.map(([id, g]) => [id, g * spec.servings]);
  const totals = [0, 0, 0, 0];
  for (const [id, g] of spec.items) {
    const n = NUTRITION_PER_100G[id];
    if (!n) throw new Error(`recipesGlobal: no nutrition data for "${id}" (${spec.id})`);
    for (let i = 0; i < 4; i++) totals[i] += (n[i] * g) / 100;
  }
  const macros = { calories: Math.round(totals[0]), protein: Math.round(totals[1]), carbs: Math.round(totals[2]), fat: Math.round(totals[3]) };

  const ids = spec.items.map(([id]) => id);
  const meat = ids.some((i) => MEAT_FISH.has(i)) || !!spec.animalExtra;
  const dairy = ids.some((i) => DAIRY.has(i));
  const animal = meat || dairy || ids.some((i) => OTHER_ANIMAL.has(i));
  const gluten = !!spec.gluten || ids.some((i) => GLUTEN.has(i));
  const diet: RecipeDiet[] = [];
  if (macros.protein >= 25) diet.push("high-protein");
  if (!gluten) diet.push("gluten-free");
  if (!meat) diet.push("vegetarian");
  if (!animal) diet.push("vegan");
  if (!dairy) diet.push("dairy-free");
  if (spec.timeMin <= 15) diet.push("quick");

  const goals: RecipeGoal[] = [];
  if (macros.calories <= 480) goals.push("lean");
  if (macros.calories >= 330 && macros.calories <= 680) goals.push("maintain");
  if (macros.calories >= 520 && macros.protein >= 25) goals.push("build");
  if (!goals.length) goals.push("maintain");

  const ingredients: RecipeIngredient[] = [
    ...spec.items.map(([id, g, role]) => ({
      pantryId: id, name: PANTRY_BY_ID[id]?.name ?? id,
      qty: `${fmtG(g * spec.servings)}${spec.servings > 1 ? ` (${spec.servings} servings)` : ""}`,
      ...(role === "core" ? { core: true } : {}),
    })),
    ...spec.extras.map(([name, qty]) => ({ pantryId: null, name, qty })),
  ];
  const gramsById = Object.fromEntries(items);
  const steps = spec.steps.map((s) => s.replace(/\{([a-z-]+)\}/g, (_, id) => {
    if (gramsById[id] == null) throw new Error(`recipesGlobal: step placeholder {${id}} not an item in ${spec.id}`);
    return fmtG(gramsById[id]);
  }));

  return {
    recipe: { id: spec.id, title: spec.title, mealType: spec.mealType, goals, diet, timeMin: spec.timeMin, servings: spec.servings, ingredients, steps, macros, gorillaNote: spec.note },
    items,
  };
}

const BUILT = SPECS.map(build);
export const GLOBAL_RECIPES: Recipe[] = BUILT.map((b) => b.recipe);
export const GLOBAL_RECIPE_ITEMS: Record<string, [string, number][]> = Object.fromEntries(BUILT.map((b) => [b.recipe.id, b.items]));
