# Setting up The Long Race (one time, about 15 minutes)

You need to do three things yourself, because they happen in your own accounts. Everything else
(building, deploying, updating the server) then runs by itself every time a change is merged.

The game lives at **https://attila8080.github.io/long-race/** once step 2 is done.

## 1. Merge the pull request

1. Open the pull request (the link is in the Claude thread).
2. Scroll to the bottom and press **Merge pull request**, then **Confirm merge**.

## 2. Switch on GitHub Pages (the web address for the game)

1. Open https://github.com/Attila8080/long-race/settings/pages
2. Under **Build and deployment**, set **Source** to **GitHub Actions**. (Not "Deploy from a branch".)
3. That's it: nothing else on that page needs changing.

## 3. Give the repository your Cloudflare keys (the server phones connect through)

The relay is a small free Cloudflare Worker, like Brinkline's, but its own one, called `long-race-relay`.
It never touches Brinkline's server. You already have a Cloudflare account from Brinkline, so you only
need the same two values again. GitHub cannot show you Brinkline's saved secrets, so make a fresh token:

**a. Copy your Account ID**
1. Open https://dash.cloudflare.com and choose **Workers & Pages** in the left menu (it may sit under **Compute**).
2. Find **Account ID** on the right (further down on a phone) and press **Copy**. Paste it in a note for a moment.

**b. Make a deploy token**
1. Open https://dash.cloudflare.com/profile/api-tokens and press **Create Token**.
2. Next to **Edit Cloudflare Workers**, press **Use template**.
3. Under **Account Resources** pick your account; leave **Zone Resources** on **All zones**.
4. Press **Continue to summary**, then **Create Token**, then **Copy**. (Cloudflare shows it only once.)

**c. Save both in GitHub**
1. Open https://github.com/Attila8080/long-race/settings/secrets/actions
2. **New repository secret**: Name `CLOUDFLARE_API_TOKEN`, Secret: the token. Press **Add secret**.
3. **New repository secret**: Name `CLOUDFLARE_ACCOUNT_ID`, Secret: the Account ID. Press **Add secret**.
4. Delete your note.

## 4. Publish

1. Open https://github.com/Attila8080/long-race/actions/workflows/pages.yml
2. Press **Run workflow**, then the green **Run workflow** button.
3. Wait about two minutes for the green tick. Both the game and its server are now live.

If it goes red, open the run, click the red step, and paste the last lines into the Claude thread.

## 5. Play

1. On the TV (laptop on HDMI, a Mac or iPad on AirPlay, or Edge on the Xbox) open
   https://attila8080.github.io/long-race/ and press **Settings**, then **Full screen**.
   Sound, music, picture, the room code and ending a game are all in **Settings** too, on the TV and on every phone.
2. Everyone scans the QR code with their iPhone camera, types their name and picks a team.
   No camera? Open the game address on the phone, tap **Join a game**, then tap the room code letters shown on the TV
   (the same letter picker as Brinkline). Anyone already in can tap **Share the room link**.
   **Friends** (same as Brinkline): each phone has a 6-letter friend code. Add each other once, and after that you
   see who is online, can **Invite** friends into your race from the lobby, or **Ask to join** theirs.
   Mix the ages: a grandparent and a child on one team works best.
3. Press **Start the race** on the TV or on any phone.

Tips
- The first click on the TV turns the sound on (browsers insist on it).
- A phone that locks its screen rejoins by itself when it is unlocked. A team with no phone left gets its moves played after a short wait.
- If the TV page is reloaded, it offers **Resume**: the race carries on in the same room and phones come back on their own.
- **+ Computer team** fills an empty team, handy for trying it out alone. `?bots=2` on the TV address starts with two.
- Game length: **Short** (2 presents each), **Normal** (3), **Long** (4).
