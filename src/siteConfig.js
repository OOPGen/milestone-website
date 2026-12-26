/* ==========================================================================
   Milestone Junior Level Up Academy: central site configuration

   SINGLE SOURCE OF TRUTH for the school's name, tagline and contact details.
   Change a value here and it updates everywhere on the public website.

   Anything set to null is shown on the site as "To be confirmed".
   ========================================================================== */

export const site = {
  name: 'Milestone Junior Level Up Academy',
  shortName: 'Milestone',

  // Proposed brand line. Change it here, or set to '' to remove it.
  tagline: 'Every Child. A Brighter Milestone.',

  // Address of the live website, with no trailing slash. Used for canonical
  // links, social previews, robots.txt and the sitemap. The final domain is not
  // confirmed yet, so this is the Cloudflare preview address.
  url: 'https://milestone-website.jeremichaeljunior.workers.dev',

  // LAUNCH SWITCH. While false, every page asks search engines not to index it.
  // Set to true when the school approves the site for the public.
  searchable: false,
};

export const contact = {
  // CONFIRMED by the site owner as the parent-enquiry number.
  whatsappDigits: '48791753077', // international format, digits only
  whatsappDisplay: '+48 791 753 077',

  // From the school's printed materials.
  phoneDisplay: '+263 773 072 639',
  phoneHref: 'tel:+263773072639',
  email: 'milestonejnrlevelupacademy@gmail.com',

  // The gate banner reads "1838 Raylands Heritage"; earlier website copy read
  // "1838 Raylands Park Estate". Only the part both agree on is published.
  address: '1838 Raylands, Gweru, Zimbabwe',
  // Set to a Google Maps link once the school confirms the exact location. The
  // Contact page then shows a directions button instead of the placeholder.
  mapUrl: null,

  hours: null, // e.g. 'Monday to Friday, 07:00 to 16:30'
};

// Add { label: 'Facebook', url: 'https://…' } for each official account.
export const social = [];

/**
 * Cloudflare Turnstile site key. Public by design. The matching
 * TURNSTILE_SECRET_KEY is a Worker secret and never appears here.
 * While empty, no widget is shown and the Worker skips verification.
 */
export const turnstileSiteKey =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_TURNSTILE_SITE_KEY) || '';

/** Build an official wa.me click-to-chat link with a pre-filled message. */
export function waLink(message) {
  return 'https://wa.me/' + contact.whatsappDigits +
    (message ? '?text=' + encodeURIComponent(message) : '');
}
