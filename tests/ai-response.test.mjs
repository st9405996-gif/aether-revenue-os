import test from "node:test";
import assert from "node:assert/strict";
import { normalizeWorkersAiResponse } from "../workers/api/src/ai-response.js";

test("normalizes Workers AI chat-completion string content", () => {
  assert.deepEqual(normalizeWorkersAiResponse({ choices: [{ message: { content: "  summary  " }, finish_reason: "stop" }] }), {
    text: "summary", finishReason: "stop"
  });
});

test("normalizes text-part arrays and ignores non-text parts", () => {
  const result = normalizeWorkersAiResponse({ choices: [{ message: { content: [
    { type: "text", text: "First section" }, { type: "image", image: "ignored" }, { text: "Second section" }
  ] } }] });
  assert.equal(result.text, "First section\nSecond section");
});

test("normalizes direct and nested response envelopes", () => {
  assert.equal(normalizeWorkersAiResponse({ response: "direct text" }).text, "direct text");
  assert.equal(normalizeWorkersAiResponse({ response: { choices: [{ message: { content: "nested text" } }] } }).text, "nested text");
});

test("returns empty text for empty or unsupported envelopes instead of object strings", () => {
  assert.equal(normalizeWorkersAiResponse({ choices: [{ message: { content: null } }] }).text, "");
  assert.equal(normalizeWorkersAiResponse({ response: { data: 123 } }).text, "");
});
