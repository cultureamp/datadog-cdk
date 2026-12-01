import * as cdk from "aws-cdk-lib"
import type * as constructs from "constructs"
import { join } from "path"
import { readFileSync } from "fs"

export const DEFAULT_TAGS_CONTEXT_KEY = "@cultureamp/datadog-cdk:defaultTags"

// Resolves from both src/ (tests) and dist/ (published package).
// Major only: a minor or patch release must not update every deployed resource.
const MAJOR_VERSION: string = JSON.parse(
  readFileSync(join(__dirname, "..", "package.json"), "utf8"),
).version.split(".")[0]

const tagKey = (tag: string) => tag.split(":")[0]

/**
 * Appends `source`, `datadog-cdk-version` and `cdk-stack` tags to `tags`.
 * Skips a default whose key the caller already uses. `enabled` overrides the
 * `@cultureamp/datadog-cdk:defaultTags` context value.
 */
export function withDefaultTags(
  scope: constructs.Construct,
  tags: string[] | undefined,
  enabled?: boolean,
): string[] | undefined {
  const context = scope.node.tryGetContext(DEFAULT_TAGS_CONTEXT_KEY)
  const on = enabled ?? !(context === false || context === "false")
  if (!on || (tags && cdk.Token.isUnresolved(tags))) {
    return tags
  }

  const stackName = cdk.Stack.of(scope).stackName
  const defaults = [
    "source:datadog-cdk-construct",
    `datadog-cdk-version:${MAJOR_VERSION}`,
    // Datadog stores tags lowercased; matching that keeps drift detection clean.
    ...(cdk.Token.isUnresolved(stackName)
      ? []
      : [`cdk-stack:${stackName.toLowerCase()}`]),
  ]
  const used = new Set((tags ?? []).map(tagKey))
  return [...(tags ?? []), ...defaults.filter(t => !used.has(tagKey(t)))]
}
