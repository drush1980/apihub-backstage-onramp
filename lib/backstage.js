const { CatalogClient } = require('@backstage/catalog-client');

class BackstageClient {
    constructor(baseURL, token = null) {
        this.token = token;
        this.client = new CatalogClient({
            discoveryApi: {
                getBaseUrl: async (pluginId) => {
                    if (pluginId === 'catalog') {
                        return `${baseURL}/api/catalog`;
                    }
                    return `${baseURL}/api/${pluginId}`;
                },
            },
            fetchApi: {
                fetch: (url, init) => {
                    const headers = init?.headers || {};
                    if (token) {
                        headers['Authorization'] = `Bearer ${token}`;
                    }
                    return fetch(url, { ...init, headers });
                }
            }
        });
    }

    async listAPIs() {
        try {
            // Backstage Catalog API to list entities of type 'API'
            const response = await this.client.getEntities({ filter: { kind: 'API' } });
            // const response = await this.client.getEntities({ filter: { kind: 'API', 'spec.type': 'openapi' } });
            return response.items;
        } catch (error) {
            console.error('Error fetching APIs from Backstage:', error.message);
            throw error;
        }
    }

    async getAPISpec(entity) {
        // In Backstage, the spec might be linked in the entity definition or stored in a techdocs-like system.
        // For this implementation, we assume the entity has a definition that contains the spec or a link to it.
        // This is a simplified version. Real-world Backstage instances might store specs differently.
        if (entity.definition) {
            return entity.definition;
        }
        // Fallback or other logic to fetch spec if not directly in definition
        return null;
    }
}

module.exports = BackstageClient;
