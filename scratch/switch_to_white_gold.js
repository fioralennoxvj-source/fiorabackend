const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

async function run() {
    console.log("Switching main images to White Gold (@W-) using existing links...");

    // 1. Get all products
    const products = db.prepare("SELECT id, name FROM products").all();
    console.log(`Analyzing ${products.length} products...`);

    let shifted = 0;

    for (const product of products) {
        // Find all files currently linked to this product (main_image or gallery)
        const linkedFiles = db.prepare(`
            SELECT f.id, f.name 
            FROM files f 
            JOIN files_related_mph m ON f.id = m.file_id 
            WHERE m.related_id = ? AND m.related_type = 'api::product.product'
        `).all(product.id);

        // Search for White Gold main image (@W- and #viwe1) among the linked files
        const whiteGoldImage = linkedFiles.find(f => f.name.includes('@W-') && f.name.includes('#viwe1'));
        
        if (whiteGoldImage) {
            console.log(`Product ${product.name}: Found White Gold image ${whiteGoldImage.name}`);
            
            // Delete existing main_image link
            db.prepare("DELETE FROM files_related_mph WHERE related_id = ? AND related_type = 'api::product.product' AND field = 'main_image'").run(product.id);
            
            // Insert the new one
            db.prepare("INSERT INTO files_related_mph (file_id, related_id, related_type, field, [order]) VALUES (?, ?, ?, ?, ?)")
              .run(whiteGoldImage.id, product.id, 'api::product.product', 'main_image', 1);
              
            shifted++;
        } else {
            console.log(`Product ${product.name}: No White Gold (#viwe1) found among ${linkedFiles.length} linked files.`);
        }
    }

    console.log(`Successfully shifted ${shifted} products to White Gold.`);
    db.close();
}

run();
