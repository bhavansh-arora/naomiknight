/* ==========================================================================
   Site settings: the only file Naomi (or we) need to touch to connect things.
   ========================================================================== */
window.SITE_CONFIG = {
  /* Where every enquiry goes. Any endpoint that accepts a JSON POST works:
     Formspree, Basin, a Make.com / Zapier webhook, monday.com via Make, etc.
     While this is empty, forms open a pre-filled email to Naomi instead. */
  formEndpoint: "",

  /* Optional: a Calendly / TidyCal / Acuity link for an obligation-free chat.
     When set, every [data-book] button opens it. */
  bookingUrl: "",

  /* Newsletter (the fort(k)nightly Insight Report). A Mailchimp form action
     URL or any JSON endpoint. While empty, sign-ups open a pre-filled email. */
  newsletterEndpoint: "",

  email: "naomi@naomiknight.co",

  /* Shown after someone sends an enquiry */
  replyPromise: "Naomi reads every enquiry herself and will be in touch to start the conversation."
};
