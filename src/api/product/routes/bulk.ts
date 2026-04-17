export default {
  routes: [
    {
      method: 'GET',
      path: '/bulk-upload',
      handler: 'bulk.bulkUpload',
      config: {
        auth: false, // For local execution ease, normally should be protected
      },
    },
    {
      method: 'GET',
      path: '/bulk-upload/status',
      handler: 'bulk.getStatus',
      config: {
        auth: false,
      },
    },
  ],
};
