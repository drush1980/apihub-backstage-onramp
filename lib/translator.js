const jsYaml = require('js-yaml');

class Translator {
  static translate(entities) {
    const apiMetadataList = [];

    for (const entity of entities) {
      const metadata = entity.metadata;
      const spec = entity.spec;

      const now = new Date().toISOString();
      const createdTime = {
        seconds: Math.floor(new Date(metadata.createdAt || now).getTime() / 1000),
        nanos: 0
      };
      const modifiedTime = {
        seconds: Math.floor(new Date(metadata.updatedAt || now).getTime() / 1000),
        nanos: 0
      };

      const apiID = metadata.uid || metadata.name;
      const displayName = metadata.title || metadata.name;
      const description = metadata.description || '';
      const ownerEmail = spec.owner || ''; // Backstage owner is often a group or user reference

      let apiStyle = 'rest'; // Default
      if (spec.type === 'openapi') {
        apiStyle = 'rest';
      } else if (spec.type === 'grpc') {
        apiStyle = 'grpc';
      } else if (spec.type === 'graphql') {
        apiStyle = 'graphql';
      } else if (spec.type === 'asyncapi') {
        apiStyle = 'async-api';
      } else if (spec.type === 'trpc') {
        apiStyle = 'trpc';
      }

      let versionID = 'v1';
      if (spec.definition) {
        let parsedSpec = spec.definition;
        if (typeof spec.definition === 'string') {
          try {
            parsedSpec = JSON.parse(spec.definition);
          } catch (e) {
            try {
              parsedSpec = jsYaml.load(spec.definition);
            } catch (e2) {
              // Ignore
            }
          }
        }
        if (parsedSpec && parsedSpec.info && parsedSpec.info.version) {
          versionID = parsedSpec.info.version;
        }
      }

      // These should be updated to match the system-lifecycle attribute values defined in your hub instance
      let lifecycle = 'develop'; // Default
      if (spec.lifecycle) {
        if (spec.lifecycle === 'production') {
          lifecycle = 'prod';
        } else if (spec.lifecycle === 'deprecated') {
          lifecycle = 'deprecated';
        } else if (spec.lifecycle === 'experimental') {
          lifecycle = 'concept';
        }
      }

      const apiMetadata = {
        api: {
          displayName: displayName,
          description: description,
          owner: {
            email: ownerEmail,
            displayName: ownerEmail // In Backstage, owner is often a string ID
          },
          fingerprint: apiID, // Use metadata.uid from Backstage for the API fingerprint
          apiStyle: {
            enumValues: {
              values: [{ id: apiStyle }]
            }
          }
        },
        originalId: apiID,
        originalCreateTime: createdTime,
        originalUpdateTime: modifiedTime,
        versions: [
          {
            version: {
              displayName: versionID,
              documentation: {
                externalUri: metadata.links?.[0]?.url || ''
              },
              lifecycle: {
                enumValues: {
                  values: [{ id: lifecycle }]
                }
              }
            },
            originalId: versionID,
            originalCreateTime: createdTime,
            originalUpdateTime: modifiedTime,
            specs: []
          }
        ]
      };

      // If there's a definition (the spec itself), add it
      if (spec.definition) {
        let specContents = spec.definition;
        let specType = 'other';
        let mimeType = 'application/json';
        if (spec.type === 'openapi' || spec.type === 'asyncapi') {

          if (spec.type === 'asyncapi') {
            specType = 'async-api';  // Add this value to the 'system-spec-type' attribute in your hub instance.
          } else {
            specType = 'openapi';
          }

          if (typeof spec.definition === 'object') {
            specContents = JSON.stringify(spec.definition);
            mimeType = 'application/json';
          } else {
            // Try to detect if it's YAML
            try {
              jsYaml.load(spec.definition);
              mimeType = 'text/yaml';
            } catch (e) {
              // Stay with default or json
            }
          }
        } else if (spec.type === 'grpc') {
          specType = 'proto';
          mimeType = 'text/plain'; // Proto files are text
        } else if (spec.type === 'graphql') {
          specType = 'graphql-schema'; // Add this value to the 'system-spec-type' attribute in your hub instance.
          mimeType = 'text/plain';
        } else if (spec.type === 'trpc') {
          specType = 'typescript';  // User needs to add this value to the 'system-spec-type' attribute in the hub.
          mimeType = 'text/typescript';
        }

        apiMetadata.versions[0].specs.push({
          spec: {
            displayName: 'spec',
            contents: {
              contents: Buffer.from(specContents).toString('base64'),
              mimeType: mimeType
            },
            specType: {
              enumValues: {
                values: [{ id: specType }]
              }
            }
          },
          originalId: 'spec',
          originalCreateTime: createdTime,
          originalUpdateTime: modifiedTime
        });
      }

      apiMetadataList.push(apiMetadata);
    }

    return apiMetadataList;
  }
}

module.exports = Translator;
