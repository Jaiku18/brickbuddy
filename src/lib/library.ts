/**
 * Entry point for `openui generate src/lib/library.ts --spec`, which writes both exports to
 * `src/generated/spec.json`. The browser renders with `library`; the server prompts the model
 * with the generated spec, so both always come from this one file.
 */
import {
  library as baseLibrary,
  promptOptions as basePromptOptions,
} from "@openuidev/intelligent-ui-library";
import type { PromptOptions } from "@openuidev/react-lang";

import { brickComponents } from "@/components/bricks/brick-model";
import { MyBricks } from "@/components/bricks/my-bricks";
import { BUILD_EXAMPLES, BUILD_RULES } from "@/lib/bricks/prompt";

export const library = baseLibrary.extend({
  components: { add: [...brickComponents, MyBricks] },
});

export const promptOptions: PromptOptions = {
  ...basePromptOptions,
  additionalRules: [...BUILD_RULES, ...(basePromptOptions.additionalRules ?? [])],
  examples: [...BUILD_EXAMPLES, ...(basePromptOptions.examples ?? [])],
};
