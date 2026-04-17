import { factories } from '@strapi/strapi';
import fs from 'fs';
import path from 'path';

let uploadStatus = {
  active: false,
  totalCategories: 0,
  processedCategories: 0,
  totalSkus: 0,
  processedSkus: 0,
  currentCategory: '',
  currentSku: '',
  startTime: null,
  errors: [],
  logs: []
};

function logStatus(msg) {
  uploadStatus.logs.push(`[${new Date().toLocaleTimeString()}] ${msg}`);
  if (uploadStatus.logs.length > 100) uploadStatus.logs.shift(); // Keep last 100 logs
  console.log(msg);
}

export default factories.createCoreController('api::product.product', ({ strapi }) => ({
  async getStatus(ctx) {
    return uploadStatus;
  },

  async bulkUpload(ctx) {
    if (uploadStatus.active) {
      return ctx.badRequest('An upload process is already running.');
    }

    const { clear, limit: limitQuery } = ctx.query;
    const limit = limitQuery ? parseInt(limitQuery as string) : 5000;
    
    // Initialize Status
    uploadStatus = {
      active: true,
      totalCategories: 4,
      processedCategories: 0,
      totalSkus: 0,
      processedSkus: 0,
      currentCategory: '',
      currentSku: '',
      startTime: new Date().toISOString(),
      errors: [],
      logs: []
    };

    try {
      if (clear === 'true') {
        logStatus('Starting Fresh: Clearing all products, variants, specs, and media...');
        await clearAllData(strapi);
        logStatus('Cleanup complete.');
      }

      const rootPath = 'E:/jewel store/best 50';
      const allCategories = ['Ear ring', 'Necklace', 'barcelet', 'ring'];
      
      const categoryQuery = ctx.query.categories as string;
      const limitPerCategory = ctx.query.limitPerCategory ? parseInt(ctx.query.limitPerCategory as string) : null;
      const categories = categoryQuery 
        ? allCategories.filter(c => categoryQuery.split(',').map(s => s.trim().toLowerCase()).includes(c.toLowerCase()))
        : allCategories;

      if (categories.length === 0 && categoryQuery) {
        logStatus(`No valid categories found matching: ${categoryQuery}`);
        return ctx.badRequest(`Invalid categories: ${categoryQuery}`);
      }

      logStatus(`Planned categories to process: ${categories.join(', ')}`);

      const prefixMap = { 'Ear ring': 'ER', 'Necklace': 'NK', 'barcelet': 'BR', 'ring': 'RN' };
      const categoryMapping = { 'Ear ring': 'ear-ring', 'Necklace': 'necklace-and-pendants', 'barcelet': 'bracelet', 'ring': 'rings' };

      // 1. Fetch Categories
      const categoryDocs = await (strapi as any).documents('api::category.category').findMany();
      const categoryMap: Record<string, string> = {};
      categoryDocs.forEach((cat: any) => { categoryMap[cat.slug] = cat.documentId; });

      // 2. Ensure Metal Specs
      const metalSpecs = [
        { type: 'Gold', purity: 'KT18', color: 'Yellow' },
        { type: 'White Gold', purity: 'KT18', color: 'White' },
        { type: 'Rose Gold', purity: 'KT18', color: 'Rose' }
      ];
      const metalSpecMap: Record<string, any> = {};
      for (const spec of metalSpecs) {
        let found = await (strapi as any).documents('api::metal-spec.metal-spec').findMany({
          filters: { type: spec.type, purity: spec.purity, color: spec.color }
        });
        if (found.length === 0) {
          found = [await (strapi as any).documents('api::metal-spec.metal-spec').create({ data: { ...spec, publishedAt: new Date() } })];
        }
        metalSpecMap[spec.color] = found[0].documentId;
      }

      let totalCreated = 0;
      for (const catFolder of categories) {
        uploadStatus.currentCategory = catFolder;
        logStatus(`Processing category: ${catFolder}`);
        
        const catPath = path.join(rootPath, catFolder);
        if (!fs.existsSync(catPath)) {
          logStatus(`Category path not found: ${catPath}`);
          continue;
        }

        const catDocId = categoryMap[categoryMapping[catFolder]];
        const skus = fs.readdirSync(catPath).filter(f => fs.statSync(path.join(catPath, f)).isDirectory());
        
        let categoryCount = 0;
        for (const sku of skus) {
          if (limitPerCategory && categoryCount >= limitPerCategory) {
            logStatus(`Reached limit for category ${catFolder}, skipping remaining.`);
            break;
          }
          if (totalCreated >= limit) break;
          
          categoryCount++;
          uploadStatus.currentSku = sku;
          
          const skuPath = path.join(catPath, sku);
          const productName = `${prefixMap[catFolder]}${sku}`;
          const slug = productName.toLowerCase().replace(/[^a-z0-9]/g, '-');

          // 1. Create Product
          const product = await (strapi as any).documents('api::product.product').create({
            data: { name: productName, slug, base_price: 1000, category: catDocId },
            status: 'published'
          });

          const productDocId = product.documentId;
          
          let bestImageId = null;
          let bestImageScore = -1; // Score: 2 for W+viwe1, 1 for any W or any viwe1

          // Variants
          const metals = ['R', 'W', 'Y'];
          const colorMap = { 'R': 'Rose', 'W': 'White', 'Y': 'Yellow' };

          for (const metalCode of metals) {
            const mPath = path.join(skuPath, metalCode);
            if (!fs.existsSync(mPath)) continue;

            const variant = await (strapi as any).documents('api::product-variant.product-variant').create({
              data: { sku: `${productName}-${metalCode}`, product: productDocId, metal_spec: metalSpecMap[colorMap[metalCode]] },
              status: 'published'
            });

            const files = fs.readdirSync(mPath);
            const imgs = files.filter(f => /\.(jpg|jpeg|png)$/i.test(f));
            const vids = files.filter(f => /\.(mp4|mov)$/i.test(f));

            const variantImageIds = [];
            let variantVideoId = null;

            // Upload Images
            for (let i = 0; i < imgs.length; i++) {
              const res = await uploadFile(path.join(mPath, imgs[i]), strapi);
              if (res.id) {
                variantImageIds.push(res.id);
                
                // Scoring logic for main_image selection
                let score = 0;
                if (imgs[i].includes('@W-')) score += 1;
                if (imgs[i].includes('#viwe1')) score += 1;
                
                if (score > bestImageScore) {
                  bestImageScore = score;
                  bestImageId = res.id;
                }
              }
            }

            // Upload Video
            if (vids.length > 0) {
              const res = await uploadFile(path.join(mPath, vids[0]), strapi);
              if (res.id) variantVideoId = res.id;
            }

            // Link media to variant using Document Service
            if (variantImageIds.length > 0 || variantVideoId) {
              await (strapi as any).documents('api::product-variant.product-variant').update({
                documentId: variant.documentId,
                data: {
                  variant_images: variantImageIds,
                  variant_video: variantVideoId
                },
                status: 'published'
              });
            }
          }

          // 3. Set Main Image for Product
          if (bestImageId) {
            await (strapi as any).documents('api::product.product').update({
              documentId: productDocId,
              data: { main_image: bestImageId },
              status: 'published'
            });
          }

          totalCreated++;
          uploadStatus.processedSkus = totalCreated;
        }
        uploadStatus.processedCategories++;
      }

      logStatus(`Bulk upload completed successfully. Processed ${totalCreated} items.`);
      uploadStatus.active = false;
      return { message: 'Bulk upload completed', processed: totalCreated };

    } catch (err: any) {
      logStatus(`FATAL ERROR: ${err.message}`);
      uploadStatus.errors.push(err.message);
      uploadStatus.active = false;
      return ctx.internalServerError(err.message);
    }
  }
}));

