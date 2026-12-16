/**
 * FransizcaYol - Progress Management Module
 * Handles user progress storage, merging, and admin access control.
 * Data persists in localStorage with key "fr_app_progress".
 * Admin access is restricted to the verified email proqramchi@gmail.com.
 */

/**
 * Checks if a user has content manager access.
 * Only the verified admin email proqramchi@gmail.com receives access.
 *
 * @param {Object} user - User object with email and emailVerified properties
 * @param {string} user.email - The user's email address
 * @param {boolean} user.emailVerified - Whether the email is verified
 * @returns {boolean} true if the user is the verified admin, false otherwise
 */
function hasContentManagerAccess(user) {
  if (!user || !user.email || !user.emailVerified) {
    return false;
  }
  const ADMIN_EMAIL = "proqramchi@gmail.com";
  return user.email === ADMIN_EMAIL && user.emailVerified === true;
}

/**
 * Creates progress helper functions with localStorage integration.
 * @param {Object} localStorageMock - Mock or real localStorage object
 * @returns {{mergeUserProgress: function, loadLocalUserProgress: function}} Helper functions
 */
function createProgressHelpers(localStorageMock) {
  /**
   * Merges completed lessons and preserves the highest remote and local scores.
   * Follows these rules:
   * - XP: takes the higher value between current and new
   * - completedLessonIds: unions both arrays (no duplicates)
   * - bestScores: keeps the highest score for each key
   * - lessonQuizScores: keeps the highest score for each lesson key
   * - verbQuizScores: keeps the highest score for each verb key
   * - unitQuizScores: keeps the highest score for each unit key
   * - delfBestScores: keeps the highest score for each Delf key
   * - zoomPercent: takes the higher value between current and new
   *
   * @param {Object} current - Current progress from server/localStorage
   * @param {Object} newProgress - New progress to merge from user action
   * @returns {Object} Merged progress object
   */
  function mergeUserProgress(current, newProgress) {
    // Handle malformed current.xp - fall back to newProgress.xp
    const currentXp = typeof current.xp === "number" ? current.xp : newProgress.xp;
    const newXp = typeof newProgress.xp === "number" ? newProgress.xp : current.xp;
    const xp = Math.max(currentXp, newXp);

    // Merge completedLessonIds: union of both arrays, preserving order, no duplicates
    const currentLessonIds = Array.isArray(current.completedLessonIds)
      ? current.completedLessonIds
      : [];
    const newLessonIds = Array.isArray(newProgress.completedLessonIds)
      ? newProgress.completedLessonIds
      : [];
    const seen = new Set(currentLessonIds);
    const completedLessonIds = newLessonIds.filter(id => {
      if (!seen.has(id)) {
        seen.add(id);
        return true;
      }
      return false;
    });

    // Merge bestScores: keep highest score for each key
    const bestScores = { ...current.bestScores };
    Object.keys(newProgress.bestScores).forEach(key => {
      const newScore = newProgress.bestScores[key];
      const currentScore = bestScores[key];
      if (typeof newScore === "number" && typeof currentScore === "number") {
        bestScores[key] = Math.max(newScore, currentScore);
      } else if (typeof newScore === "number") {
        bestScores[key] = newScore;
      }
    });

    // Merge lessonQuizScores: keep highest score for each lesson key
    const lessonQuizScores = { ...current.lessonQuizScores };
    Object.keys(newProgress.lessonQuizScores).forEach(key => {
      const newScore = newProgress.lessonQuizScores[key];
      const currentScore = lessonQuizScores[key];
      if (typeof newScore === "number" && typeof currentScore === "number") {
        lessonQuizScores[key] = Math.max(newScore, currentScore);
      } else if (typeof newScore === "number") {
        lessonQuizScores[key] = newScore;
      }
    });

    // Merge verbQuizScores: keep highest score for each verb key
    const verbQuizScores = { ...current.verbQuizScores };
    Object.keys(newProgress.verbQuizScores).forEach(key => {
      const newScore = newProgress.verbQuizScores[key];
      const currentScore = verbQuizScores[key];
      if (typeof newScore === "number" && typeof currentScore === "number") {
        verbQuizScores[key] = Math.max(newScore, currentScore);
      } else if (typeof newScore === "number") {
        verbQuizScores[key] = newScore;
      }
    });

    // Merge unitQuizScores: keep highest score for each unit key
    const unitQuizScores = { ...current.unitQuizScores };
    Object.keys(newProgress.unitQuizScores).forEach(key => {
      const newScore = newProgress.unitQuizScores[key];
      const currentScore = unitQuizScores[key];
      if (typeof newScore === "number" && typeof currentScore === "number") {
        unitQuizScores[key] = Math.max(newScore, currentScore);
      } else if (typeof newScore === "number") {
        unitQuizScores[key] = newScore;
      }
    });

    // Merge delfBestScores: keep highest score for each key
    const delfBestScores = { ...current.delfBestScores };
    Object.keys(newProgress.delfBestScores).forEach(key => {
      const newScore = newProgress.delfBestScores[key];
      const currentScore = delfBestScores[key];
      if (typeof newScore === "number" && typeof currentScore === "number") {
        delfBestScores[key] = Math.max(newScore, currentScore);
      } else if (typeof newScore === "number") {
        delfBestScores[key] = newScore;
      }
    });

    // zoomPercent: take the higher value
    const currentZoom = typeof current.zoomPercent === "number" ? current.zoomPercent : 0;
    const newZoom = typeof newProgress.zoomPercent === "number" ? newProgress.zoomPercent : 0;
    const zoomPercent = Math.max(currentZoom, newZoom);

    return {
      xp,
      completedLessonIds,
      bestScores,
      lessonQuizScores,
      verbQuizScores,
      unitQuizScores,
      delfBestScores,
      zoomPercent
    };
  }

  /**
   * Loads user progress from localStorage, keyed by user ID.
   * If a different account's progress is stored (fr_app_progress_uid mismatch),
   * returns an empty object to prevent cross-account data leakage.
   *
   * @param {string} [accountId] - Optional account ID to check against
   * @returns {Object} Progress object (empty if no progress or different account)
   */
  function loadLocalUserProgress(accountId) {
    try {
      const uid = localStorageMock.getItem("fr_app_progress_uid");
      const completed = JSON.parse(localStorageMock.getItem("fr_app_completed") || "[]");

      // If there's a UID stored and it doesn't match the requested account, return empty
      if (uid && accountId && uid !== accountId) {
        return {};
      }

      // If no UID is stored, or this is the first load, return the completed lessons
      if (!uid) {
        return { completedLessonIds: completed };
      }

      // Return full progress structure
      const storedProgress = localStorageMock.getItem("fr_app_progress");
      if (storedProgress) {
        return JSON.parse(storedProgress);
      }

      return { completedLessonIds: completed };
    } catch (e) {
      console.error("Error loading local progress:", e);
      return {};
    }
  }

  return { mergeUserProgress, loadLocalUserProgress };
}

// Export for Node.js / browser environments
if (typeof module !== "undefined" && module.exports) {
  module.exports = { hasContentManagerAccess, createProgressHelpers };
}

// Export for global browser context
if (typeof window !== "undefined") {
  window.fr_progress = window.fr_progress || {};
  window.fr_progress.hasContentManagerAccess = hasContentManagerAccess;
  window.fr_progress.createProgressHelpers = createProgressHelpers;
}