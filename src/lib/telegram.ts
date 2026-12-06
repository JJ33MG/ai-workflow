import { config } from "../config.js";

const MAX_LEN = 4000; // Telegram's limit is 4096; leave room

export const isTelegramConfigured = () => Boolean(config.telegram.botToken && config.telegram.chatId);

async function call<T>(method: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${config.telegram.botToken}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!json.ok) throw new Error(`Telegram ${method} failed: ${json.description ?? res.status}`);
  return json.result;
}

export type Button = { text: string; callback_data: string };
/** A button that opens a link (6 Dec: the clip, and the page to submit it). */
export type UrlButton = { text: string; url: string };

/** Approve and reject under every approval; publications also get "approve all" (money decisions never do). */
export function approvalButtons(id: string, kind: string): Button[][] {
  const rows: Button[][] = [[{ text: "✅ Goedkeuren", callback_data: `approve:${id}` }, { text: "❌ Afwijzen", callback_data: `reject:${id}` }]];
  if (kind === "etsy_publish") rows.push([{ text: "✅ Alles goedkeuren (alle publicaties)", callback_data: "approve:alles" }]);
  return rows;
}

type ButtonCommand = "approve" | "reject" | "idea_build" | "idea_later" | "idea_no";

/** A tapped button back into a command: approvals and Scout's idea votes. */
export function parseButton(data: string | undefined): { command: ButtonCommand; args: string[] } | null {
  const m = /^(approve|reject|idea_build|idea_later|idea_no):([A-Za-z0-9_-]{1,64})$/.exec(data ?? "");
  return m ? { command: m[1] as ButtonCommand, args: [m[2]] } : null;
}

/** Sends to Jarne's chat, optionally with buttons under the (last) message. Without a bot token it prints to stdout. */
export async function notify(text: string, buttons?: (Button | UrlButton)[][]): Promise<void> {
  if (!isTelegramConfigured()) {
    console.log(`[telegram:not-configured]\n${text}`);
    return;
  }
  const chunks = splitMessage(text);
  for (const [i, chunk] of chunks.entries()) {
    const markup = buttons && i === chunks.length - 1 ? { reply_markup: { inline_keyboard: buttons } } : {};
    await call("sendMessage", { chat_id: config.telegram.chatId, text: chunk, ...markup });
  }
}

export type Photo = { url: string; caption?: string };

/** Telegram albums: at most 10 photos each, captions cut to 1024 characters, photos without an address skipped. */
export function mediaGroups(photos: Photo[]): { type: "photo"; media: string; caption?: string }[][] {
  const items = photos.filter((p) => p.url).map((p) => ({ type: "photo" as const, media: p.url, ...(p.caption ? { caption: p.caption.slice(0, 1024) } : {}) }));
  const groups: (typeof items)[] = [];
  for (let i = 0; i < items.length; i += 10) groups.push(items.slice(i, i + 10));
  return groups;
}

/** Sends photos (by public URL) to Jarne's chat: one photo alone, more as albums. A failing photo never blocks the rest. */
export async function notifyPhotos(photos: Photo[]): Promise<void> {
  if (!isTelegramConfigured()) return;
  for (const group of mediaGroups(photos)) {
    try {
      if (group.length === 1) await call("sendPhoto", { chat_id: config.telegram.chatId, photo: group[0].media, caption: group[0].caption });
      else await call("sendMediaGroup", { chat_id: config.telegram.chatId, media: group });
    } catch (err) {
      console.warn(`[telegram] photos not sent: ${(err as Error).message}`);
    }
  }
}

/** Sends a video (by public URL) to Jarne's chat, so he sees and hears it before approving. Never blocks the question. */
export async function notifyVideo(url: string, caption?: string): Promise<void> {
  if (!isTelegramConfigured()) return;
  try {
    await call("sendVideo", { chat_id: config.telegram.chatId, video: url, ...(caption ? { caption: caption.slice(0, 1024) } : {}), supports_streaming: true });
  } catch (err) {
    console.warn(`[telegram] video not sent: ${(err as Error).message}`);
  }
}

