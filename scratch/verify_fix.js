const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

const productNames = ["ER9#10001E_23", "ER9#10002E"];
console.log("Checking products and their media links...");

for (const name of productNames) {
  const product = db.prepare("SELECT id, name FROM products WHERE name = ?").get(name);
  if (product) {
    console.log(`\nProduct: ${product.name} (ID: ${product.id})`);
    const links = db.prepare("SELECT * FROM files_related_mph WHERE related_id = ? AND related_type = 'api::product.product'").all(product.id);
    console.log("Media Links:", JSON.stringify(links, null, 2));
  } else {
    console.log(`\nProduct ${name} not found.`);
  }
}

db.close();
