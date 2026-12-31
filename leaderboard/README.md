# Connecting the leaderboard

The game is plain files, so shared scores need a small online database. This uses Firebase's free plan. Menu names in the Firebase console change now and then, so look for the nearest match.

1. Go to https://console.firebase.google.com and create a project. You can say no to Analytics.
2. Open **Realtime Database**, choose **Create database**, pick the closest location (Singapore for India) and start in **locked mode**.
3. Open its **Rules** tab, replace everything with the contents of [database.rules.json](database.rules.json) and press **Publish**.
4. Open **Authentication**, press **Get started**, and under **Sign-in method** switch on **Anonymous**.
5. Open **Project settings** (the gear), and under **Your apps** add a **Web** app. It shows a `firebaseConfig` with an `apiKey` and a `databaseURL`.
6. Put those two in the first line of code in [board.js](../board.js): `url` is the `databaseURL`, `key` is the `apiKey`.

Those two values are not secrets. Every web page that uses Firebase shows them; the rules decide what a player may do.

## What is stored

A nickname, a best score, the chosen runner and the time. There are no emails or passwords: each device gets an anonymous account so that nobody can change anyone else's score. **Delete my entry**, under Ranks, deletes the player's entry and account.

## Looking after it

- To remove a rude name or an impossible score, open **Realtime Database**, find it under `scores` and delete it.
- The rules stop players from editing or deleting each other's scores, but the score itself is counted on the player's own device. Someone who knows how could still send in a made-up score for themselves.
