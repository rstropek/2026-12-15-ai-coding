// Azure resources for Wichteln. Run once by hand, the pipeline only ships new images:
//   az group create -n RG-Wichteln -l swedencentral
//   az deployment group create -g RG-Wichteln -f infra/main.bicep

param location string = resourceGroup().location

@description('Subject of the GitHub OIDC token that may deploy. This repository uses immutable subjects, which contain the owner and repository IDs.')
param githubSubject string = 'repo:rstropek@2341573/2026-12-15-ai-coding@1497449590:ref:refs/heads/live-demo'

var suffix = take(uniqueString(resourceGroup().id), 6)

var acrPull = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '7f951dda-4ed3-4680-a7ca-43fe172d538d')
var acrPush = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', '8311e382-0749-4cb8-b61a-304f252e45ec')
var websiteContributor = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'de139f84-1756-47ae-9be6-808fbbe84772')

resource registry 'Microsoft.ContainerRegistry/registries@2025-04-01' = {
  name: 'acrwichteln${suffix}'
  location: location
  sku: { name: 'Basic' }
  properties: {
    adminUserEnabled: false
    // App Service pulls with an ARM token of its managed identity
    policies: { azureADAuthenticationAsArmPolicy: { status: 'enabled' } }
  }
}

resource plan 'Microsoft.Web/serverfarms@2024-11-01' = {
  name: 'plan-wichteln'
  location: location
  kind: 'linux'
  sku: { name: 'B1' }
  properties: { reserved: true }
}

resource app 'Microsoft.Web/sites@2024-11-01' = {
  name: 'wichteln-${suffix}'
  location: location
  kind: 'app,linux,container'
  identity: { type: 'SystemAssigned' }
  properties: {
    serverFarmId: plan.id
    httpsOnly: true
    siteConfig: {
      // The pipeline replaces this with the tag of the commit
      linuxFxVersion: 'DOCKER|${registry.properties.loginServer}/wichteln:latest'
      acrUseManagedIdentityCreds: true
      alwaysOn: true
      http20Enabled: true
      minTlsVersion: '1.2'
      ftpsState: 'Disabled'
      appSettings: [
        { name: 'WEBSITES_PORT', value: '3000' }
        { name: 'WEBSITES_ENABLE_APP_SERVICE_STORAGE', value: 'false' }
      ]
    }
  }
}

// Used by GitHub Actions, without any stored password
resource deployer 'Microsoft.ManagedIdentity/userAssignedIdentities@2024-11-30' = {
  name: 'id-wichteln-github'
  location: location

  resource github 'federatedIdentityCredentials' = {
    name: 'github-live-demo'
    properties: {
      issuer: 'https://token.actions.githubusercontent.com'
      subject: githubSubject
      audiences: ['api://AzureADTokenExchange']
    }
  }
}

resource appPullsImages 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(registry.id, app.id, acrPull)
  scope: registry
  properties: {
    roleDefinitionId: acrPull
    principalId: app.identity.principalId
    principalType: 'ServicePrincipal'
  }
}

resource deployerPushesImages 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(registry.id, deployer.id, acrPush)
  scope: registry
  properties: {
    roleDefinitionId: acrPush
    principalId: deployer.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

resource deployerUpdatesApp 'Microsoft.Authorization/roleAssignments@2022-04-01' = {
  name: guid(app.id, deployer.id, websiteContributor)
  scope: app
  properties: {
    roleDefinitionId: websiteContributor
    principalId: deployer.properties.principalId
    principalType: 'ServicePrincipal'
  }
}

output registryName string = registry.name
output appName string = app.name
output appUrl string = 'https://${app.properties.defaultHostName}'
output deployerClientId string = deployer.properties.clientId
