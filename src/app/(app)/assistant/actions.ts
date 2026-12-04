"use server";
import { refresh } from "next/cache";
import { AssistantLimit, applyProposal, clearHistory, sendMessage, undoProposal } from "@/lib/server/assistant";
import { UserError } from "@/lib/server/app";
import { getContext } from "@/lib/server/context";

export type ActionResult = { ok: true } | { ok: false; code: string };

export async function sendAssistantAction(text: string): Promise<ActionResult> {
  const { subscriberId, lang, now } = await getContext();
  if (typeof text !== "string") return { ok: false, code: "empty" };
  try {
    await sendMessage(subscriberId, text, lang, now);
  } catch (e) {
    if (e instanceof AssistantLimit) return { ok: false, code: e.code };
    console.error("assistant_error", e instanceof Error ? e.name : "unknown"); // no message content in logs
    return { ok: false, code: "error" };
  }
  refresh();
  return { ok: true };
}

export async function applyProposalAction(id: string): Promise<ActionResult> {
  const { subscriberId } = await getContext();
  try {
    await applyProposal(subscriberId, String(id));
  } catch (e) {
    if (e instanceof UserError) return { ok: false, code: e.code };
    throw e;
  }
  refresh();
  return { ok: true };
}

export async function undoProposalAction(id: string): Promise<ActionResult> {
  const { subscriberId } = await getContext();
  try {
    await undoProposal(subscriberId, String(id));
  } catch (e) {
    if (e instanceof UserError) return { ok: false, code: e.code };
    throw e;
  }
  refresh();
  return { ok: true };
}

export async function clearAssistantAction(): Promise<ActionResult> {
  const { subscriberId } = await getContext();
  await clearHistory(subscriberId);
  refresh();
  return { ok: true };
}
