import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { INITIAL_PRODUCTS } from "../data/products.js";
import {
  calculateBundleCost,
  checkStock,
  filterProducts,
  searchProduct
} from "../services/shoppingService.js";

/**
 * Create the deterministic internal shopping tools bound to the given product catalogue.
 * Every execution is logged to the terminal for observability.
 * @param {readonly Array<any>} [catalog]
 */
export function createShoppingTools(catalog = INITIAL_PRODUCTS) {
  const searchProductTool = tool(
    async ({ productName }) => {
      console.log(`[Tool Execution] search_product called with args:`, JSON.stringify({ productName }));
      const result = searchProduct(productName, catalog);
      return JSON.stringify(result);
    },
    {
      name: "search_product",
      description:
        "Look up a specific product in the internal store catalogue by name (case-insensitive) to retrieve its price in INR, category, RAM, and stock.",
      schema: z.object({
        productName: z
          .string()
          .trim()
          .min(1, "productName must be a non-empty string")
          .describe("Exact or partial product name to search in the store catalogue, e.g. 'MacBook Air'")
      })
    }
  );

  const filterProductsTool = tool(
    async ({ category, maxPrice, minRamGB }) => {
      console.log(
        `[Tool Execution] filter_products called with args:`,
        JSON.stringify({ category, maxPrice, minRamGB })
      );
      const result = filterProducts({ category, maxPrice, minRamGB }, catalog);
      return JSON.stringify(result);
    },
    {
      name: "filter_products",
      description:
        "Filter internal store products by category (e.g. 'laptop' or 'accessories'), optional inclusive maximum price in INR, and optional minimum RAM in GB. Returns matching products including stock counts.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1, "category must be a non-empty string")
          .describe("Product category to filter by, e.g. 'laptop' or 'accessories'"),
        maxPrice: z
          .number()
          .nonnegative()
          .finite()
          .optional()
          .describe("Optional inclusive maximum price in INR"),
        minRamGB: z
          .number()
          .positive()
          .finite()
          .optional()
          .describe("Optional minimum RAM capacity in GB (for example, 16 for 16GB RAM)")
      })
    }
  );

  const checkStockTool = tool(
    async ({ productName }) => {
      console.log(`[Tool Execution] check_stock called with args:`, JSON.stringify({ productName }));
      const result = checkStock(productName, catalog);
      return JSON.stringify(result);
    },
    {
      name: "check_stock",
      description:
        "Check whether a specific product in the internal store catalogue is in stock and get its exact available stock count.",
      schema: z.object({
        productName: z
          .string()
          .trim()
          .min(1, "productName must be a non-empty string")
          .describe("Product name to check stock availability for, e.g. 'Dell Inspiron'")
      })
    }
  );

  const calculateBundleCostTool = tool(
    async ({ items, budget }) => {
      console.log(
        `[Tool Execution] calculate_bundle_cost called with args:`,
        JSON.stringify({ items, budget })
      );
      const result = calculateBundleCost({ items, budget }, catalog);
      return JSON.stringify(result);
    },
    {
      name: "calculate_bundle_cost",
      description:
        "Calculate the combined INR cost of multiple selected store products with quantities, verify stock sufficiency, and optionally check against a budget.",
      schema: z.object({
        items: z
          .array(
            z.object({
              productName: z
                .string()
                .trim()
                .min(1, "productName must be a non-empty string")
                .describe("Name of the store product"),
              quantity: z
                .number()
                .int()
                .positive()
                .describe("Positive integer quantity for this product")
            })
          )
          .min(1, "At least one bundle item is required")
          .describe("List of store products and integer quantities"),
        budget: z
          .number()
          .nonnegative()
          .finite()
          .optional()
          .describe("Optional maximum budget in INR to compare against the combined bundle cost")
      })
    }
  );

  return [searchProductTool, filterProductsTool, checkStockTool, calculateBundleCostTool];
}
