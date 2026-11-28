# Plus One Classroom – AI Teacher Portal

A spoken, interactive CBSE Class XI (Plus One) classroom with four AI teachers:

| Subject | Teacher |
|---|---|
| Physics | Ms. Sreeja Dhanesh |
| Chemistry | Ms. Jimisha |
| Mathematics | Ms. Zubaidha |
| Computer Science | Ms. Dhivya Ramesh |

Student: **Sandra** (set in `CONFIG.studentName`; every teacher greets her by name from the first class).

The student picks a subject and that teacher starts the class straight away, greeting the student by name. From the next class on, the teacher recaps the last class, asks about homework and doubts, and clears doubts slowly. After every class a progress note is saved automatically.

All teachers are always very calm, gentle and patient, and speak slowly.

## How a class works
The teachers teach like experienced school teachers, not like a quiz:
**Explain the concept → Demonstrate step by step → Worked examples → Clear doubts → Guided practice → Independent practice → Revision → Chapter test → Feedback.**
- **Start of every class:** "Which chapter would you like to study today, or shall we continue from where we stopped in our previous class?" Continuing begins with a short recap and a doubts check.
- **Lesson plan:** a new chapter starts with an introduction and a lesson plan from the textbook. The chapter is spread over several class periods of about 40 minutes (`CONFIG.periodMinutes`).
- **Teaching:** every topic is taught from the fundamentals (what, why, how, where), with derivations, worked examples from easy to exam level, alternative methods, common mistakes, tips, tricks and mnemonics.
- **The board:** teachers speak and also write on a green board on screen (formulas, derivations, worked steps, diagrams, revision notes, question papers). The board is not read aloud.
- **Chalk drawings:** when a picture helps, the teacher draws it on the board (free-body diagrams, graphs, circuits, structures, mechanisms, geometry figures, flowcharts, logic gates). It appears stroke by stroke in chalk colours. Drawings are shown, not read aloud, and the teacher explains them part by part.
- **Buttons:** Continue ▶, Explain again, Another example, I have a doubt, Tip / trick. Sandra can also tap 🎤 at any time to interrupt the teacher.
- **📷 Photos:** Sandra can send photos of her notebook (up to 5 at once) for practice answers and chapter tests. The teacher marks them like a CBSE examiner.
- **Master teachers:** the NCERT book sets what is taught and its order; each teacher teaches it as a master of the subject, with the reasons behind ideas, connections across chapters, real-world uses, extra examples and higher-level questions (marked "extra" when beyond the syllabus).
- **End-of-class Q&A:** every class ends with 4 to 6 spoken questions on that day's topics, one at a time. Wrong answers are re-explained and checked again, and the result goes into the learning record. **End** starts the questions; **Finish now** skips them.
- **Homework check:** homework questions are saved in the learning record. At the start of the next class in that subject, before anything else, the teacher asks Sandra to upload it (📷 photo or typed answers), marks every answer the CBSE way and saves the score. A yellow **Upload homework** bar shows until it is checked.
- **Understanding first:** the teacher never moves on until Sandra shows she understands; weak points are checked again at the start of the next class.
- **Chapter test (always held):** after the last topic, the teacher gives a summary, revision notes, important questions and a 26-mark CBSE-pattern test (Sections A–E), then marks it, explains every lost mark and reteaches weak areas.
- **📒 Learning record:** one record per subject, updated after every class. It holds chapters with lesson plans, topics done, where to continue, chapter test scores, strengths, weak areas, revision needed and class notes. Open it from 📒 on the home screen.
- **Cost:** detailed teaching means longer replies, so each class uses more Claude tokens and more ElevenLabs characters than before.

The whole portal is one file, `index.html`. It runs on GitHub Pages with no server.

---

## Keeping costs low
- **Claude prompt caching:** the teacher instructions, the chapter list, the textbook chapter, Sandra's learning record and the class so far are sent as cached blocks. After the first reply, Claude bills these at about a tenth of the normal input price. The cache lasts about 5 minutes between replies.
- **No changing text up front:** the class clock travels inside Sandra's messages, so the cached part stays the same all class. The teacher's own drawings are kept in the class history as a short label, not the full drawing.
- **Cheaper model for bookkeeping:** the learning record after each class is written with Claude Haiku (`CONFIG.recordModel`). Teaching stays on Sonnet.
- **ElevenLabs Flash v2.5:** 0.5 credit per character instead of 1 (`CONFIG.elevenModel`).
- **Free voices switch:** Settings ⚙︎ → ElevenLabs voices → turn off to use the free device voices for everyone.
- **Usage this month:** Settings ⚙︎ shows Claude replies, tokens and ElevenLabs characters. Exact bills are in console.anthropic.com → Usage and elevenlabs.io → Usage.
- **Spending limits (recommended):** set a monthly limit in console.anthropic.com → Settings → Limits, and a credit limit on the ElevenLabs key (API keys → Edit → Usage limits).

## Sign in with Google (recommended)
With the **classroom server** set up, nobody is asked for API keys. Sandra just signs in with her Gmail on any device, and her learning record and the textbooks follow her everywhere. Only Gmail addresses you approve can get in. See **[server/README.md](server/README.md)** for the one-time setup (Google Cloud + Cloudflare, both free).

Until `CONFIG.apiBase` and `CONFIG.googleClientId` are filled in, the portal keeps working the old way (API key and books entered on each device), described below.

