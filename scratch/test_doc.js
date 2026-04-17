(async () => {
    const p = await strapi.documents('api::product.product').findMany({ limit: 1 });
    console.log("Document Sample:", JSON.stringify(p[0], null, 2));
    process.exit(0);
})();
