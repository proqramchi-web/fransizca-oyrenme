<div align="center">

<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />

  <h1>Built with AI Studio</h2>

  <p>The fastest path from prompt to production with Gemini.</p>

  <a href="https://aistudio.google.com/apps">Start building</a>

</div>

## User progress storage

Learning progress is stored in Firestore at `userProgress/{Firebase Auth UID}` after a verified Google sign-in. Local storage remains available offline and is merged into the signed-in user's cloud record on the next online sign-in. Completed lessons are combined and existing best scores are kept.

Firestore security rules are managed outside this static site. Add the following match inside the existing `match /databases/{database}/documents` block in the rules for the Firestore database configured in `index.html`; merge it with the existing rules rather than replacing them:

```text
match /userProgress/{userId} {
  allow read: if request.auth != null && request.auth.uid == userId;
  allow create: if request.auth != null
    && request.auth.uid == userId
    && request.resource.data.userId == userId;
  allow update: if request.auth != null
    && request.auth.uid == userId
    && resource.data.userId == userId
    && request.resource.data.userId == userId;
}
```

Publish the merged rules in Firebase Console or through the project's existing Firebase deployment workflow before launch. This keeps each progress document readable and writable only by its owner and intentionally disallows deletion through the client.

## Content-management access

Only a verified Firebase Auth account whose email exactly matches `proqramchi@gmail.com` is shown the word/phrase editing tabs and full-screen live page editor. The sign-in action is labeled **Hesaba daxil ol**; after sign-in, account and authorized content-management links are grouped under **Ayarlar**. Other existing admin tools continue to use their existing admin authorization.

There is no Firestore rules file in this repository. For server-side enforcement, put this helper inside the existing `match /databases/{database}/documents` block:

```text
function isContentManager() {
  return request.auth != null
    && request.auth.token.email == "proqramchi@gmail.com"
    && request.auth.token.email_verified == true;
}
```

In the existing `match /vocabItems/{itemId}` and `match /pageEdits/{editId}` blocks, replace their existing write grants (`allow write` or `allow create, update, delete`) with:

```text
allow create, update, delete: if isContentManager();
```

Keep the existing read grants. Firestore combines matching `allow` statements with OR, so also narrow or remove any broader wildcard write grant that covers either collection; adding the restrictions alongside a broader grant does not restrict access. Publish the merged rules in Firebase Console for the configured Firestore database. Rules are not published by this repository change.
