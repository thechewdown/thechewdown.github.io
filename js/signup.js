/* The Chewdown sign-up: sends an email address to a MailerLite embedded form.
   Fill in the IDs from MailerLite (Forms > Embedded forms > the form > Embed > HTML code):
   the form's action URL looks like https://assets.mailerlite.com/jsonp/ACCOUNT/forms/FORM/subscribe */
window.CHEW_ML = {
  account: "",          // MailerLite account id
  forms: {
    site: "",           // "Website sign-up" form (adds to group: Website)
    interview: ""       // "Interview test unlock" form (adds to group: Interview test)
  }
};

window.chewValidEmail = function (e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim());
};

/* Resolves {ok:true} or {ok:false, msg}. The POST is a "simple" form post, so it
   reaches MailerLite even if the browser won't let us read the reply. */
window.chewSignup = async function (email, which) {
  email = String(email).trim();
  if (!window.chewValidEmail(email)) return { ok: false, msg: "That email doesn't look right. Try again?" };
  const cfg = window.CHEW_ML, form = cfg.forms[which || "site"];
  if (!cfg.account || !form) return { ok: false, msg: "Sign-up isn't switched on yet. Email thechewdown@gmail.com and we'll add you." };
  const body = new URLSearchParams();
  body.set("fields[email]", email);
  body.set("ml-submit", "1");
  body.set("anticsrf", "true");
  const url = `https://assets.mailerlite.com/jsonp/${cfg.account}/forms/${form}/subscribe`;
  try {
    const r = await fetch(url, { method: "POST", body });
    let j = null; try { j = await r.json(); } catch (e) {}
    if (j && j.success === false) {
      const m = j.errors && j.errors.fields && j.errors.fields.email;
      return { ok: false, msg: (m && m[0]) || "Something went wrong. Try again in a minute." };
    }
    if (!r.ok && !j) return { ok: false, msg: "Something went wrong. Try again in a minute." };
    return { ok: true };
  } catch (e) {
    // Network error or a reply we can't read. The post was still sent unless the device is offline.
    if (navigator.onLine === false) return { ok: false, msg: "You look offline. Try again when you're connected." };
    return { ok: true };
  }
};
