// Review landing page — stepped flow, Google as the finish line.
//
// Redesigned 2026-09-14. The previous page converted internally (9/28
// submitted, all 4-5 stars, 6 tipped) but only 1 review reached Google:
// the ask came after a success screen, behind a copy/paste second job,
// with the tip closing the transaction first. This flow makes the
// customer write ONCE, fires the internal submit silently, auto-copies
// their text, and lands them in Google's review box in one tap. The tip
// moved to the thank-you screen, after the Google step.
export default async function handler(req, res) {
  const { token, tech, customer, google, photo, job_id, notip, owner } = req.query;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

  let reviewData = null;
  if (token && token !== "PREVIEW" && SUPABASE_URL) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/functions/v1/get-review-request?token=${token}`,
        { headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }
      );
      const json = await resp.json();
      if (json.success) reviewData = json.data;
    } catch (e) {}
  }

  // The app's Preview (token=PREVIEW&job_id=…) shows the AI suggestions that
  // job's customer would get, not the stock phrases (2026-11-08).
  if (token === "PREVIEW" && job_id && /^[0-9a-f-]{36}$/i.test(job_id) && SUPABASE_URL) {
    try {
      const resp = await fetch(
        `${SUPABASE_URL}/functions/v1/get-review-request?token=PREVIEW&job_id=${encodeURIComponent(job_id)}&tech=${encodeURIComponent(tech || "")}`,
        { headers: { Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }
      );
      const json = await resp.json();
      if (json.success) reviewData = json.data;
    } catch (e) {}
  }

  const techName = reviewData?.technician_name || tech || "Your Technician";
  const customerName = reviewData?.customer_name || customer || "Valued Customer";
  const googleUrl = reviewData?.google_review_url || google || "";
  const alreadyReviewed = reviewData?.review_completed || false;
  const priorTip = Number(reviewData?.tip_amount || 0);
  // Office-sent requests skip the tip ask (Kyle 2026-11-13): the row says so,
  // or notip=1 for the app's Preview (no row yet).
  // owner=1: the visit was the owner's own (Kyle 2026-12-04) — no $20 bonus
  // and no tip; the copy says a Google review means more to him instead.
  const ownerMode = owner === "1";
  const tipsOn = ownerMode || reviewData?.tip_enabled === false || notip === "1" ? false : true;
  const priorRating = Number(reviewData?.review_rating || 0);
  const priorFeedback = reviewData?.review_feedback || "";
  const googleDone = reviewData?.google_review_confirmed || false;
  const chipTags = Array.isArray(reviewData?.chip_tags) ? reviewData.chip_tags : [];
  // AI suggestions written from this visit's notes, equipment and city
  // (get-review-request, Claude). Empty → the template bank below.
  const aiChips = Array.isArray(reviewData?.chips) ? reviewData.chips.filter((c) => typeof c === "string") : [];
  const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const techPhoto = reviewData?.tech_photo_url || photo || "";
  const firstName = customerName.split(" ")[0];
  const techFirst = techName.split(" ")[0];

  const logoUrl = SUPABASE_URL
    ? `${SUPABASE_URL}/storage/v1/object/public/public-assets/brand/shield-lockup-v2.png`
    : "";
  const submitEndpoint = SUPABASE_URL
    ? `${SUPABASE_URL}/functions/v1/submit-review`
    : "";
  const anonKey = SUPABASE_ANON_KEY || "";

  const techPhotoHtml = techPhoto
    ? `<img src="${techPhoto}" class="tech-photo" alt="${techName}">`
    : `<div class="tech-placeholder">&#128100;</div>`;

  const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<meta name="color-scheme" content="dark light">
<meta name="theme-color" media="(prefers-color-scheme: dark)" content="#121217">
<meta name="theme-color" media="(prefers-color-scheme: light)" content="#ffffff">
<title>Review - Shield Low Voltage</title>
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" href="/favicon.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<style>
/* ---- Theme tokens — same block as the estimate/payment pages (the app's ShieldTheme).
   Dark first; light variants under prefers-color-scheme. The page follows the device. */
:root {
  color-scheme: dark;
  --bg: #121217; --card: #1c1c24; --input-bg: rgba(255,255,255,.06);
  --border: rgba(255,255,255,.08); --border-strong: rgba(255,255,255,.16);
  --text: #f4f5f7; --text-2: rgba(244,245,247,.7); --text-3: rgba(244,245,247,.5); --star-off: rgba(255,255,255,.15);
  --blue: #6badff; --chip-text: #93c5fd; --green: #3fd39a; --amber: #f2bf3a; --red: #f07070;
  --shadow: 0 12px 40px rgba(0,0,0,.4);
  --google-btn-bg: #ffffff; --google-btn-text: #1f2937; --google-btn-shadow: 0 8px 24px rgba(255,255,255,.15);
}
@media (prefers-color-scheme: light) {
  :root {
    color-scheme: light;
    --bg: #ffffff; --card: #f2f2f7; --input-bg: rgba(118,118,128,.12);
    --border: rgba(0,0,0,.1); --border-strong: rgba(0,0,0,.18);
    --text: #1a294d; --text-2: rgba(26,41,77,.75); --text-3: rgba(26,41,77,.55); --star-off: rgba(0,0,0,.12);
    --blue: #1a59c4; --chip-text: #1a59c4; --green: #1f8f5f; --amber: #b06e00; --red: #c43c3c;
    --shadow: 0 12px 40px rgba(26,41,77,.12);
    --google-btn-bg: #ffffff; --google-btn-text: #1f2937; --google-btn-shadow: 0 8px 24px rgba(26,41,77,.15);
  }
}
* { margin:0; padding:0; box-sizing:border-box; }
body {
  font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Helvetica,Arial,sans-serif;
  background:var(--bg);
  color:var(--text); min-height:100vh; padding:20px 16px 48px;
}
.container { max-width:440px; margin:0 auto; }
.logo-section { text-align:center; margin-bottom:18px; }
.logo-img { width:84px; height:84px; object-fit:contain; filter:drop-shadow(0 8px 24px rgba(59,130,246,0.35)); }
.card {
  background:var(--card); border-radius:20px;
  border:1px solid var(--border); padding:24px 20px;
  margin-bottom:14px; box-shadow:var(--shadow);
}
.center { text-align:center; }
.tech-photo { width:88px; height:88px; border-radius:50%; border:2px solid rgba(59,130,246,0.4); object-fit:cover; margin-bottom:10px; }
.tech-placeholder {
  width:88px; height:88px; border-radius:50%; background:rgba(59,130,246,0.15);
  display:inline-flex; align-items:center; justify-content:center; margin-bottom:10px;
  font-size:40px; color:rgba(59,130,246,0.5);
}
.tech-name { font-size:21px; font-weight:700; }
.greeting { font-size:15px; color:var(--text-2); margin-top:6px; line-height:1.45; }
.ask { font-size:17px; font-weight:700; margin:18px 0 6px; }
.stars { display:flex; justify-content:center; gap:8px; margin:10px 0 2px; }
.star {
  font-size:44px; cursor:pointer; color:var(--star-off);
  transition:all 0.15s ease; user-select:none; -webkit-tap-highlight-color:transparent;
  padding:2px 4px;
}
.star.active { color:var(--amber); transform:scale(1.08); }
.rating-label { font-size:14px; font-weight:600; color:var(--text-3); margin-top:8px; min-height:20px; }
.rating-label.positive { color:var(--green); }
.section-title { font-size:16px; font-weight:700; margin-bottom:10px; }
textarea {
  width:100%; min-height:110px; background:var(--input-bg);
  border:1px solid var(--border-strong); border-radius:14px; color:var(--text);
  font-size:16px; padding:14px; resize:vertical; font-family:inherit; line-height:1.5;
}
textarea:focus { outline:none; border-color:rgba(59,130,246,0.5); }
.chips { display:flex; flex-wrap:wrap; gap:8px; margin-top:10px; }
.chip {
  font-size:13px; padding:7px 12px; border-radius:999px;
  background:rgba(59,130,246,0.12); border:1px solid rgba(59,130,246,0.3);
  color:var(--chip-text); cursor:pointer; user-select:none;
}
.chip:active { background:rgba(59,130,246,0.3); }
.bonus-banner {
  display:flex; align-items:center; gap:10px; background:rgba(250,204,21,0.08);
  border:1px solid rgba(250,204,21,0.25); border-radius:14px; padding:12px 14px;
  font-size:14px; line-height:1.45; margin-top:14px; text-align:left;
}
.bonus-banner .b-icon { font-size:22px; }
.primary-btn {
  display:block; width:100%; text-align:center; background:linear-gradient(135deg,#1a5fc7,#3b82f6);
  color:#fff; font-size:17px; font-weight:700; border:none; border-radius:16px;
  padding:16px; cursor:pointer; margin-top:16px; text-decoration:none;
  box-shadow:0 8px 24px rgba(59,130,246,0.35);
}
.primary-btn:disabled { opacity:0.45; box-shadow:none; }
.google-btn {
  display:block; width:100%; text-align:center; background:var(--google-btn-bg); color:var(--google-btn-text);
  font-size:17px; font-weight:700; border:1px solid var(--border); border-radius:16px;
  padding:16px; cursor:pointer; margin-top:16px; text-decoration:none;
  box-shadow:var(--google-btn-shadow);
}
/* Rotating glow behind the Google CTA — the one conversion moment on the
   page. Google-brand hues on the ring; @property animates (Safari 16.4+),
   older browsers show the plain button. 18 = button 16 + 2 (concentric). */
@property --glow-angle { syntax: '<angle>'; initial-value: 0deg; inherits: false; }
.glow-wrap { position:relative; border-radius:18px; isolation:isolate; margin-top:16px; }
.glow-wrap .google-btn { margin-top:0; }
.glow-wrap::before, .glow-wrap::after {
  content:""; position:absolute; inset:-2px; z-index:-1; border-radius:18px;
  background: conic-gradient(from var(--glow-angle), #4285F4, #34A853, #FBBC05, #EA4335, #4285F4);
  animation: glow-rotate 4s linear infinite;
}
.glow-wrap::after { filter: blur(16px); opacity:0.45; }
@keyframes glow-rotate { to { --glow-angle: 360deg; } }
@media (prefers-reduced-motion: reduce) { .glow-wrap::before, .glow-wrap::after { animation:none; } }
.ghost-btn {
  display:block; width:100%; text-align:center; background:none; color:var(--text-3);
  font-size:14px; border:none; padding:12px; cursor:pointer; margin-top:6px; text-decoration:underline;
}
.helper { font-size:13px; color:var(--text-3); text-align:center; margin-top:10px; line-height:1.5; }
.tip-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:10px; margin-top:14px; }
.tip-btn {
  text-align:center; padding:16px 8px; border-radius:14px; cursor:pointer;
  background:rgba(59,130,246,0.1); border:1.5px solid rgba(59,130,246,0.25);
  font-size:18px; font-weight:700; user-select:none;
}
.tip-btn small { display:block; font-size:11px; font-weight:500; color:var(--text-3); margin-top:2px; }
.tip-btn.selected { background:rgba(59,130,246,0.35); border-color:var(--blue); }
.custom-tip-input {
  display:none; width:100%; margin-top:10px; background:var(--input-bg);
  border:1px solid var(--border-strong); border-radius:12px; color:var(--text);
  font-size:16px; padding:12px 14px;
}
.custom-tip-input.show { display:block; }
.success-icon { font-size:44px; margin-bottom:8px; }
.success-title { font-size:22px; font-weight:800; }
.success-sub { font-size:15px; color:var(--text-2); margin-top:8px; line-height:1.5; }
.error-msg { color:var(--red); font-size:14px; text-align:center; margin-top:10px; }
.copied-flash {
  position:fixed; left:50%; bottom:36px; transform:translateX(-50%);
  background:#22c55e; color:#052e16; font-weight:700; font-size:14px;
  padding:10px 18px; border-radius:999px; opacity:0; transition:opacity 0.3s;
  pointer-events:none; z-index:50;
}
.copied-flash.show { opacity:1; }
/* Low-star "we're listening" form (2026-11-13): multi-select picks reuse the
   suggestion-chip look; selected = filled blue. Buttons, not spans, so they're
   keyboard/VoiceOver reachable. */
.field-label { font-size:15px; font-weight:700; margin:20px 0 2px; }
.field-hint { font-size:13px; color:var(--text-3); line-height:1.4; }
.chip.pick {
  font-family:inherit; font-size:15px; padding:10px 14px; -webkit-tap-highlight-color:transparent;
  transition:background 0.12s ease, border-color 0.12s ease;
}
.chip.pick.selected { background:rgba(59,130,246,0.35); border-color:var(--blue); color:var(--text); font-weight:600; }
.chip.pick.selected::before { content:"✓ "; }
.seg { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; margin-top:10px; }
.seg .chip.pick { text-align:center; padding:12px 6px; }
textarea.tall { min-height:200px; }
.text-input {
  width:100%; margin-top:10px; background:var(--input-bg);
  border:1px solid var(--border-strong); border-radius:12px; color:var(--text);
  font-size:16px; padding:12px 14px; font-family:inherit;
}
.text-input:focus { outline:none; border-color:rgba(59,130,246,0.5); }
.step { display:none; }
.step.active { display:block; animation:fadeUp 0.3s ease; }
@keyframes fadeUp { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:none; } }
</style>
</head>
<body>
<div class="container">
  <div class="logo-section">${logoUrl ? `<img src="${logoUrl}" class="logo-img" alt="Shield Low Voltage">` : ""}</div>

  ${alreadyReviewed ? `
  <!-- REVISIT: review done. Offer what's still open — the tip, and (for
       4-5 stars) the Google finish. The Google button stays even after
       they've tapped it once: people open Google, get sidetracked, and come
       back to the link later (2026-10-25). Once the tip is in too, the rest
       is a plain thank-you (Kyle, 2026-09-14). -->
  <div class="step active" id="step4">
    <div class="card center">
      <div class="success-icon">&#127881;</div>
      <div class="success-title">Thanks for your review, ${firstName}!</div>
      <div class="success-sub" id="thanksSub">${priorRating >= 1 && priorRating <= 3
        ? `We've got your feedback, and the owner will reach out within one business day to make it right.`
        : priorTip > 0
        ? `And for the $${priorTip.toFixed(0)} tip — ${techFirst} got every penny. You're all set!`
        : `Your review means a lot to our small team.`}</div>
      ${priorRating >= 4 && googleUrl ? `
      <div class="glow-wrap" style="margin-top:18px;"><a class="google-btn" id="revisitGoogleBtn">${googleDone
        ? `Leave your review on Google &mdash; we'll copy it again`
        : `Post it on Google too &mdash; we'll copy your review`}</a></div>
      <div class="helper">${googleDone
        ? `Didn't get to finish? Pick up where you left off &mdash; already posted? You're all set.`
        : ownerMode
        ? `${techFirst} is the owner, so no bonus here &mdash; but he'll appreciate a Google review even more.`
        : `Your Google review earns ${techFirst} a <strong>$20 bonus</strong> from us.`}</div>` : ``}
    </div>
    ${priorTip > 0 || !tipsOn || (priorRating >= 1 && priorRating <= 3) ? `` : `
    <div class="card" id="tipCard">
      <div class="section-title" style="text-align:center;">&#10084;&#65039; Want to tip ${techFirst}?</div>
      <div class="greeting" style="text-align:center; margin-top:0;">Tips are extra &mdash; 100% goes to your technician.</div>
      <div class="tip-grid" id="tipGrid">
        <div class="tip-btn" data-amount="10">$10</div>
        <div class="tip-btn" data-amount="20">$20<small>Match our bonus</small></div>
        <div class="tip-btn" data-amount="custom">Custom</div>
      </div>
      <input type="number" id="customTip" class="custom-tip-input" placeholder="$ Enter amount" min="1" step="1">
      <button class="primary-btn" id="sendTip" disabled>Add Tip</button>
      <div class="helper">Tip will be added to your final invoice.</div>
      <button class="ghost-btn" id="skipTip">No tip today</button>
    </div>`}
    <div class="card center" id="allDone" style="display:none;">
      <div class="success-icon">&#129309;</div>
      <div class="success-title" id="doneTitle">All set!</div>
      <div class="success-sub" id="doneSub"></div>
    </div>
  </div>` : `

  <!-- STEP 1: stars, nothing else -->
  <div class="step active" id="step1">
    <div class="card center">
      ${techPhotoHtml}
      <div class="tech-name">${techName}</div>
      <div class="greeting">was just at your home, ${firstName}.</div>
      <div class="ask">How did we do?</div>
      <div class="stars" id="stars">
        <span class="star" data-v="1">&#9733;</span>
        <span class="star" data-v="2">&#9733;</span>
        <span class="star" data-v="3">&#9733;</span>
        <span class="star" data-v="4">&#9733;</span>
        <span class="star" data-v="5">&#9733;</span>
      </div>
      <div class="rating-label" id="ratingLabel">Tap a star to begin</div>
    </div>
  </div>

  <!-- STEP 2 (4-5 stars): write once, then Google -->
  <div class="step" id="step2good">
    <div class="card">
      <div class="section-title">Tell us what went well</div>
      <textarea id="feedbackGood" placeholder="A sentence or two about your experience..."></textarea>
      <div class="chips" id="chips">${aiChips.length ? aiChips.slice(0, 8).map((c) => `<span class="chip">${esc(c)}</span>`).join("") : (() => {
        // Templates keyed by what we KNOW this customer owns (from their
        // equipment records). Named products make the Google review specific
        // — and keyword-rich for local search.
        const bank = {
          alarm: [
            `Love our new Alarm.com security system`,
            `The Alarm.com app makes everything easy`,
          ],
          cameras: [
            `The security cameras look great and the picture is crystal clear`,
            `Easy to check our cameras from my phone`,
          ],
          doorbell: [`The new video doorbell works perfectly`],
          networking: [`WiFi is fast in every corner of the house now`],
          audio: [`The sound system turned out amazing`],
          access: [`Door access setup works flawlessly`],
        };
        const chips = [
          `${techFirst} was on time and professional`,
          `Clean, tidy installation`,
        ];
        for (const tag of chipTags) for (const c of (bank[tag] || [])) chips.push(c);
        chips.push(`Explained everything clearly`, `Would recommend to neighbors`);
        return chips.slice(0, 8).map((c) => `<span class="chip">${c}</span>`).join("");
      })()}</div>
      <div class="bonus-banner">
        <span class="b-icon">&#11088;</span>
        <span>${ownerMode
          ? `We usually give our technicians a $20 bonus for every 5-star Google review. ${techFirst} is the owner, so he won't get one &mdash; but he'll appreciate your Google review even more.`
          : `We pay ${techFirst} a <strong>$20 bonus</strong> for every 5-star review left on Google &mdash; your review goes straight to ${techFirst === "Your" ? "them" : techFirst}.`}</span>
      </div>
      <div class="glow-wrap"><a class="google-btn" id="googleBtn">Finish on Google &mdash; we'll copy your review</a></div>
      <div class="helper">One tap: your text is copied and Google opens &mdash; paste, tap your stars, done.</div>
      <div class="error-msg" id="errorGood" style="display:none;"></div>
    </div>
  </div>

  <!-- STEP 2 (1-3 stars): private path — the "we're listening" form
       (2026-11-13). Everything here goes to the owner (push + email) and
       flags the review for follow-up in the app. -->
  <div class="step" id="step2bad">
    <div class="card">
      <div class="section-title">We're listening, ${esc(firstName)}</div>
      <div class="greeting" style="margin-top:0;">We're sorry we let you down. This goes straight to the owner &mdash; not a call center &mdash; and he'll personally follow up.</div>

      <div class="field-label">What was it about?</div>
      <div class="field-hint">Tap all that apply.</div>
      <div class="chips" id="badTopics"><button type="button" class="chip pick" data-group="topics" data-v="Scheduling" aria-pressed="false">Scheduling</button><button type="button" class="chip pick" data-group="topics" data-v="Communication" aria-pressed="false">Communication</button><button type="button" class="chip pick" data-group="topics" data-v="Workmanship" aria-pressed="false">Workmanship</button><button type="button" class="chip pick" data-group="topics" data-v="Cleanliness" aria-pressed="false">Cleanliness</button><button type="button" class="chip pick" data-group="topics" data-v="Price" aria-pressed="false">Price</button><button type="button" class="chip pick" data-group="topics" data-v="Equipment" aria-pressed="false">Equipment</button><button type="button" class="chip pick" data-group="topics" data-v="The technician" aria-pressed="false">The technician</button><button type="button" class="chip pick" data-group="topics" data-v="Other" aria-pressed="false">Other</button></div>

      <div class="field-label">Tell us everything</div>
      <div class="field-hint">Take as much room as you need &mdash; the details help us fix it.</div>
      <textarea id="feedbackBad" class="tall" placeholder="What happened, and what should we have done differently?" style="margin-top:10px;"></textarea>

      <div class="field-label">What would make this right?</div>
      <div class="field-hint">Tap all that apply.</div>
      <div class="chips" id="badMakeRight"><button type="button" class="chip pick" data-group="make_right" data-v="redo" aria-pressed="false">Come back and fix the work</button><button type="button" class="chip pick" data-group="make_right" data-v="refund" aria-pressed="false">A refund or credit</button><button type="button" class="chip pick" data-group="make_right" data-v="call" aria-pressed="false">Call me to talk it through</button><button type="button" class="chip pick" data-group="make_right" data-v="fyi" aria-pressed="false">Nothing &mdash; just wanted you to know</button></div>

      <div class="field-label">How should we reach you?</div>
      <div class="seg" id="badContact"><button type="button" class="chip pick" data-group="contact_method" data-v="call" aria-pressed="false">Call</button><button type="button" class="chip pick" data-group="contact_method" data-v="text" aria-pressed="false">Text</button><button type="button" class="chip pick" data-group="contact_method" data-v="email" aria-pressed="false">Email</button></div>

      <div class="field-label">Best time to reach you</div>
      <div class="chips" id="badTime"><button type="button" class="chip pick" data-group="best_time" data-v="Morning" aria-pressed="false">Morning</button><button type="button" class="chip pick" data-group="best_time" data-v="Afternoon" aria-pressed="false">Afternoon</button><button type="button" class="chip pick" data-group="best_time" data-v="Evening" aria-pressed="false">Evening</button><button type="button" class="chip pick" data-group="best_time" data-v="Anytime" aria-pressed="false">Anytime</button></div>
      <input type="text" id="badTimeNote" class="text-input" maxlength="200" autocomplete="off" placeholder="Or a specific day/time (optional)">

      <button class="primary-btn" id="submitBad">Send to the Owner</button>
      <div class="error-msg" id="errorBad" style="display:none;"></div>
    </div>
  </div>

  <!-- STEP 3 (1-3 stars): closing screen — no tip ask after a bad visit -->
  <div class="step" id="step3bad">
    <div class="card center">
      <div class="success-icon">&#129309;</div>
      <div class="success-title">Thank you, ${esc(firstName)}.</div>
      <div class="success-sub">We're sorry this visit fell short, and we appreciate you telling us straight.</div>
      <div class="success-sub" id="badCloseSub" style="margin-top:12px;">The owner will reach out within one business day to make it right.</div>
    </div>
  </div>

  <!-- STEP 4: thank you + tip -->
  <div class="step" id="step4">
    <div class="card center">
      <div class="success-icon">&#127881;</div>
      <div class="success-title">Thank You, ${firstName}!</div>
      <div class="success-sub" id="thanksSub">Your review means a lot to our small team.</div>
      ${googleUrl ? `<button class="ghost-btn" id="googleAgainBtn" style="display:none;">Didn't finish on Google? Open it again</button>` : ``}
    </div>
    <div class="card" id="tipCard"${tipsOn ? "" : ' style="display:none;"'}>
      <div class="section-title" style="text-align:center;">&#10084;&#65039; Want to tip ${techFirst} on top?</div>
      <div class="greeting" style="text-align:center; margin-top:0;">We're paying ${techFirst} a $20 bonus for your Google review.<br>Tips are extra &mdash; 100% goes to your technician.</div>
      <div class="tip-grid" id="tipGrid">
        <div class="tip-btn" data-amount="10">$10</div>
        <div class="tip-btn" data-amount="20">$20<small>Match our bonus</small></div>
        <div class="tip-btn" data-amount="custom">Custom</div>
      </div>
      <input type="number" id="customTip" class="custom-tip-input" placeholder="$ Enter amount" min="1" step="1">
      <button class="primary-btn" id="sendTip" disabled>Add Tip</button>
      <div class="helper">Tip will be added to your final invoice.</div>
      <button class="ghost-btn" id="skipTip">No tip today</button>
    </div>
    <div class="card center" id="allDone" style="display:none;">
      <div class="success-icon">&#129309;</div>
      <div class="success-title" id="doneTitle">All set!</div>
      <div class="success-sub" id="doneSub"></div>
    </div>
  </div>`}
</div>
<div class="copied-flash" id="copiedFlash">&#9989; Review copied</div>

<script>
(function() {
  var token = ${JSON.stringify(token || "")};
  var endpoint = ${JSON.stringify(submitEndpoint)};
  var anonKey = ${JSON.stringify(anonKey)};
  var googleUrl = ${JSON.stringify(googleUrl)};
  var priorFeedback = ${JSON.stringify(priorFeedback)};
  var rating = 0;
  var submitted = false;

  function api(body) {
    var headers = { "Content-Type": "application/json" };
    if (anonKey) headers["Authorization"] = "Bearer " + anonKey;
    return fetch(endpoint, { method: "POST", headers: headers, body: JSON.stringify(body) })
      .then(function(r) { return r.json(); });
  }
  function show(id) {
    document.querySelectorAll(".step").forEach(function(s) { s.classList.remove("active"); });
    var el = document.getElementById(id);
    if (el) el.classList.add("active");
    window.scrollTo(0, 0);
  }
  function reviewText() {
    var good = document.getElementById("feedbackGood");
    var bad = document.getElementById("feedbackBad");
    if (rating >= 4) return good ? good.value.trim() : "";
    return bad ? bad.value.trim() : "";
  }
  function fullSubmit() {
    if (submitted) return Promise.resolve({ success: true });
    submitted = true;
    var body = { token: token, rating: rating, feedback: reviewText(), tip_amount: 0, google_review_confirmed: false };
    if (rating <= 3) body.feedback_details = badDetails();
    return api(body)
      .catch(function() { submitted = false; return { success: false }; });
  }

  // STEP 1 — stars advance automatically
  var labels = { 1: "We're sorry to hear that", 2: "We can do better", 3: "Room to improve", 4: "Glad it went well!", 5: "Fantastic!" };
  document.querySelectorAll(".star").forEach(function(st) {
    st.addEventListener("click", function() {
      rating = parseInt(st.getAttribute("data-v"), 10);
      document.querySelectorAll(".star").forEach(function(s2) {
        s2.classList.toggle("active", parseInt(s2.getAttribute("data-v"), 10) <= rating);
      });
      var lbl = document.getElementById("ratingLabel");
      lbl.textContent = labels[rating] || "";
      lbl.classList.toggle("positive", rating >= 4);
      // Capture the rating immediately — a mid-page bail still counts.
      if (token) api({ token: token, rating: rating, partial: true }).catch(function() {});
      setTimeout(function() { show(rating >= 4 ? "step2good" : "step2bad"); }, 450);
    });
  });

  // STEP 2 good — chips build the review
  document.querySelectorAll("#chips .chip").forEach(function(c) {
    c.addEventListener("click", function() {
      var ta = document.getElementById("feedbackGood");
      var txt = c.textContent.trim();
      ta.value = ta.value.trim() ? ta.value.trim() + ". " + txt : txt;
      ta.focus();
    });
  });
  // STEP 2 bad — picks (multi-select topics / make-right; single-select
  // contact method and best time), then the private submit.
  var singleGroups = { contact_method: true, best_time: true };
  document.querySelectorAll(".chip.pick").forEach(function(b) {
    b.addEventListener("click", function() {
      var group = b.getAttribute("data-group");
      var on = !b.classList.contains("selected");
      if (singleGroups[group]) {
        document.querySelectorAll('.chip.pick[data-group="' + group + '"]').forEach(function(x) {
          x.classList.remove("selected"); x.setAttribute("aria-pressed", "false");
        });
      }
      b.classList.toggle("selected", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  });
  function picked(group) {
    var out = [];
    document.querySelectorAll('.chip.pick.selected[data-group="' + group + '"]').forEach(function(x) {
      out.push(x.getAttribute("data-v"));
    });
    return out;
  }
  function badDetails() {
    var note = document.getElementById("badTimeNote");
    var time = picked("best_time")[0] || "";
    var extra = note ? note.value.trim() : "";
    return {
      topics: picked("topics"),
      make_right: picked("make_right"),
      contact_method: picked("contact_method")[0] || "",
      best_time: time && extra ? time + " — " + extra : (time || extra)
    };
  }
  var badTa = document.getElementById("feedbackBad");
  if (badTa) badTa.addEventListener("blur", function() {
    if (token && rating && badTa.value.trim()) {
      api({ token: token, rating: rating, feedback: badTa.value.trim(), partial: true }).catch(function() {});
    }
  });
  var subBad = document.getElementById("submitBad");
  if (subBad) subBad.addEventListener("click", function() {
    subBad.disabled = true; subBad.textContent = "Sending...";
    document.getElementById("errorBad").style.display = "none";
    fullSubmit().then(function(d) {
      if (d.success) {
        var how = { call: "call you", text: "text you", email: "email you" }[badDetails().contact_method];
        document.getElementById("badCloseSub").textContent = how
          ? "The owner will " + how + " within one business day to make it right."
          : "The owner will reach out within one business day to make it right.";
        show("step3bad");
      } else {
        var e = document.getElementById("errorBad");
        e.textContent = "Something went wrong — please try again."; e.style.display = "block";
        subBad.disabled = false; subBad.textContent = "Send to the Owner";
      }
    });
  });

  // The Google finish line — right under the composer, one tap:
  // submit silently, copy the text, open Google.
  var googleBtn = document.getElementById("googleBtn");
  if (googleBtn && !googleUrl) {
    // No Google URL configured for this request — plain submit instead.
    googleBtn.textContent = "Submit Review";
    document.querySelector("#step2good .helper").style.display = "none";
  }
  // Bail insurance: with no skip button, typed text is saved as they go.
  var goodTa = document.getElementById("feedbackGood");
  if (goodTa) goodTa.addEventListener("blur", function() {
    if (token && rating && goodTa.value.trim()) {
      api({ token: token, rating: rating, feedback: goodTa.value.trim(), partial: true }).catch(function() {});
    }
  });
  if (googleBtn) googleBtn.addEventListener("click", function() {
    var text = reviewText();
    if (text && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(function() {});
      var f = document.getElementById("copiedFlash");
      f.classList.add("show");
      setTimeout(function() { f.classList.remove("show"); }, 2200);
    }
    if (!googleUrl) {
      fullSubmit().then(function(d) {
        if (d.success) { finishThanks(false); show("step4"); }
        else {
          var e = document.getElementById("errorGood");
          e.textContent = "Something went wrong — please try again."; e.style.display = "block";
          submitted = false;
        }
      });
      return;
    }
    fullSubmit();
    if (token) api({ token: token, google_clicked: true }).catch(function() {});
    finishThanks(true);
    // Open Google after a beat so the clipboard write and pings land.
    setTimeout(function() { window.open(googleUrl, "_blank"); show("step4"); }, 350);
  });

  function finishThanks(wentToGoogle) {
    var again = document.getElementById("googleAgainBtn");
    if (again && wentToGoogle) again.style.display = "block";
    var sub = document.getElementById("thanksSub");
    if (sub) sub.textContent = wentToGoogle
      ? ${ownerMode
        ? `"Thank you! A Google review means a lot to " + ${JSON.stringify(techFirst)} + "."`
        : `"Your Google review earns " + ${JSON.stringify(techFirst)} + " a $20 bonus from us. Thank you!"`}
      : "Your review means a lot to our small team.";
  }

  // Back to Google: copy their review text again and reopen it. The button
  // stays put — they may bail on Google more than once.
  function reopenGoogle(text) {
    if (text && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(function() {});
      var f = document.getElementById("copiedFlash");
      f.classList.add("show");
      setTimeout(function() { f.classList.remove("show"); }, 2200);
    }
    if (token) api({ token: token, google_clicked: true }).catch(function() {});
    setTimeout(function() { window.open(googleUrl, "_blank"); }, 350);
  }
  var revisitGoogle = document.getElementById("revisitGoogleBtn");
  if (revisitGoogle) revisitGoogle.addEventListener("click", function() { reopenGoogle(priorFeedback); });
  var googleAgain = document.getElementById("googleAgainBtn");
  if (googleAgain) googleAgain.addEventListener("click", function() { reopenGoogle(reviewText()); });

  // STEP 4 — tip
  var tipAmount = 0;
  var sendTip = document.getElementById("sendTip");
  document.querySelectorAll(".tip-btn").forEach(function(b) {
    b.addEventListener("click", function() {
      document.querySelectorAll(".tip-btn").forEach(function(x) { x.classList.remove("selected"); });
      b.classList.add("selected");
      var v = b.getAttribute("data-amount");
      var custom = document.getElementById("customTip");
      if (v === "custom") {
        custom.classList.add("show"); custom.focus();
        tipAmount = parseFloat(custom.value) || 0;
      } else {
        custom.classList.remove("show");
        tipAmount = parseFloat(v);
      }
      sendTip.disabled = tipAmount <= 0 && v !== "custom";
    });
  });
  var customTip = document.getElementById("customTip");
  if (customTip) customTip.addEventListener("input", function() {
    tipAmount = parseFloat(customTip.value) || 0;
    sendTip.disabled = tipAmount <= 0;
  });
  if (sendTip) sendTip.addEventListener("click", function() {
    if (tipAmount <= 0) return;
    sendTip.disabled = true; sendTip.textContent = "Adding...";
    api({ token: token, tip_update: true, tip_amount: tipAmount }).then(function(d) {
      document.getElementById("tipCard").style.display = "none";
      var done = document.getElementById("allDone");
      document.getElementById("doneSub").textContent = d.success
        ? "$" + tipAmount.toFixed(0) + " tip added — " + ${JSON.stringify(techFirst)} + " gets every penny. It'll appear on your final invoice."
        : "We couldn't add the tip just now, but your review went through!";
      done.style.display = "block";
    });
  });
  var skipTip = document.getElementById("skipTip");
  if (skipTip) skipTip.addEventListener("click", function() {
    document.getElementById("tipCard").style.display = "none";
    var done = document.getElementById("allDone");
    document.getElementById("doneSub").textContent = "Thanks again for your business!";
    done.style.display = "block";
  });
})();
</script>
</body>
</html>`;

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.status(200).send(page);
}
