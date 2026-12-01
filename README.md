# datadog-cdk

CDK constructs for the [DataDog CFN resources](https://github.com/DataDog/datadog-cloudformation-resources).

> In order to use these resources, you need to ensure that they are configured
> in your environment. See instructions in the above repo.

Currently supports AWS CDK v2 [^1] on the following resource types:

- `Datadog::Dashboards::Dashboard`
- `Datadog::Monitors::Monitor`
- `Datadog::Monitors::Downtime`
- `Datadog::IAM::User`
- `Datadog::SLOs::SLO`
  - `Creator` attribute not directly supported (use an escape hatch)

[^1]: v1 support is present via the v1.0.0 release of the package

## Default tags

`CfnMonitor` and `CfnSlo` add these tags after any tags you pass:

- `source:datadog-cdk-construct`
- `datadog-cdk-version:<major version>`
- `cdk-stack:<stack name, lowercased>`

If you already pass a tag with one of these keys, your value is kept. The version tag holds only the major version, so minor and patch upgrades don't update your resources.

To turn the tags off for one resource, pass `defaultTags: false`. To turn them off for an app, a stack or any other part of the construct tree, set the CDK context key `@cultureamp/datadog-cdk:defaultTags` to `false`, for example in `cdk.json`. A `defaultTags` prop overrides the context key.

Dashboards, downtimes and users get no default tags. The Datadog dashboard API accepts only `team:` tags, and a downtime's tags select the monitors it mutes.

## Status

This package is currently released as a public package on the Github NPM repository.

Contributions welcome for:

- [ ] unit tests for all L1 constructs
- [ ] integration tests for all L1 constructs

## Contributing

Contributions are welcome: be sure to open an issue though before embarking on
any large-scale endeavours!

## Publishing

Publishing requires a GH token in the environment named `GITHUB_REGISTRY_PUBLISH_TOKEN`. It requires `repo` and `write:packages` permissions.

```shell
pnpm run prebuildpackage
npm publish
```
