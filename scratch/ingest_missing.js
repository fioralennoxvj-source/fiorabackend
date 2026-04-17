const fs = require('fs');
const path = require('path');

const STRAPI_URL = 'http://127.0.0.1:1337';
const ROOT_PATH = 'E:/jewel store/best 50';

async function run() {
    console.log("Starting missing categories ingestion...");

    // 1. Get Categories
    const catRes = await fetch(`${STRAPI_URL}/api/categories`);
    const catJson = await catRes.json();
    const categories = catJson.data;

    const ringCat = categories.find(c => c.slug === 'rings');
    const braceletCat = categories.find(c => c.slug === 'bracelet');

    if (!ringCat || !braceletCat) {
        console.error("Could not find categories for rings or bracelet in Strapi");
        return;
    }

    const tasks = [
        { folder: 'ring', catId: ringCat.documentId, prefix: 'RN' },
        { folder: 'barcelet', catId: braceletCat.documentId, prefix: 'BR' }
    ];

    for (const task of tasks) {
        const catPath = path.join(ROOT_PATH, task.folder);
        if (!fs.existsSync(catPath)) {
            console.log(`Folder not found: ${catPath}`);
            continue;
        }

        const skus = fs.readdirSync(catPath).filter(f => fs.statSync(path.join(catPath, f)).isDirectory());
        console.log(`Processing ${skus.length} items in ${task.folder}...`);

        for (const sku of skus) {
            const productName = `${task.prefix}${sku}`;
            
            // Check if exists
            const checkRes = await fetch(`${STRAPI_URL}/api/products?filters[name][$eq]=${productName}`);
            const checkJson = await checkRes.json();
            if (checkJson.data && checkJson.data.length > 0) {
                console.log(`Skipping ${productName} (already exists)`);
                continue;
            }

            console.log(`Creating ${productName}...`);
            
            // Create Product
            const createRes = await fetch(`${STRAPI_URL}/api/products`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    data: {
                        name: productName,
                        slug: productName.toLowerCase().replace(/#/g, '-').replace(/@/g, '-'),
                        category: task.catId, // Link to category documentId
                        base_price: 1500,
                        publishedAt: new Date().toISOString()
                    }
                })
            });

            if (!createRes.ok) {
                const err = await createRes.json();
                console.error(`Failed to create ${productName}:`, JSON.stringify(err));
                continue;
            }

            const product = (await createRes.json()).data;
            console.log(`Created ${productName} (ID: ${product.documentId})`);

            // Ideally we would trigger variant creation and media linking here, 
            // but for now let's get the products in.
            // Actually, my media repair script can fix the media later 
            // if we just follow the name convention.
        }
    }

    console.log("Ingestion finished. Run media repair script next.");
}

run();
