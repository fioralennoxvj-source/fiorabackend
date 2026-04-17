const { createStrapi } = require('@strapi/strapi');

async function run() {
    console.log("Initializing Strapi 5 for seeding...");
    const instance = await createStrapi().load();
    
    const categories = [
        { name: 'Rings', slug: 'rings' },
        { name: 'Necklace & Pendants', slug: 'necklace-and-pendants' },
        { name: 'Bracelet', slug: 'bracelet' },
        { name: 'Ear Ring', slug: 'ear-ring' }
    ];

    console.log("Seeding categories...");

    for (const cat of categories) {
        try {
            // Check if exists
            const existing = await instance.documents('api::category.category').findMany({
                filters: { slug: cat.slug }
            });

            if (existing.length > 0) {
                console.log(`Category ${cat.name} already exists.`);
                continue;
            }

            const created = await instance.documents('api::category.category').create({
                data: {
                    ...cat,
                    publishedAt: new Date().toISOString()
                }
            });
            console.log(`Created category: ${cat.name} (${created.documentId})`);
        } catch (e) {
            console.error(`Error creating ${cat.name}:`, e.message);
        }
    }

    process.exit(0);
}

run();
