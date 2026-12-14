/* The Chewdown sign-up: sends an email address to a MailerLite embedded form,
   the same request MailerLite's own embed sends (GET with ajax=1, plus Google reCAPTCHA).
   The endpoint answers plain JSON with CORS, e.g. {"success":false,"message":"reCAPTCHA failed. Try again."}
   IDs come from MailerLite > Forms > Embedded forms > the form > HTML code:
   action="https://assets.mailerlite.com/jsonp/ACCOUNT/forms/FORM/subscribe" */
window.CHEW_ML = {
  account: "2867885",
  forms: {
    site: "206837039863170757",       // "Website sign-up": groups Daily readers + Signup: Website
    interview: "206837135115814075"   // "Interview test unlock": groups Daily readers + Signup: Interview test
  },
  recaptchaKey: "6Lf1KHQUAAAAAFNKEX1hdSWCS3mRMv4FlFaNslaD" // MailerLite's own reCAPTCHA key, from the embed code
};

window.chewValidEmail = function (e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e).trim());
};

/* reCAPTCHA: load Google's script once, then draw the "I'm not a robot" box in each element */
(function () {
  const waiting = [];
  let loading = false;
  window.chewCaptchaReady = function () { waiting.splice(0).forEach(f => f()); };
  window.chewMountCaptcha = function (el) {
    return new Promise(resolve => {
      const draw = () => resolve(grecaptcha.render(el, { sitekey: window.CHEW_ML.recaptchaKey }));
      if (window.grecaptcha && grecaptcha.render) return draw();
      waiting.push(draw);
      if (!loading) {
        loading = true;
        const s = document.createElement("script");
        s.src = "https://www.google.com/recaptcha/api.js?onload=chewCaptchaReady&render=explicit";
        s.async = true;
        document.head.appendChild(s);
      }
    });
  };
})();

/* Resolves {ok:true} or {ok:false, msg}. widget = the id chewMountCaptcha returned. */
window.chewSignup = async function (email, which, widget) {
  email = String(email).trim();
  if (!window.chewValidEmail(email)) return { ok: false, msg: "That email doesn't look right. Try again?" };
  const cfg = window.CHEW_ML, form = cfg.forms[which || "site"];
  const token = window.grecaptcha && widget !== undefined ? grecaptcha.getResponse(widget) : "";
  if (!token) return { ok: false, msg: "Tick the \"I'm not a robot\" box first." };
  const q = new URLSearchParams();
  q.set("fields[email]", email);
  q.set("ml-submit", "1");
  q.set("anticsrf", "true");
  q.set("g-recaptcha-response", token);
  q.set("ajax", "1");
  q.set("guid", "");
  const url = `https://assets.mailerlite.com/jsonp/${cfg.account}/forms/${form}/subscribe?` + q.toString();
  try {
    const res = await fetch(url);
    const r = await res.json();
    if (r && r.success) return { ok: true };
    try { grecaptcha.reset(widget); } catch (e) {}
    const text = JSON.stringify(r || {}).toLowerCase();
    if (text.includes("captcha")) return { ok: false, msg: "The robot check didn't go through. Tick the box again." };
    if (r && r.errors && r.errors.fields && r.errors.fields.email) return { ok: false, msg: "That email doesn't look right. Try again?" };
    return { ok: false, msg: "Something went wrong. Try again, or email thechewdown@gmail.com and we'll add you." };
  } catch (e) {
    try { grecaptcha.reset(widget); } catch (x) {}
    if (navigator.onLine === false) return { ok: false, msg: "You look offline. Try again when you're connected." };
    return { ok: false, msg: "Something went wrong. Try again, or email thechewdown@gmail.com and we'll add you." };
  }
};
