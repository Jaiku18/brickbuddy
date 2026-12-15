"use client";

import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import { Renderer } from "@openuidev/react-lang";
import { useState } from "react";

import {
  CAR_PROGRAM,
  IDEAS_PROGRAM,
  MY_BRICKS_PROGRAM,
  ROBOT_PROGRAM,
  SPACESHIP_PROGRAM,
  STATION_PROGRAM,
  TUGBOAT_PROGRAM,
} from "@/lib/bricks/prompt";
import { library } from "@/lib/library";

const PROGRAMS = [
  { id: "car", label: "Car", program: CAR_PROGRAM },
  { id: "ship", label: "Spaceship", program: SPACESHIP_PROGRAM },
  { id: "robot", label: "Robot", program: ROBOT_PROGRAM },
  { id: "boat", label: "Boat", program: TUGBOAT_PROGRAM },
  { id: "station", label: "Battle station", program: STATION_PROGRAM },
  { id: "mine", label: "My bricks", program: MY_BRICKS_PROGRAM },
  { id: "ideas", label: "What can I build?", program: IDEAS_PROGRAM },
];

/**
 * Renders sample answers with the real library, no model or API key needed.
 * Useful for the demo video and for checking component changes.
 */
export default function DemoView() {
  const [tab, setTab] = useState(PROGRAMS[0].id);
  const current = PROGRAMS.find((p) => p.id === tab) ?? PROGRAMS[0];
  return (
    <ThemeProvider mode="light">
      <main style={{ maxWidth: 1040, margin: "0 auto", padding: "28px 20px 64px" }}>
        <div style={{ display: "flex", gap: 8, marginBottom: 24, alignItems: "center", flexWrap: "wrap" }}>
          <strong style={{ fontSize: 18, marginRight: "auto" }}>BrickBuddy · sample builds</strong>
          {PROGRAMS.map((p) => (
            <button
              key={p.id}
              onClick={() => setTab(p.id)}
              style={{
                padding: "6px 14px",
                borderRadius: 999,
                border: "1px solid #ccc",
                background: tab === p.id ? "#1f2937" : "transparent",
                color: tab === p.id ? "#fff" : "inherit",
                cursor: "pointer",
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
        <Renderer
          key={tab}
          response={current.program}
          library={library}
          isStreaming={false}
          onAction={(e) => console.log("[BrickBuddy action]", e)}
        />
      </main>
    </ThemeProvider>
  );
}
