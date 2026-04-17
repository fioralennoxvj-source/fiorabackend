require('dotenv').config();
const { createStrapi } = require('@strapi/strapi');

async function seed() {
  const app = await createStrapi({ distDir: './dist' }).load();
  
  const specs = [
    { type: 'Gold', purity: 'KT18', color: 'Yellow' },
    { type: 'White Gold', purity: 'KT18', color: 'White' },
    { type: 'Rose Gold', purity: 'KT18', color: 'Rose' }
  ];

  console.log('Seeding metal specs...');

  for (const spec of specs) {
    const existing = await strapi.entityService.findMany('api::metal-spec.metal-spec', {
      filters: { 
        type: spec.type,
        purity: spec.purity,
        color: spec.color
      }
    });

    if (existing.length === 0) {
      await strapi.entityService.create('api::metal-spec.metal-spec', {
        data: {
          ...spec,
          publishedAt: new Date()
        }
      });
      console.log(`Created: ${spec.color} ${spec.type} ${spec.purity}`);
    } else {
      console.log(`Already exists: ${spec.color} ${spec.type} ${spec.purity}`);
    }
  }

  process.exit(0);
}

seed().catch(err => {
  console.error(err);
  process.exit(1);
});
