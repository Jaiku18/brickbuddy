"use client";

import { usePersistedModel } from "@/hooks/use-persisted-model";
import { MODEL_OPTIONS } from "@/lib/models";
import { MyBricksButton, MyBricksPanel } from "@/components/bricks/my-bricks-panel";
import { inventorySize } from "@/lib/bricks/build";
import { inventorySummary } from "@/lib/bricks/inventory";
import { useInventory, useInventoryReady } from "@/lib/bricks/inventory-store";
import { WelcomeBrick } from "@/components/bricks/welcome-brick";
import { OPENUI_LOGO, STARTERS } from "@/lib/starters";
import { library } from "@/lib/library";
import { ThemeProvider } from "@openuidev/intelligent-ui-library";
import {
  AgentInterface,
  fetchLLM,
  ModelSwitcher,
  useOpenuiCloudStorage,
  useThemeModePreference,
  vercelAIAdapter,
  vercelAIMessageFormat,
} from "@openuidev/react-ui";

export default function CloudChat() {
  // Follows the system theme until the footer toggle is first used, then
  // remembers the choice.
  const { setPreference, mode } = useThemeModePreference();
  const [selectedModel, setSelectedModel] = usePersistedModel();
  // The user's saved bricks ride along with every request, so the AI can plan with them.
  const inventoryReady = useInventoryReady();
  const myBricksItems = useInventory((s) => s.items);
  const myBricks =
    inventoryReady && inventorySize(myBricksItems) > 0 ? inventorySummary(myBricksItems) : undefined;
  // The route returns the AI SDK's native UIMessage stream, so the browser
  // decodes it with the SDK's own adapter and message format.
  const llm = fetchLLM({
    url: "/api/chat",
    streamAdapter: vercelAIAdapter(),
    messageFormat: vercelAIMessageFormat,
    body: { model: selectedModel, myBricks },
  });

  const storage = useOpenuiCloudStorage({
    token: "/api/frontend-token",
    apiBaseUrl: "https://api.thesys.dev",
    features: { artifact: false },
  });

  return (
    <ThemeProvider mode={mode}>
      <AgentInterface
        storage={storage}
        llm={llm}
        componentLibrary={library}
        logoUrl={OPENUI_LOGO}
        theme={{ mode }}
        starters={STARTERS}
      >
        <AgentInterface.SidebarHeader agentName={<span className="bb-brand">BrickBuddy</span>} />
        <AgentInterface.SidebarFooter>
          <AgentInterface.ThemeModeToggle mode={mode} onModeChange={setPreference} />
        </AgentInterface.SidebarFooter>
        <AgentInterface.MobileHeader
          agentName=""
          logo={
            <ModelSwitcher
              models={MODEL_OPTIONS}
              value={selectedModel}
              onValueChange={setSelectedModel}
            />
          }
          actions={<MyBricksButton compact />}
        />
        <AgentInterface.ThreadHeader
          showChatTitle={false}
          start={
            <ModelSwitcher
              models={MODEL_OPTIONS}
              value={selectedModel}
              onValueChange={setSelectedModel}
            />
          }
          end={<MyBricksButton />}
        />
        <AgentInterface.Welcome
          image={<WelcomeBrick />}
          title="Name anything. Build it in bricks."
          description="Or tap 🧱 My bricks to list the bricks you own and see what you can build with them."
          starterVariant="card"
          glowAnimation
        />
        {/* Not a slot: rendered once, inside the chat, so its button can send messages. */}
        <MyBricksPanel />
      </AgentInterface>
    </ThemeProvider>
  );
}
