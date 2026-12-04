import { INITIAL_PRODUCTS } from "../data/products.js";

const CATEGORY_ALIASES = new Map([
  ["laptop", "laptop"],
  ["laptops", "laptop"],
  ["notebook", "laptop"],
  ["notebooks", "laptop"],
  ["accessory", "accessories"],
  ["accessories", "accessories"],
  ["peripheral", "accessories"],
  ["peripherals", "accessories"]
]);

/**
 * Normalize free-text strings for deterministic case-insensitive comparisons.
 * @param {string} value
 * @returns {string}
 */
export function normalizeText(value) {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Normalize a category name, handling singular/plural variants.
 * @param {string} category
 * @returns {string}
 */
export function normalizeCategory(category) {
  const normalized = normalizeText(category);
  return CATEGORY_ALIASES.get(normalized) ?? normalized;
}

/**
 * Safely parse numeric RAM capacity in GB from strings such as "16GB" or "8 GB".
 * Returns null for missing or non-numeric values (e.g., accessories without a ram field).
 * @param {unknown} ramValue
 * @returns {number | null}
 */
export function parseRamGB(ramValue) {
  if (typeof ramValue === "number") {
    return Number.isFinite(ramValue) && ramValue > 0 ? ramValue : null;
  }

  if (typeof ramValue !== "string") {
    return null;
  }

  const match = ramValue.trim().match(/^(\d+(?:\.\d+)?)\s*(?:gb)?$/i);
  if (!match) {
    return null;
  }

  const parsed = Number(match[1]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

/**
 * Attach deterministic stock and RAM metadata to a catalogue product.
 * @param {{ id: number, name: string, category: string, price: number, stock: number, ram?: string }} product
 */
function enrichProduct(product) {
  return {
    ...product,
    ramGB: parseRamGB(product.ram),
    inStock: product.stock > 0
  };
}

/**
 * Resolve matching catalogue products by exact normalized name first, then partial match.
 * @param {string} productName
 * @param {readonly Array<any>} catalog
 * @returns {Array<any>}
 */
function findMatchingProducts(productName, catalog) {
  if (typeof productName !== "string" || productName.trim().length === 0) {
    throw new Error("Product name must be a non-empty string.");
  }

  const query = normalizeText(productName);

  const exactMatches = catalog.filter((item) => normalizeText(item.name) === query);
  if (exactMatches.length > 0) {
    return exactMatches.map(enrichProduct);
  }

  const partialMatches = catalog.filter((item) => {
    const itemName = normalizeText(item.name);
    return itemName.includes(query) || query.includes(itemName);
  });

  return partialMatches.map(enrichProduct);
}

/**
 * Search for a product in the internal store catalogue.
 * @param {string} productName
 * @param {readonly Array<any>} [catalog]
 */
export function searchProduct(productName, catalog = INITIAL_PRODUCTS) {
  const matches = findMatchingProducts(productName, catalog);

  if (matches.length === 0) {
    return {
      found: false,
      query: productName.trim(),
      product: null,
      matches: [],
      availableProducts: catalog.map((item) => item.name),
      currency: "INR"
    };
  }

  if (matches.length === 1) {
    return {
      found: true,
      ambiguous: false,
      query: productName.trim(),
      product: matches[0],
      matches,
      currency: "INR"
    };
  }

  return {
    found: true,
    ambiguous: true,
    query: productName.trim(),
    product: null,
    matches,
    currency: "INR"
  };
}

/**
 * Filter internal products deterministically by category, inclusive maxPrice, and optional minRamGB.
 * Out-of-stock items remain visible with `stock` and `inStock` metadata so callers can disclose availability.
 * @param {{ category: string, maxPrice?: number, minRamGB?: number }} criteria
 * @param {readonly Array<any>} [catalog]
 */
export function filterProducts({ category, maxPrice, minRamGB }, catalog = INITIAL_PRODUCTS) {
  if (typeof category !== "string" || category.trim().length === 0) {
    throw new Error("Category must be a non-empty string.");
  }

  if (maxPrice !== undefined && (typeof maxPrice !== "number" || !Number.isFinite(maxPrice) || maxPrice < 0)) {
    throw new Error("maxPrice must be a non-negative finite number.");
  }

  if (minRamGB !== undefined && (typeof minRamGB !== "number" || !Number.isFinite(minRamGB) || minRamGB <= 0)) {
    throw new Error("minRamGB must be a positive finite number.");
  }

  const targetCategory = normalizeCategory(category);

  const matched = catalog
    .filter((item) => normalizeCategory(item.category) === targetCategory)
    .filter((item) => (maxPrice === undefined ? true : item.price <= maxPrice))
    .filter((item) => {
      if (minRamGB === undefined) {
        return true;
      }
      const ramGB = parseRamGB(item.ram);
      return ramGB !== null && ramGB >= minRamGB;
    })
    .map(enrichProduct)
    .sort((a, b) => a.price - b.price || a.id - b.id);

  return {
    category: targetCategory,
    filtersApplied: {
      maxPrice: maxPrice ?? null,
      minRamGB: minRamGB ?? null
    },
    count: matched.length,
    inStockCount: matched.filter((item) => item.inStock).length,
    products: matched,
    currency: "INR"
  };
}

/**
 * Check stock and availability for a product in the internal store catalogue.
 * @param {string} productName
 * @param {readonly Array<any>} [catalog]
 */
export function checkStock(productName, catalog = INITIAL_PRODUCTS) {
  const matches = findMatchingProducts(productName, catalog);

  if (matches.length === 0) {
    return {
      found: false,
      query: productName.trim(),
      inStock: false,
      stock: 0,
      availability: "not_found",
      availableProducts: catalog.map((item) => item.name)
    };
  }

  if (matches.length > 1) {
    return {
      found: true,
      ambiguous: true,
      query: productName.trim(),
      matches: matches.map((item) => ({
        name: item.name,
        stock: item.stock,
        inStock: item.inStock,
        availability: item.inStock ? "in_stock" : "out_of_stock"
      }))
    };
  }

  const product = matches[0];
  return {
    found: true,
    ambiguous: false,
    productName: product.name,
    category: product.category,
    price: product.price,
    stock: product.stock,
    inStock: product.inStock,
    availability: product.inStock ? "in_stock" : "out_of_stock",
    currency: "INR"
  };
}

/**
 * Bonus: Deterministically calculate combined cost, stock sufficiency, and budget comparison for a bundle.
 * @param {{ items: Array<{ productName: string, quantity: number }>, budget?: number }} input
 * @param {readonly Array<any>} [catalog]
 */
export function calculateBundleCost({ items, budget }, catalog = INITIAL_PRODUCTS) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Bundle items must be a non-empty array.");
  }

  if (budget !== undefined && (typeof budget !== "number" || !Number.isFinite(budget) || budget < 0)) {
    throw new Error("Budget must be a non-negative finite number.");
  }

  const aggregatedQuantities = new Map();
  const lineItems = [];
  const errors = [];

  for (const rawItem of items) {
    if (!rawItem || typeof rawItem !== "object") {
      throw new Error("Each bundle item must be an object.");
    }

    const { productName, quantity } = rawItem;
    if (typeof productName !== "string" || productName.trim().length === 0) {
      throw new Error("Each bundle item must include a non-empty productName.");
    }

    if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity <= 0) {
      throw new Error(`Quantity for '${productName.trim()}' must be a positive integer.`);
    }

    const matches = findMatchingProducts(productName, catalog);
    if (matches.length === 0) {
      errors.push({ productName: productName.trim(), reason: "Product not found in store catalogue." });
      continue;
    }

    if (matches.length > 1) {
      errors.push({
        productName: productName.trim(),
        reason: `Ambiguous product name. Matching products: ${matches.map((m) => m.name).join(", ")}`
      });
      continue;
    }

    const product = matches[0];
    const cumulativeQuantity = (aggregatedQuantities.get(product.id) ?? 0) + quantity;
    aggregatedQuantities.set(product.id, cumulativeQuantity);

    const sufficientStock = cumulativeQuantity <= product.stock;
    if (!sufficientStock) {
      errors.push({
        productName: product.name,
        reason:
          product.stock === 0
            ? `${product.name} is currently out of stock.`
            : `Requested total quantity (${cumulativeQuantity}) exceeds available stock (${product.stock}).`
      });
    }

    lineItems.push({
      id: product.id,
      name: product.name,
      category: product.category,
      unitPrice: product.price,
      quantity,
      lineTotal: product.price * quantity,
      availableStock: product.stock,
      sufficientStock
    });
  }

  const totalCost = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const validBundle = errors.length === 0 && lineItems.length > 0;

  const result = {
    validBundle,
    currency: "INR",
    items: lineItems,
    totalCost,
    errors
  };

  if (budget !== undefined) {
    result.budget = budget;
    result.withinBudget = totalCost <= budget;
    result.remainingBudget = totalCost <= budget ? budget - totalCost : 0;
    result.exceedsBy = totalCost > budget ? totalCost - budget : 0;
  }

  return result;
}
