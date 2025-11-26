const { ApiHubClient, ApiHubPluginClient, ApiHubCollectClient } = require('@google-cloud/apihub');

class ApigeeClient {
  constructor() {
    this.pluginClient = new ApiHubPluginClient();
    this.collectClient = new ApiHubCollectClient();
  }

  async getPluginInstance(name) {
    const [instance] = await this.pluginClient.getPluginInstance({ name });
    return instance;
  }

  async collectApiData(parent, request) {
    const [operation] = await this.collectClient.collectApiData(request);
    const [response] = await operation.promise();
    return response;
  }
}

module.exports = ApigeeClient;
