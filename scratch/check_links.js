const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

console.log("Checking variants links...");
const variants = db.prepare("SELECT * FROM files_related_mph WHERE related_type = 'api::product-variant.product-variant' LIMIT 5").all();
console.log(JSON.stringify(variants, null, 2));

console.log("\nChecking products links...");
const products = db.prepare("SELECT * FROM files_related_mph WHERE related_type = 'api::product.product' LIMIT 5").all();
console.log(JSON.stringify(products, null, 2));

db.close();
