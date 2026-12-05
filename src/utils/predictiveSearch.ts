import { Category, Language, Product } from '../types/ecommerce';

export interface RankedCategorySuggestion {
  category: Category;
  score: number;
}

export interface RankedProductSuggestion {
  product: Product;
  score: number;
  matchedField: 'name' | 'category' | 'sku' | 'keyword' | 'description';
}

export interface PredictiveSearchResult {
  query: string;
  categories: RankedCategorySuggestion[];
  products: RankedProductSuggestion[];
  totalProductMatches: number;
}

export interface HighlightSegment {
  text: string;
  matched: boolean;
}

const normalize = (value?: string | null): string =>
  String(value || '').trim().toLowerCase();

/**
 * Scores how well a candidate string matches a normalized query.
 * Higher score = stronger relevance (prefix > word start > substring).
 */
function scoreTextMatch(candidateRaw: string | undefined | null, query: string): number {
  const candidate = normalize(candidateRaw);
  if (!candidate || !query) return 0;
  if (candidate === query) return 100;
  if (candidate.startsWith(query)) return 85;
  const words = candidate.split(/[\s\-_/&,()]+/);
  if (words.some(w => w.startsWith(query))) return 70;
  if (candidate.includes(query)) return 50;
  return 0;
}

/**
 * Returns true if a product matches a search query across bilingual names,
 * category names, SKU, SEO keywords, or descriptions.
 */
export function matchesProductSearch(product: Product, rawQuery: string): boolean {
  const query = normalize(rawQuery);
  if (!query) return true;

  const fields = [
    product.name?.en,
    product.name?.bn,
    product.categoryName?.en,
    product.categoryName?.bn,
    product.sku,
    product.metaKeywords,
    product.description?.en,
    product.description?.bn,
  ];

  return fields.some(field => normalize(field).includes(query));
}

/**
 * Computes ranked predictive category and product suggestions for a typed query.
 */
export function getPredictiveSearchResults(params: {
  query: string;
  products: Product[];
  categories: Category[];
  lang: Language;
  maxCategories?: number;
  maxProducts?: number;
}): PredictiveSearchResult {
  const {
    query: rawQuery,
    products,
    categories,
    lang,
    maxCategories = 4,
    maxProducts = 6,
  } = params;

  const query = normalize(rawQuery);
  if (!query) {
    return {
      query: '',
      categories: [],
      products: [],
      totalProductMatches: 0,
    };
  }

  // 1. Score and rank matching categories
  const rankedCategories: RankedCategorySuggestion[] = [];
  for (const category of categories) {
    const primaryScore = scoreTextMatch(category.name?.[lang], query);
    const secondaryScore = scoreTextMatch(
      lang === 'bn' ? category.name?.en : category.name?.bn,
      query
    );
    const slugScore = scoreTextMatch(category.slug?.replace(/-/g, ' '), query);
    const bestScore = Math.max(primaryScore, secondaryScore * 0.95, slugScore * 0.85);

    if (bestScore > 0) {
      rankedCategories.push({ category, score: bestScore });
    }
  }

  rankedCategories.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.category.itemCount || 0) - (a.category.itemCount || 0);
  });

  // 2. Score and rank matching active products
  const rankedProducts: RankedProductSuggestion[] = [];
  for (const product of products) {
    if (product.isDeleted) continue;

    const primaryNameScore = scoreTextMatch(product.name?.[lang], query);
    const secondaryNameScore = scoreTextMatch(
      lang === 'bn' ? product.name?.en : product.name?.bn,
      query
    ) * 0.95;
    const nameScore = Math.max(primaryNameScore, secondaryNameScore);

    const categoryScore = Math.max(
      scoreTextMatch(product.categoryName?.[lang], query),
      scoreTextMatch(lang === 'bn' ? product.categoryName?.en : product.categoryName?.bn, query) * 0.95
    ) * 0.72;

    const skuScore = scoreTextMatch(product.sku, query) * 0.8;
    const keywordScore = scoreTextMatch(product.metaKeywords, query) * 0.65;
    const descScore = Math.max(
      scoreTextMatch(product.description?.[lang], query),
      scoreTextMatch(lang === 'bn' ? product.description?.en : product.description?.bn, query) * 0.9
    ) * 0.4;

    const bestScore = Math.max(nameScore, categoryScore, skuScore, keywordScore, descScore);
    if (bestScore <= 0) continue;

    let matchedField: RankedProductSuggestion['matchedField'] = 'description';
    if (bestScore === nameScore) matchedField = 'name';
    else if (bestScore === skuScore) matchedField = 'sku';
    else if (bestScore === categoryScore) matchedField = 'category';
    else if (bestScore === keywordScore) matchedField = 'keyword';

    // Subtle tie-breaker boost for popular/in-stock items
    const popularityBoost = Math.min(4, (Number(product.salesCount) || 0) / 500);
    const stockBoost = product.stock > 0 ? 1 : 0;

    rankedProducts.push({
      product,
      score: bestScore + popularityBoost + stockBoost,
      matchedField,
    });
  }

  rankedProducts.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return (b.product.salesCount || 0) - (a.product.salesCount || 0);
  });

  return {
    query: rawQuery.trim(),
    categories: rankedCategories.slice(0, maxCategories),
    products: rankedProducts.slice(0, maxProducts),
    totalProductMatches: rankedProducts.length,
  };
}

/**
 * Splits a display label into segments so matched substrings can be highlighted cleanly.
 */
export function splitHighlightSegments(text: string, rawQuery: string): HighlightSegment[] {
  const source = String(text || '');
  const query = rawQuery.trim();
  if (!source || !query) {
    return [{ text: source, matched: false }];
  }

  const lowerSource = source.toLowerCase();
  const lowerQuery = query.toLowerCase();
  const segments: HighlightSegment[] = [];

  let cursor = 0;
  let matchIdx = lowerSource.indexOf(lowerQuery, cursor);

  while (matchIdx !== -1) {
    if (matchIdx > cursor) {
      segments.push({ text: source.slice(cursor, matchIdx), matched: false });
    }
    segments.push({
      text: source.slice(matchIdx, matchIdx + query.length),
      matched: true,
    });
    cursor = matchIdx + query.length;
    matchIdx = lowerSource.indexOf(lowerQuery, cursor);
  }

  if (cursor < source.length) {
    segments.push({ text: source.slice(cursor), matched: false });
  }

  return segments.length > 0 ? segments : [{ text: source, matched: false }];
}
