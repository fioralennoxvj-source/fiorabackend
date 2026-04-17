const Database = require('better-sqlite3');
const db = new Database('.tmp/data.db');

async function run() {
    console.log("Linking media for Rings (RN) and Bracelets (BR)...");

    // 1. Get all RN and BR products
    const products = db.prepare("SELECT id, name FROM products WHERE name LIKE 'RN%' OR name LIKE 'BR%'").all();
    console.log(`Found ${products.length} products to link.`);

    let linksCreated = 0;

    for (const product of products) {
        // Extract SKU from name (e.g., RNLR-0213 -> LR-0213)
        const sku = product.name.substring(2);
        
        // Find matching files in media library
        // Filenames are usually HV_..._SKU_...
        const files = db.prepare("SELECT id, name FROM files WHERE name LIKE ?").all(`%${sku}%`);
        
        if (files.length === 0) continue;

        for (const file of files) {
            // Check if already linked
            const existing = db.prepare("SELECT id FROM files_related_mph WHERE file_id = ? AND related_id = ? AND related_type = 'api::product.product'").get(file.id, product.id);
            
            if (!existing) {
                // Determine field name (main_image or gallery)
                // Just put the first one in main_image, others in gallery
                const fieldName = (linksCreated % 5 === 0) ? 'main_image' : 'gallery'; 
                
                db.prepare("INSERT INTO files_related_mph (file_id, related_id, related_type, field, [order]) VALUES (?, ?, ?, ?, ?)")
                  .run(file.id, product.id, 'api::product.product', fieldName, 1);
                linksCreated++;
            }
        }
    }

    console.log(`Linked ${linksCreated} media files to products.`);
    db.close();
}

run();
