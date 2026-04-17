const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

const productCount = db.prepare("SELECT count(*) as count FROM products").get().count;
const variantCount = db.prepare("SELECT count(*) as count FROM product_variants").get().count;
const fileCount = db.prepare("SELECT count(*) as count FROM files").get().count;
const linkCount = db.prepare("SELECT count(*) as count FROM files_related_mph").get().count;

console.log(`Current counts:`);
console.log(`- Products: ${productCount}`);
console.log(`- Variants: ${variantCount}`);
console.log(`- Media Files: ${fileCount}`);
console.log(`- Media Links: ${linkCount}`);

db.close();