async function clearAllData(strapi) {
  logStatus('Deleting products...');
  await strapi.db.query('api::product.product').deleteMany({});
  logStatus('Deleting variants...');
  await strapi.db.query('api::product-variant.product-variant').deleteMany({});
  logStatus('Deleting diamond specs...');
  await strapi.db.query('api::diamond-spec.diamond-spec').deleteMany({});
  logStatus('Deleting certifications...');
  await strapi.db.query('api::certification.certification').deleteMany({});
  
  logStatus('Cleaning media library...');
  await strapi.db.query('plugin::upload.file').deleteMany({});
  
  const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
  if (fs.existsSync(uploadsDir)) {
    const files = fs.readdirSync(uploadsDir);
    logStatus(`Removing ${files.length} physical files...`);
    for (const file of files) {
      const fullPath = path.join(uploadsDir, file);
      try {
        if (fs.statSync(fullPath).isFile()) fs.unlinkSync(fullPath);
        else fs.rmSync(fullPath, { recursive: true, force: true });
      } catch (e) {}
    }
  }
}

async function uploadFile(fileP, strapi) {
  try {
    const fileName = path.basename(fileP);
    const stats = fs.statSync(fileP);
    const ext = path.extname(fileName).toLowerCase();
    let mime = 'image/jpeg';
    if (ext === '.mp4') mime = 'video/mp4';
    if (ext === '.mov') mime = 'video/quicktime';
    if (ext === '.png') mime = 'image/png';

    const uploadService = strapi.plugin('upload').service('upload');
    const buffer = fs.readFileSync(fileP);
    
    // Upload without ref/refId so we can link later via Document Service
    const uploaded = await uploadService.upload({
      data: {},
      files: {
        name: fileName,
        originalFilename: fileName,
        size: stats.size,
        type: mime,
        mimetype: mime,
        buffer: buffer,
        path: fileP,
        filepath: fileP,
        tmpFolderPath: path.dirname(fileP)
      }
    });

    if (uploaded && uploaded[0]) {
      return { id: uploaded[0].id };
    }
    logStatus(`Upload failed for ${fileName}: No ID returned`);
    return { error: 'No ID returned' };
  } catch (e: any) {
    logStatus(`Upload error for ${fileP}: ${e.message}`);
    return { error: e.message };
  }
}
