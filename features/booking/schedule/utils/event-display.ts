/**
 * First word of the booked name.
 *
 * Both calendar grids give a booking about a seventh of the screen, so a
 * full "Alexandra Whitfield" either wraps over the rest of the block or
 * truncates to "Alexand…". guestName is a single free-text field rather
 * than separate first/last columns, so the first token is the best
 * available first name — a mononym is returned whole rather than blanked.
 *
 * Only for the grids: the day sheet and the appointment detail have the
 * width for a full name, and that is where a merchant works a booking.
 */
export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] || name;
}
