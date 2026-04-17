import type { Core } from '@strapi/strapi';

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    try {
      const publicRole = await strapi.query('plugin::users-permissions.role').findOne({ where: { type: 'public' } });
      if (publicRole) {
        const publicPermissions = [
          'api::homepage.homepage.find',
          'api::product.product.find',
          'api::product.product.findOne',
          'api::product.product.create',
          'api::product-variant.product-variant.find',
          'api::product-variant.product-variant.findOne',
          'api::product-variant.product-variant.create',
          'api::diamond-spec.diamond-spec.find',
          'api::diamond-spec.diamond-spec.findOne',
          'api::metal-spec.metal-spec.find',
          'api::metal-spec.metal-spec.findOne',
          'api::certification.certification.find',
          'api::certification.certification.findOne',
          'api::category.category.find',
          'api::category.category.findOne',
          'api::category.category.create',
          'api::subcategory.subcategory.find',
          'api::subcategory.subcategory.findOne',
          'api::collection.collection.find',
          'api::collection.collection.findOne',
          'api::order.order.create'
        ];

        for (const action of publicPermissions) {
          const permission = await strapi.query('plugin::users-permissions.permission').findOne({
            where: { action, role: publicRole.id }
          });
          if (!permission) {
            await strapi.query('plugin::users-permissions.permission').create({
              data: { action, role: publicRole.id }
            });
          }
        }
        strapi.log.info('Auto-configured public read permissions for models.');
      }
    } catch (err) {
      strapi.log.warn('Could not auto-configure permissions: ' + err);
    }
  },
};