export function splitMessage(text: string, max = MAX_LEN): string[] {
  const chunks: string[] = [];
  let rest = text;
  while (rest.length > max) {
    let cut = rest.lastIndexOf("\n", max);
    if (cut < max / 2) cut = max;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^\n/, "");
  }
  if (rest) chunks.push(rest);
  return chunks;
}

interface Update {
  update_id: number;
  message?: {
    chat: { id: number };
    text?: string;
    caption?: string;
    photo?: { file_id: string; file_size?: number }[];
    document?: { file_id: string; file_name?: string; mime_type?: string };
  };
  callback_query?: { id: string; data?: string; message?: { chat: { id: number }; message_id: number } };
}

export type CommandHandler = (command: string, args: string[]) => Promise<string>;
/** A photo or PDF Jarne sent (with its caption): answered by the CEO agent. */
export type FileHandler = (caption: string, files: { name: string; type: string; data: string }[]) => Promise<string>;

/** Downloads a file Jarne sent to the bot, as base64. */
async function downloadFile(fileId: string): Promise<string> {
  const file = await call<{ file_path: string }>("getFile", { file_id: fileId });
  const res = await fetch(`https://api.telegram.org/file/bot${config.telegram.botToken}/${file.file_path}`);
  if (!res.ok) throw new Error(`Telegram download failed: ${res.status}`);
  return Buffer.from(await res.arrayBuffer()).toString("base64");
}

/**
 * Long-polls for commands. Only messages from TELEGRAM_CHAT_ID are handled,
 * so nobody else who finds the bot can approve spending.
 */
export function startCommandPolling(handler: CommandHandler, onFile?: FileHandler): () => void {
  if (!isTelegramConfigured()) return () => {};
  let stopped = false;
  let offset = 0;

  const loop = async () => {
    while (!stopped) {
      try {
        const updates = await call<Update[]>("getUpdates", { offset, timeout: 30, allowed_updates: ["message", "callback_query"] });
        for (const u of updates) {
          offset = u.update_id + 1;
          const cb = u.callback_query;
          if (cb) {
            // A tapped button: only from Jarne's own chat, like typed commands.
            const parsed = parseButton(cb.data);
            const fromJarne = cb.message && String(cb.message.chat.id) === config.telegram.chatId;
            await call("answerCallbackQuery", { callback_query_id: cb.id, text: parsed && fromJarne ? "Bezig…" : "Niet toegestaan" }).catch(() => {});
            if (!parsed || !fromJarne) continue;
            const reply = await handler(parsed.command, parsed.args).catch((err: Error) => `Error: ${err.message}`);
            // The buttons are used: take them away so a second tap cannot happen.
            await call("editMessageReplyMarkup", { chat_id: config.telegram.chatId, message_id: cb.message!.message_id, reply_markup: { inline_keyboard: [] } }).catch(() => {});
            await notify(reply);
            continue;
          }
          const msg = u.message;
          if (!msg || String(msg.chat.id) !== config.telegram.chatId) continue;
          // A screenshot or PDF: the CEO agent looks at it and answers.
          if (onFile && (msg.photo?.length || msg.document)) {
            await notify("📎 Ontvangen, de CEO kijkt ernaar…");
            try {
              const files = msg.photo?.length
                ? [{ name: "screenshot.jpg", type: "image/jpeg", data: await downloadFile(msg.photo[msg.photo.length - 1].file_id) }]
                : [{ name: msg.document!.file_name ?? "bestand", type: msg.document!.mime_type ?? "", data: await downloadFile(msg.document!.file_id) }];
              await notify(await onFile(msg.caption ?? "", files));
            } catch (err) {
              await notify(`Kon het bestand niet bekijken: ${(err as Error).message}`);
            }
            continue;
          }
          if (!msg.text) continue;
          const [command, ...args] = msg.text.trim().split(/\s+/);
          if (!command.startsWith("/")) continue;
          const reply = await handler(command.slice(1).split("@")[0].toLowerCase(), args).catch(
            (err: Error) => `Error: ${err.message}`,
          );
          await notify(reply);
        }
      } catch (err) {
        console.error("[telegram] polling error:", err);
        await new Promise((r) => setTimeout(r, 5000));
      }
    }
  };
  void loop();
  return () => {
    stopped = true;
  };
}
