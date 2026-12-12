import { join } from "path"
import { readFileSync } from "fs"
import { VERSION } from "../src/version"

test("src/version.ts matches package.json (run `pnpm run write-version`)", () => {
  const pkg = JSON.parse(
    readFileSync(join(__dirname, "..", "package.json"), "utf8"),
  )
  expect(VERSION).toEqual(pkg.version)
})
