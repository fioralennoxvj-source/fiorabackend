const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

async function run() {
    console.log("Deep repair: Switching main images to White Gold (@W-) by checking variant links...");

    // 1. Get all products
    const products = db.prepare("SELECT id, name FROM products").all();
    console.log(`Analyzing ${products.length} products...`);

    let shifted = 0;

    for (const product of products) {
        // Find ALL images linked to this product OR its variants
        // related_type can be 'api::product.product' or 'api::product-variant.product-variant'
        // Using join table product_variants_product_lnk
        const linkedFiles = db.prepare(`
            SELECT f.id, f.name 
            FROM files f 
            JOIN files_related_mph m ON f.id = m.file_id 
            WHERE (m.related_id = ? AND m.related_type = 'api::product.product')
               OR (m.related_id IN (SELECT product_variant_id FROM product_variants_product_lnk WHERE product_id = ?) AND m.related_type = 'api::product-variant.product-variant')
        `).all(product.id, product.id);

        // Search for White Gold main image (@W- and #viwe1)
        const whiteGoldImage = linkedFiles.find(f => f.name.includes('@W-') && f.name.includes('#viwe1'));
        
        if (whiteGoldImage) {
            console.log(`Product ${product.name}: Found White Gold image ${whiteGoldImage.name}`);
            
            // Update main_image link for the product
            db.prepare("DELETE FROM files_related_mph WHERE related_id = ? AND related_type = 'api::product.product' AND field = 'main_image'").run(product.id);
            db.prepare("INSERT INTO files_related_mph (file_id, related_id, related_type, field, [order]) VALUES (?, ?, ?, ?, ?)")
              .run(whiteGoldImage.id, product.id, 'api::product.product', 'main_image', 1);
              
            shifted++;
        } else {
            console.log(`Product ${product.name}: No White Gold (#viwe1) variant image found among ${linkedFiles.length} total related files.`);
        }
    }

    console.log(`Successfully shifted ${shifted} products to White Gold.`);
    db.close();
}

run();
