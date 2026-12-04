/**
 * Fictional starter store catalogue (all prices are in INR).
 * Kept completely separate from user prompts and external search evidence.
 */
export const INITIAL_PRODUCTS = Object.freeze([
  Object.freeze({ id: 1, name: "Lenovo IdeaPad", category: "laptop", price: 45000, stock: 8, ram: "8GB" }),
  Object.freeze({ id: 2, name: "ASUS Vivobook", category: "laptop", price: 55000, stock: 5, ram: "16GB" }),
  Object.freeze({ id: 3, name: "MacBook Air", category: "laptop", price: 90000, stock: 3, ram: "16GB" }),
  Object.freeze({ id: 4, name: "Dell Inspiron", category: "laptop", price: 60000, stock: 0, ram: "16GB" }),
  Object.freeze({ id: 5, name: "Logitech Mouse", category: "accessories", price: 1500, stock: 20 }),
  Object.freeze({ id: 6, name: "Mechanical Keyboard", category: "accessories", price: 3500, stock: 12 })
]);

/**
 * Return a shallow-cloned list of starter products.
 * @returns {Array<{ id: number, name: string, category: string, price: number, stock: number, ram?: string }>}
 */
export function getCatalogProducts() {
  return INITIAL_PRODUCTS.map((product) => ({ ...product }));
}
