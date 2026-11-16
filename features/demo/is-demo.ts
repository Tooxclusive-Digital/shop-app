/**
 * The public demo (docs/demo/plan.md): this app built for the web and
 * shown to phone visitors at demo.salescenta.com. Visitors go straight
 * into Ìtura, a made-up Lagos store, with no sign-in or sign-up screens.
 * Set only on that web build.
 */
export const IS_DEMO = process.env.EXPO_PUBLIC_DEMO === "true";

/** "Start your free store": sign-up on the web dashboard, as in the
 *  desktop demo. */
export const SIGNUP_URL = "https://app.salescenta.com/signup";
