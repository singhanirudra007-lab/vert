"use client";

import { GlassNavbar } from "@glinui/ui";

export function GlassNavbarHero() {
  return (
    <GlassNavbar aria-label="Primary navigation" className="vert-glass">
      <a className="brand" href="./" aria-label="Vert home">
        <img className="mark" src="vert-mark.svg" width="28" height="28" alt="" />Vert
      </a>
      <div className="glass-links">
        <a href="#tools">Tools</a>
        <a href="./#how">How it works</a>
        <a href="./#about">About</a>
      </div>
      <button className="pill" type="button" data-choose-file>Choose a file</button>
    </GlassNavbar>
  );
}
