# Apigee API hub Backstage Onramp Plugin

[Apigee API hub](https://docs.cloud.google.com/apigee/docs/apihub/what-is-api-hub) offers a [plugin](https://docs.cloud.google.com/apigee/docs/apihub/plugins) framework for ingesting API data from various sources. This [custom plugin](https://docs.cloud.google.com/apigee/docs/apihub/create-custom-plugins) implementation synchronizes API definitions from [Backstage](https://backstage.io/) to the API hub.

This plugin implementation is written in [Node.js](https://nodejs.org/) and is designed to be deployed as a [Cloud Run](https://cloud.google.com/run) service.

## Details

![image](architecture.png)

-   Fetches API entities from a specified Backstage instance.
-   Ingests the APIs into Apigee API hub using the [Node.js client library for API hub](https://googleapis.dev/nodejs/apihub/latest/).
-   Automatically syncs every 5 minutes.
-   The Backstage API token is securely stored in [Google Cloud Secret Manager](https://cloud.google.com/security/products/secret-manager).

## Limitations

This implementation currently supports importing [OpenAPI](https://www.openapis.org/), [gRPC](https://grpc.io/), [GraphQL](https://graphql.org/), [AsyncAPI](https://asyncapi.com/) and [tRPC](https://trpc.io/) specifications from the Backstage catalog.

> A sample Backstage catalog containing all these API types can be found [here](https://github.com/backstage/backstage/blob/master/packages/catalog-model/examples/all.yaml).

If you want to change or add additional API types to the plugin, you will need to modify the code to include the additional API types, and ensure you add the corresponding API Style [attribute values](https://docs.cloud.google.com/apigee/docs/apihub/manage-attributes#edit-a-system-attribute-of-type-enum) in your hub settings.

## Note about API hub fingerprints

When creating or importing APIs via the plugin framework, API hub uses the concept of a "fingerprint" to uniquely identify APIs. When a plugin source imports API data, the fingerprint provided is used to determine if the API is a new API, or an update to an existing API. If you have existing plugin sources configured in your API hub, you will need to ensure the fingerprint is consistent across all plugin sources to avoid duplicate APIs. You can use the `fingerprint` property in the `apiMetadata` object to define this. This implementation uses the API `metadata.uid` from Backstage as the fingerprint.

## Prerequisites

-   A Google Cloud project with billing enabled.
-   Google Cloud SDK (`gcloud`) [installed](https://docs.cloud.google.com/sdk/docs/install) and authenticated.
-   `jq` installed for JSON parsing in deployment scripts.
-   An Apigee API hub instance provisioned in your GCP project. See provisioning instructions [here](https://docs.cloud.google.com/apigee/docs/apihub/provision).
-   A Backstage instance and an API token. For information on how to set up Backstage, see [here](https://backstage.io/docs/getting-started/). For instructions on how to generate a static API token, see [here](https://backstage.io/docs/auth/service-to-service-auth/#static-tokens).

## Configuration

If you have not already authenticated with the gcloud CLI, run:

```bash
gcloud auth login
```

Fill in the required environment variables in `env.sh`:

```bash
export GOOGLE_CLOUD_PROJECT="your-google-cloud-project"
export GOOGLE_CLOUD_REGION="us-central1"
export BACKSTAGE_URL="http://your-backstage-instance:7007"
export BACKSTAGE_TOKEN="your-backstage-api-token"
```

## Local Testing

To run the plugin locally for testing:

1.  Ensure you have authenticated with Google Cloud to allow the plugin to access API Hub.
2.  Set the required environment variables:
    ```bash
    source env.sh
    ```
3.  Create a hub plugin and plugin instance if you haven't already (see `deploy.sh` for example commands to do this).
4.  Run the plugin:
    ```bash
    npm install
    npm start
    ```
5.  In a separate terminal, trigger a sync:
    ```bash
    curl "http://localhost:8080/sync?plugin_instance=<plugin instance id from step 3>" -X POST
    ```

## Deployment

To deploy the plugin and all required resources, run:

```bash
./deploy.sh
```

This script will:
- Enable necessary Google Cloud APIs.
- Create the Apigee API Hub plugin and plugin instance.
- Create a Secret Manager secret containing your Backstage API token.
- Create a Service Account with necessary permissions.
- Build and deploy the Cloud Run service.
- Create a [Cloud Scheduler](https://docs.cloud.google.com/scheduler/docs) job to trigger the sync every 5 minutes. You may adjust the [interval](https://docs.cloud.google.com/scheduler/docs/configuring/cron-job-schedules) as desired.

## Testing

To test the plugin, simply create a new API in Backstage and wait for the sync to complete. You can check the status of the sync in the Cloud Scheduler job, or by checking the logs of the Cloud Run service. Once the sync is complete, you should see the APIs appear in your Apigee API hub catalog.

## Cleanup

To remove all resources created by this plugin, simply run:

```bash
./cleanup.sh
```

This will delete all resources created by the deployment script.

## Disclaimer

This is not an officially supported Google product, nor is it part of an official Google product.
