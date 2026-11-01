"use client";

import Hero from "./Hero";

/**
 * Modern India's front door, for Rahasya Nagar: the opening of a railway
 * thriller, played by the scroll. A train passes in the rain; you walk up
 * onto the platform; the name and the way in come up there, and going in
 * runs the train between screens to the desk's station.
 */
export default function RahasyaLanding(props: {
  enter: string;
  signedIn: string;
  onEnter: () => void;
  onQuit: () => void;
}) {
  return (
    <div className="rn-landing">
      <Hero {...props} />
    </div>
  );
}
