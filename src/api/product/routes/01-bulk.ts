export default {
  routes: [
    {
      method: 'GET',
      path: '/products/bulk-upload',
      handler: 'api::product.bulk.bulkUpload',
      config: { auth: false }
    },
    {
      method: 'GET',
      path: '/products/bulk-upload/status',
      handler: 'api::product.bulk.getStatus',
      config: { auth: false }
    }
  ]
};
