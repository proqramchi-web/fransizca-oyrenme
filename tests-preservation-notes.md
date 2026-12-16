Test Preservation Notes for FransizcaYol Reorganization

ISSUE: The existing tests (.test.cjs files) read functions directly from index.html using regex patterns. After splitting data into separate files, these functions must still exist in index.html for the tests to pass.

TEST 1: admin-access.test.cjs
- Pattern searched: /var BOOTSTRAPPED_ADMIN_EMAIL = "proqramchi\.com";\s*function hasContentManagerAccess\(user\) {[\s\S]*?\n\}/
- Uses: new Function(accessMatch[0]) to create hasContentManagerAccess function
- Requires in index.html:
  1. `var BOOTSTRAPPED_ADMIN_EMAIL = "proqramchi@gmail.com";` (note: test uses proqramchi\.com with escaped dot)
  2. `function hasContentManagerAccess(user) { ... }` function definition

TEST 2: user-progress.test.cjs
- Pattern 1: /(function mergeProgressScores[\s\S]*?)(?=async function saveUserProgress)/
  - Captures function mergeProgressScores text
  - Wraps it: new Function("window", `${helpersMatch[1]}; return { mergeUserProgress, loadLocalUserProgress }`)
  - Requires in index.html: function mergeProgressScores(...) { ... }
- Pattern 2: Also checks for async function saveUserProgress existence

CURRENT STATUS:
- js/progress.js has been created with:
  - hasContentManagerAccess(user) ✓
  - createProgressHelpers(localStorageMock) ✓ 
  - mergeUserProgress(current, newProgress) ✓
- But these functions are NOT in index.html, so tests will fail

SOLUTIONS:

OPTION A: Add function definitions to index.html
- Add var BOOTSTRAPPED_ADMIN_EMAIL = "proqramchi@gmail.com"; near the top of <script> section
- Add function hasContentManagerAccess(user) { ... } somewhere in index.html
- Add function mergeProgressScores(...) { ... } somewhere in index.html (name must match test regex)
- Then add <script src="js/progress.js"></script> at the end of index.html

OPTION B: Modify the test files (NOT recommended - user said to preserve tests)
- Would break the "preserve existing tests" requirement

OPTION C: Add script tag to load js/progress.js AND keep minimal function stubs in index.html
- Add <script src="js/progress.js"></script> at end of index.html
- Keep the variable and function names that the tests expect
- The progress.js functions will override/coexist with any similarly-named functions

RECOMMENDED APPROACH: Option A
- Minimal changes to index.html to keep tests passing
- Add the three required items:
  1. BOOTSTRAPPED_ADMIN_EMAIL variable
  2. hasContentManagerAccess function  
  3. mergeProgressScores function
- Then add script tag for js/progress.js
- The progress.js can redefine these functions or the index.html versions can call the js versions

NEXT STEPS:
1. Read specific sections of index.html to find where to insert the required code
2. Add the three required code snippets to index.html
3. Add <script src="js/progress.js"></script> at the end
4. Verify tests pass
