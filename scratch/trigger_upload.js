const { createStrapi } = require('@strapi/strapi');

async function run() {
    console.log("Initializing Strapi 5...");
    // Strapi 5 initialization involves createStrapi
    const instance = await createStrapi().load();
    
    console.log("Triggering bulk upload for ring and barcelet...");
    const controller = instance.controller('api::product.bulk');
    
    // Mock context
    const ctx = {
        query: {
            categories: 'ring,barcelet'
        },
        state: { user: null },
        badRequest: (msg) => console.error("Bad Request:", msg),
        internalServerError: (msg) => console.error("Internal Server Error:", msg),
        params: {},
        send: (data) => console.log("Response:", data)
    };

    try {
        // In Strapi, controllers take (ctx)
        await controller.bulkUpload(ctx);
        console.log("Execution finished. Check database for RN/BR products.");
    } catch (e) {
        console.error("Execution Error:", e);
    }

    process.exit(0);
}

run();
