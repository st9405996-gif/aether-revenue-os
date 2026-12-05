type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as UnknownRecord
    : null;
}

function textFromContent(value: unknown, depth = 0): string {
  if (depth > 5 || value == null) return "";
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    return value.map((part) => {
      if (typeof part === "string") return part;
      const item = asRecord(part);
      if (!item) return "";
      return textFromContent(item.text ?? item.content ?? item.output_text, depth + 1);
    }).filter(Boolean).join("\n").trim();
  }
  const record = asRecord(value);
  if (!record) return "";
  for (const key of ["text", "content", "output_text", "generated_text", "response"]) {
    const text = textFromContent(record[key], depth + 1);
    if (text) return text;
  }
  return "";
}

/** Normalize Workers AI chat and text-generation response envelopes without stringifying objects. */
export function normalizeWorkersAiResponse(value: unknown): { text: string; finishReason: string | null } {
  const root = asRecord(value);
  if (!root) return { text: textFromContent(value), finishReason: null };

  const choices = Array.isArray(root.choices) ? root.choices : [];
  for (const choiceValue of choices) {
    const choice = asRecord(choiceValue);
    if (!choice) continue;
    const message = asRecord(choice.message);
    const text = textFromContent(message?.content ?? choice.text ?? choice.content);
    if (text) {
      return {
        text,
        finishReason: typeof choice.finish_reason === "string" ? choice.finish_reason : null
      };
    }
  }

  const direct = textFromContent(root.response ?? root.output_text ?? root.generated_text ?? root.text ?? root.content);
  if (direct) return { text: direct, finishReason: typeof root.finish_reason === "string" ? root.finish_reason : null };

  // Some wrappers place the chat-completion envelope under response.
  const nested = asRecord(root.response);
  if (nested) return normalizeWorkersAiResponse(nested);
  return { text: "", finishReason: null };
}
