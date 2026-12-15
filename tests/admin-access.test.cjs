const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const accessMatch = html.match(/var BOOTSTRAPPED_ADMIN_EMAIL = "proqramchi@gmail\.com";\s*function hasContentManagerAccess\(user\) \{[\s\S]*?\n\}/);
assert.ok(accessMatch, "content manager access check should exist in the deployed page");
const hasContentManagerAccess = new Function(
	`${accessMatch[0]}; return hasContentManagerAccess;`
)();

test("only the verified configured email receives content-manager access", () => {
	assert.equal(hasContentManagerAccess({ email: "proqramchi@gmail.com", emailVerified: true }), true);
	assert.equal(hasContentManagerAccess({ email: "proqramchi@gmail.com", emailVerified: false }), false);
	assert.equal(hasContentManagerAccess({ email: "other@gmail.com", emailVerified: true }), false);
	assert.equal(hasContentManagerAccess({ email: "PROQRAMCHI@gmail.com", emailVerified: true }), false);
	assert.equal(hasContentManagerAccess(null), false);
});
