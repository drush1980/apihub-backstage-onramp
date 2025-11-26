const Translator = require('./lib/translator');
const fs = require('fs');

// Mock Backstage entities
const mockEntities = [
  {
    metadata: {
      name: 'petstore-api',
      title: 'Petstore API',
      description: 'A sample Petstore API',
      createdAt: '2023-01-01T00:00:00Z',
      updatedAt: '2023-01-02T00:00:00Z',
      links: [{ url: 'https://example.com/docs' }]
    },
    spec: {
      type: 'openapi',
      owner: 'team-a',
      lifecycle: 'production',
      definition: {
        openapi: '3.0.0',
        info: {
          title: 'Petstore API',
          version: '1.0.0'
        }
      }
    }
  },
  {
    metadata: {
      name: 'user-service',
      title: 'User Service',
      description: 'User management service',
      createdAt: '2023-01-03T00:00:00Z',
      updatedAt: '2023-01-04T00:00:00Z'
    },
    spec: {
      type: 'grpc',
      owner: 'team-b',
      lifecycle: 'experimental',
      definition: 'syntax = "proto3"; service UserService { rpc GetUser(UserRequest) returns (UserResponse); }'
    }
  }
];

console.log('Running translation test...');
const apiMetadata = Translator.translate(mockEntities);

console.log(JSON.stringify(apiMetadata, null, 2));

if (apiMetadata.length !== 2) {
  console.error(`Expected 2 APIs, got ${apiMetadata.length}`);
  process.exit(1);
}

const petstore = apiMetadata.find(m => m.api.displayName === 'Petstore API');
if (!petstore) {
  console.error('Petstore API not found');
  process.exit(1);
}
if (petstore.api.apiStyle.enumValues.values[0].id !== 'rest') {
  console.error('Petstore API style should be rest');
  process.exit(1);
}

if (petstore.versions[0].version.lifecycle.enumValues.values[0].id !== 'production') {
  console.error('Petstore API lifecycle should be production');
  process.exit(1);
}

const userService = apiMetadata.find(m => m.api.displayName === 'User Service');
if (!userService) {
  console.error('User Service not found');
  process.exit(1);
}
if (userService.api.apiStyle.enumValues.values[0].id !== 'grpc') {
  console.error('User Service API style should be grpc');
  process.exit(1);
}
if (userService.versions[0].specs[0].spec.specType.enumValues.values[0].id !== 'proto') {
  console.error('User Service spec type should be proto');
  process.exit(1);
}

if (userService.versions[0].version.lifecycle.enumValues.values[0].id !== 'development') {
  console.error('User Service lifecycle should be development');
  process.exit(1);
}

console.log('Translation test passed!');
