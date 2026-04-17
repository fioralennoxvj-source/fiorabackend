const fs = require('fs');
const path = require('path');

const models = [
  'collection', 'certification', 'category', 'subcategory', 
  'diamond-spec', 'metal-spec', 'product', 'product-variant'
];

const basePath = 'e:/fioraWeb/backend/src/api';

models.forEach(model => {
  const clean = model;
  fs.mkdirSync(path.join(basePath, clean, 'controllers'), { recursive: true });
  fs.mkdirSync(path.join(basePath, clean, 'services'), { recursive: true });
  fs.mkdirSync(path.join(basePath, clean, 'routes'), { recursive: true });
  fs.mkdirSync(path.join(basePath, clean, 'content-types', clean), { recursive: true });

  fs.writeFileSync(path.join(basePath, clean, 'controllers', `${clean}.ts`), `import { factories } from '@strapi/strapi';\nexport default factories.createCoreController('api::${clean}.${clean}');`);
  fs.writeFileSync(path.join(basePath, clean, 'services', `${clean}.ts`), `import { factories } from '@strapi/strapi';\nexport default factories.createCoreService('api::${clean}.${clean}');`);
  fs.writeFileSync(path.join(basePath, clean, 'routes', `${clean}.ts`), `import { factories } from '@strapi/strapi';\nexport default factories.createCoreRouter('api::${clean}.${clean}');`);
});
console.log("Scaffolded completely.");
