import * as cdk from "aws-cdk-lib"
import {
  CfnMonitor,
  CfnMonitorPropsType,
  CfnSlo,
  CfnSloPropsType,
  ThresholdTimeframe,
} from "../src"
import { Construct } from "constructs"
import { Template } from "aws-cdk-lib/assertions"
import { readFileSync } from "fs"
import { join } from "path"

const MAJOR = JSON.parse(
  readFileSync(join(__dirname, "..", "package.json"), "utf8"),
).version.split(".")[0]

const DEFAULTS = [
  "source:datadog-cdk-construct",
  `datadog-cdk-version:${MAJOR}`,
  "cdk-stack:teststack",
]

const CONTEXT_KEY = "@cultureamp/datadog-cdk:defaultTags"

type Extra = { tags?: string[]; defaultTags?: boolean }

const cases: [string, string, (scope: Construct, extra: Extra) => void][] = [
  [
    "CfnMonitor",
    CfnMonitor.CFN_RESOURCE_TYPE_NAME,
    (scope, extra) =>
      new CfnMonitor(scope, "Resource", {
        query: "avg(last_5m):avg:system.cpu.user{*} > 90",
        type: CfnMonitorPropsType.METRIC_ALERT,
        ...extra,
      }),
  ],
  [
    "CfnSlo",
    CfnSlo.CFN_RESOURCE_TYPE_NAME,
    (scope, extra) =>
      new CfnSlo(scope, "Resource", {
        name: "TestSlo",
        thresholds: [{ target: 99, timeframe: ThresholdTimeframe.VALUE_7D }],
        type: CfnSloPropsType.METRIC,
        ...extra,
      }),
  ],
]

const synthTags = (
  make: (scope: Construct, extra: Extra) => void,
  type: string,
  extra: Extra = {},
  context?: Record<string, unknown>,
) => {
  const app = new cdk.App({ context })
  const stack = new cdk.Stack(app, "TestStack")
  make(stack, extra)
  const resources = Template.fromStack(stack).findResources(type)
  return Object.values(resources)[0].Properties.Tags
}

describe.each(cases)("Given a %s", (_name, type, make) => {
  test("When no tags are given, then it adds the default tags", () => {
    expect(synthTags(make, type)).toEqual(DEFAULTS)
  })

  test("When tags are given, then it keeps them first and adds the defaults", () => {
    expect(synthTags(make, type, { tags: ["team:sre", "env:prod"] })).toEqual([
      "team:sre",
      "env:prod",
      ...DEFAULTS,
    ])
  })

  test("When a tag uses a default key, then the caller's value wins", () => {
    expect(synthTags(make, type, { tags: ["source:custom"] })).toEqual([
      "source:custom",
      ...DEFAULTS.slice(1),
    ])
  })

  test("When defaultTags is false, then it adds no tags", () => {
    expect(
      synthTags(make, type, { tags: ["team:sre"], defaultTags: false }),
    ).toEqual(["team:sre"])
    expect(synthTags(make, type, { defaultTags: false })).toBeUndefined()
  })

  test.each([false, "false"])(
    "When the context key is %p, then it adds no tags",
    value => {
      expect(
        synthTags(make, type, {}, { [CONTEXT_KEY]: value }),
      ).toBeUndefined()
    },
  )

  test("When the prop is true and the context is false, then the prop wins", () => {
    expect(
      synthTags(make, type, { defaultTags: true }, { [CONTEXT_KEY]: false }),
    ).toEqual(DEFAULTS)
  })

  test("When the props are read back, then they hold only the caller's tags", () => {
    const stack = new cdk.Stack(new cdk.App(), "TestStack")
    make(stack, { tags: ["team:sre"] })
    const resource = stack.node.findChild("Resource") as CfnMonitor | CfnSlo
    expect(resource.props.tags).toEqual(["team:sre"])
  })

  test("When tags are an unresolved token, then it passes them through unchanged", () => {
    const stack = new cdk.Stack(new cdk.App(), "TestStack")
    const param = new cdk.CfnParameter(stack, "Tags", {
      type: "CommaDelimitedList",
    })
    make(stack, { tags: param.valueAsList })
    const resources = Template.fromStack(stack).findResources(type)
    expect(Object.values(resources)[0].Properties.Tags).toEqual({ Ref: "Tags" })
  })

  test("When the stack name is an unresolved token, then it leaves out cdk-stack", () => {
    const parent = new cdk.Stack(new cdk.App(), "TestStack")
    const nested = new cdk.NestedStack(parent, "Nested")
    make(nested, {})
    const resources = Template.fromStack(nested).findResources(type)
    expect(Object.values(resources)[0].Properties.Tags).toEqual(
      DEFAULTS.slice(0, 2),
    )
  })
})
