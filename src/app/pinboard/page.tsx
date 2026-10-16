import { redirect } from "next/navigation";

/**
 * The pinboard is off.
 *
 * It put every player on one realtime channel with presence tracking, and
 * presence is fan-out: one person picking up a pin cost a message to every
 * other person at the table. That is fine at eight players and falls over
 * well before seventy.
 *
 * The board itself is still in src/components/PinBoard.tsx and the page that
 * showed it is page.tsx.disabled beside this file. To put it back: restore
 * that file over this one, and restore the links in desk/CyberDesk.tsx,
 * desk/NoirDesk.tsx and SettingsMenu.tsx.
 */
export default function PinboardPage() {
  redirect("/table");
}
