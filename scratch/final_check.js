const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

console.log("Verifying links for Product 707 and 708...");
const links = db.prepare("SELECT * FROM files_related_mph WHERE related_id IN (707, 708) AND related_type = 'api::product.product'").all();
console.log(JSON.stringify(links, null, 2));

db.close();
