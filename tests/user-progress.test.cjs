const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const html = fs.readFileSync(path.join(__dirname, "..", "index.html"), "utf8");
const helpersMatch = html.match(/(function mergeProgressScores[\s\S]*?)(?=async function saveUserProgress)/);
assert.ok(helpersMatch, "progress merge helpers should exist in the deployed page");
const createProgressHelpers = (window) => new Function(
	"window",
	`${helpersMatch[1]}; return { mergeUserProgress, loadLocalUserProgress };`
)(window);
const { mergeUserProgress } = createProgressHelpers({ localStorage: { getItem: () => null } });

test("merges completed lessons and preserves the highest remote and local scores", () => {
	const progress = mergeUserProgress({
		xp: 40,
		completedLessonIds: ["lesson-a", "lesson-b"],
		bestScores: { A1: 82, A2: 40 },
		lessonQuizScores: { lessonA: 90 },
		verbQuizScores: { verbA: 72 },
		unitQuizScores: { unitA: 81 },
		delfBestScores: { listening: 18 },
		zoomPercent: 125
	}, {
		xp: 55,
		completedLessonIds: ["lesson-b", "lesson-c"],
		bestScores: { A1: 75, A2: 68 },
		lessonQuizScores: { lessonA: 65, lessonB: 88 },
		verbQuizScores: { verbA: 84 },
		unitQuizScores: { unitA: 78 },
		delfBestScores: { listening: 21, speaking: 16 },
		zoomPercent: 100
	});

	assert.equal(progress.xp, 55);
	assert.deepEqual(progress.completedLessonIds, ["lesson-a", "lesson-b", "lesson-c"]);
	assert.deepEqual(progress.bestScores, { A1: 82, A2: 68 });
	assert.deepEqual(progress.lessonQuizScores, { lessonA: 90, lessonB: 88 });
	assert.deepEqual(progress.verbQuizScores, { verbA: 84 });
	assert.deepEqual(progress.unitQuizScores, { unitA: 81 });
	assert.deepEqual(progress.delfBestScores, { listening: 21, speaking: 16 });
	assert.equal(progress.zoomPercent, 125);
});

test("ignores malformed score maps and completed lesson values", () => {
	const progress = mergeUserProgress({
		xp: "100",
		completedLessonIds: ["lesson-a", 3, ""],
		bestScores: { A1: 40, invalid: Infinity, negative: -1 }
	}, {
		xp: 20,
		completedLessonIds: ["lesson-a", "lesson-b"],
		bestScores: ["not", "a", "map"],
		zoomPercent: 200
	});

	assert.equal(progress.xp, 20);
	assert.deepEqual(progress.completedLessonIds, ["lesson-a", "lesson-b"]);
	assert.deepEqual(progress.bestScores, { A1: 40 });
	assert.equal(progress.zoomPercent, 200);
});

test("does not merge browser progress owned by a different signed-in account", () => {
	const values = new Map([
		["fr_app_progress_uid", "account-a"],
		["fr_app_completed", JSON.stringify(["lesson-a"])]
	]);
	const helpers = createProgressHelpers({
		localStorage: {
			getItem: (key) => values.get(key) ?? null
		}
	});

	assert.deepEqual(helpers.loadLocalUserProgress("account-b"), {});
	assert.deepEqual(helpers.loadLocalUserProgress("account-a").completedLessonIds, ["lesson-a"]);
});
