"use client";

import Hero, { RAHASYA_NAGAR, type Film } from "./Hero";

/**
 * A filmed front door for the Indian themes, played by the scroll. Modern
 * India's is Rahasya Nagar's railway opening (the default); Old India's is
 * the temple walk at dusk. Both end on the same words and buttons, and
 * going in runs the theme's own transition to the next screen.
 */
export default function RahasyaLanding({
  film = RAHASYA_NAGAR,
  look,
  ...props
}: {
  film?: Film;
  look?: "temple";
  enter: string;
  signedIn: string;
  onEnter: () => void;
  onQuit: () => void;
}) {
  return (
    <div className={`rn-landing ${look === "temple" ? "rn-temple" : ""}`}>
      <Hero film={film} {...props} />
    </div>
  );
}
