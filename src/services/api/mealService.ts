// TheMealDB API - tamamen ücretsiz, key yok
const BASE_URL = 'https://www.themealdb.com/api/json/v1/1';

export type MealCategory = {
    id: string;
    name: string;
    thumbnail: string;
    description: string;
};

export type Meal = {
    id: string;
    name: string;
    thumbnail: string;
    category: string;
    area: string;
};

// Tüm yemek kategorilerini getir (Beef, Chicken, Dessert, Pasta...)
export async function fetchMealCategories(): Promise<MealCategory[]> {
    try {
        const res = await fetch(`${BASE_URL}/categories.php`);
        const data = await res.json();

        return (data.categories ?? []).map((c: any) => ({
            id: c.idCategory,
            name: c.strCategory,
            thumbnail: c.strCategoryThumb,
            description: c.strCategoryDescription
                ? c.strCategoryDescription.slice(0, 100) + '...'
                : '',
        }));
    } catch (error) {
        console.error('MealDB fetchCategories error:', error);
        return [];
    }
}

// Mutfağa göre yemekler (Turkish, Italian, Japanese...)
export async function fetchMealsByArea(area: string): Promise<Meal[]> {
    try {
        const res = await fetch(`${BASE_URL}/filter.php?a=${encodeURIComponent(area)}`);
        const data = await res.json();

        return (data.meals ?? []).map((m: any) => ({
            id: m.idMeal,
            name: m.strMeal,
            thumbnail: m.strMealThumb,
            category: '',
            area,
        }));
    } catch (error) {
        console.error('MealDB fetchByArea error:', error);
        return [];
    }
}

// Kategoriye göre yemekler (Beef, Chicken, Pasta...)
export async function fetchMealsByCategory(category: string): Promise<Meal[]> {
    try {
        const res = await fetch(`${BASE_URL}/filter.php?c=${encodeURIComponent(category)}`);
        const data = await res.json();

        return (data.meals ?? []).map((m: any) => ({
            id: m.idMeal,
            name: m.strMeal,
            thumbnail: m.strMealThumb,
            category,
            area: '',
        }));
    } catch (error) {
        console.error('MealDB fetchByCategory error:', error);
        return [];
    }
}

// Mutfak bölgeleri (area listesi)
export const MEAL_AREAS = [
    'American',
    'British',
    'Canadian',
    'Chinese',
    'Croatian',
    'Dutch',
    'Egyptian',
    'French',
    'Greek',
    'Indian',
    'Irish',
    'Italian',
    'Jamaican',
    'Japanese',
    'Kenyan',
    'Malaysian',
    'Mexican',
    'Moroccan',
    'Polish',
    'Portuguese',
    'Russian',
    'Spanish',
    'Thai',
    'Tunisian',
    'Turkish',
    'Vietnamese',
] as const;

export type MealArea = (typeof MEAL_AREAS)[number];