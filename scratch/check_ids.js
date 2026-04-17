const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

console.log("Products Sample:");
const products = db.prepare("SELECT id, document_id, name FROM products LIMIT 5").all();
console.log(JSON.stringify(products, null, 2));

console.log("\nVariants Sample:");
const variants = db.prepare("SELECT id, document_id, sku FROM product_variants LIMIT 5").all();
console.log(JSON.stringify(variants, null, 2));

db.close();
