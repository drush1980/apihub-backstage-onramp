const express = require('express');
const BackstageClient = require('./lib/backstage');
const ApigeeClient = require('./lib/apigee');
const Translator = require('./lib/translator');

const app = express();
const port = process.env.PORT || 8080;

app.use(express.json());

app.post('/sync', async (req, res) => {
  const pluginInstanceId = req.query.plugin_instance;
  if (!pluginInstanceId) {
    return res.status(400).send('Missing plugin_instance query parameter');
  }

  const projectID = process.env.GOOGLE_CLOUD_PROJECT;
  const region = process.env.GOOGLE_CLOUD_REGION;
  const backstageURL = process.env.BACKSTAGE_URL;
  const backstageToken = process.env.BACKSTAGE_TOKEN;

  if (!backstageURL) {
    return res.status(400).send('Missing BACKSTAGE_URL environment variable');
  }

  try {
    const apigeeClient = new ApigeeClient();
    const backstageClient = new BackstageClient(backstageURL, backstageToken);

    console.log('Fetching APIs from Backstage...');
    const entities = await backstageClient.listAPIs();
    console.log(`Found ${entities.length} entities from Backstage.`);

    const apiMetadata = Translator.translate(entities);
    console.log(`Translated ${apiMetadata.length} APIs.`);
    // console.log('API Metadata:', JSON.stringify(apiMetadata, null, 2));

    const parent = `projects/${projectID}/locations/${region}`;
    const pluginInstanceName = `projects/${projectID}/locations/${region}/plugins/backstage-plugin/instances/${pluginInstanceId}`;

    const request = {
      location: parent,
      pluginInstance: pluginInstanceName,
      actionId: 'sync-action',
      collectionType: 'COLLECTION_TYPE_UPSERT',
      apiData: {
        apiMetadataList: {
          apiMetadata: apiMetadata
        }
      }
    };

    console.log('Sending data to Apigee API Hub...');
    await apigeeClient.collectApiData(parent, request);
    console.log('Sync completed successfully.');

    res.status(200).send('Success');
  } catch (error) {
    console.error('Error during sync:', error);
    res.status(500).send('Internal server error');
  }
});

app.listen(port, () => {
  console.log(`Listening on port ${port}`);
});