## 1. Get a Claude API key
1. Go to **console.anthropic.com** and sign in.
2. Add billing credit (API usage is billed separately from a Claude subscription).
3. Optional: set a monthly **spend limit** under Billing.
4. **API Keys → Create Key**, and copy it (it starts with `sk-ant-`).

Never put the key in GitHub. You enter it in the portal; it stays in that browser only.

## 2. Put the portal on GitHub Pages
1. On github.com, click **New repository**.
   Name: `plusone-classroom`. Visibility: **Public** (free GitHub Pages needs public, or a paid plan for private). Click **Create repository**.
2. Click **uploading an existing file**, drag in `index.html` and `README.md`, then **Commit changes**.
3. Go to **Settings → Pages**.
   Source: **Deploy from a branch**. Branch: **main**, folder **/ (root)**. Click **Save**.
4. Wait 1–2 minutes. The portal is live at:
   `https://<your-github-username>.github.io/plusone-classroom/`

## 3. First use on each device
1. Open the link in **Chrome** (Android, Windows, Mac). iPhone Safari works, but its voice input is less reliable, so typing may be needed.
2. Paste the API key and tap **Save and continue**.
3. Tap a subject. Allow the **microphone** when asked.
4. Talk to the teacher. When voice is on, the teacher speaks and then the mic opens automatically, like a live class. You can also type.
5. Tap **End** to finish. The teacher says goodbye and the class notes are saved.

## 4. Changing teacher names, voices or the model
Open `index.html` on GitHub (pencil icon to edit) and find the `CONFIG` section near the top of the script:
- `studentName` (leave it empty `""` and each teacher asks the name in the first class)
- `name`, `title` ("Sir" or "Ma'am"), `gender` (picks a male or female device voice)
- `personality`, and the subject `rules`
- `voiceIndex`, `pitch` and `rate` to make each teacher sound different
- `model` (default `claude-sonnet-5-5`)

Commit the change. GitHub Pages updates in about a minute.

## 5. NCERT textbooks (book pack)
The teachers can teach from the actual NCERT Class XI textbooks: Physics Parts 1–2, Chemistry Parts 1–2, Mathematics and Computer Science, 48 chapters in all.
- The textbook text is in a separate file, **plusone-ncert-books.json**. It is **not** in this public repo, because NCERT's books shouldn't be republished on a public website.
- On each device, go to **Settings ⚙︎ → NCERT textbooks → Load book pack** and pick that file. It stays in that browser and is only sent to Claude during a class.
- In class, the teacher asks for the chapter (or the student picks it from the chapter menu at the top). From then on the teacher teaches from that chapter's book text: same section order, NCERT definitions, book examples and exercises.
- The next class automatically continues with the same chapter.
- The book text is cached during a class, so after the first turn each reply costs much less. The largest chapter (Chemistry Unit 6, Equilibrium) is about 38,000 tokens.

## 6. Indian English voices
- Teachers always speak in **Indian English** (en-IN). The portal picks an Indian female voice for each teacher automatically and spreads the teachers across the Indian voices the device has.
- **Settings (⚙︎) → Teacher voices** lists the voices on the device (Indian ones marked 🇮🇳). Choose one per teacher and tap ▶ to hear it.
- If the device has no Indian English voice, Settings shows a warning with the steps to install one:
  - **Android:** Settings → Accessibility (or General management) → Text-to-speech → Google → Install voice data → English (India)
  - **Windows:** Settings → Time & language → Speech → Add voices → English (India). Microsoft Edge also has natural Indian voices (Neerja).
  - **iPhone/iPad:** Settings → Accessibility → Spoken Content → Voices → English → India
  - **Mac:** System Settings → Accessibility → Spoken Content → System voice → Manage voices → English (India)

## 7. ElevenLabs voices (custom teacher voices)
Any teacher can use a custom ElevenLabs voice instead of the device voice. The Computer Science teacher (Ms. Dhivya Ramesh) uses "Voice 1.4 – bright and confident South Indian" (voice ID `bJwjNuZsEhetRwTw9H4u`, already built in). On each device you only need to enter the ElevenLabs API key.
1. In ElevenLabs, make sure the voice is saved in **My Voices**. A Voice Design preview must be saved before it gets a voice ID.
2. Copy the **voice ID** (My Voices → ⋯ → Copy voice ID) and create an **API key** (Developers → API keys).
3. In the portal: **Settings ⚙︎ → ElevenLabs voices**. Paste the API key, paste the voice ID next to the teacher, tap **Save**, then tap ▶ to hear it.
- To make a voice the default on every device, put its ID in `elevenVoiceId` for that teacher in `CONFIG`. Voice IDs are not secret; the API key is, so it is only entered in Settings.
- ElevenLabs bills by characters spoken, so check your plan's allowance.
- If ElevenLabs is unreachable (wrong key, used up, offline), the teacher automatically switches to the device's Indian English voice and the class carries on.

## 8. How the memory works
- Memory (student name and the class notes) is stored in the **browser** of each device.
- The teacher receives the student's name, the date of the last class and the last three notes for that subject, so it can say "Yesterday we learned…".
- If the page is closed without tapping End, the notes are written when the next class starts.
- **Settings (⚙︎) → Memory backup** downloads the memory, which you can restore on another device.
- **Settings → Student name** lets you set or correct the name.

## Notes and limits
- The key is stored in the browser. Use the portal only on family devices, and set a spend limit on the key.
- Without the book pack, the teachers follow the NCERT syllabus from Claude's own knowledge.
- The teacher's voice comes from the device's built-in voices, so it sounds different on Android, Windows and iPhone.
