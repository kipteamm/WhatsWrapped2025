import { NBSP_SPACE, parseDateParts, parseTimeParts } from "./datetime";
import { isAttachment } from "./attachments";
import { extractActions } from "./classification";
import { isSystem } from "./system";
import type { RawMessage } from "../types";


const LINE_SPLIT = /\r\n|\r|\n/;
const BIDI_MARKS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
const HEADER_PREFIX =
    /^\[?(\d{1,4}[-/.]\d{1,2}[-/.]\d{1,4}),?\s+(\d{1,2}[:.]\d{2}(?:[:.]\d{2})?(?:\s*(?:AM|PM|am|pm))?)\]?\s*[-–—]?\s*/;


export class ChatParser {
    constructor() {}

    private cleanLine(raw: string): string {
        return raw
            .replace(/^\uFEFF/, "")
            .replace(BIDI_MARKS, "")
            .replace(NBSP_SPACE, " ")
            .trim();
    }

    parse(raw: string): { messages: RawMessage[]; unparsedLines: string[] } {
        const messages: RawMessage[] = [];
        const unparsedLines: string[] = [];

        for (const rawLine of raw.split(LINE_SPLIT)) {
            const line = this.cleanLine(rawLine);
            if (!line) continue;

            const headerMatch = line.match(HEADER_PREFIX);
            if (!headerMatch) {
                const last = messages.at(-1);
                
                if (!last) {
                    unparsedLines.push(line);
                    continue;
                }
                
                last.content = `${last.content}\n${line}`;
                continue;
            }

            const dateParts = parseDateParts(headerMatch[1]);
            const timeParts = parseTimeParts(headerMatch[2]);

            if (!dateParts || !timeParts) {
                unparsedLines.push(line);
                continue;
            }

            const rest = line.slice(headerMatch[0].length).trim();
            const colonIdx = rest.indexOf(":");
            const hasAuthor = colonIdx > 0 && colonIdx < 80 && !isSystem(rest);

            if (!hasAuthor) {
                messages.push({
                    dateParts,
                    time: timeParts,
                    author: ":WhatsApp:",
                    content: rest,
                    actions: [],
                    isSystem: true,
                });
                continue;
            }

            const author = rest.slice(0, colonIdx).trim();
            const content = rest.slice(colonIdx + 1).trim();
            const system = isSystem(content);
            const attachment = isAttachment(content);

            const { actions, unparsedMarkers } = extractActions(content, system, attachment);

            messages.push({
                dateParts,
                time: timeParts,
                author: system ? ":WhatsApp:" : author,
                content,
                actions,
                isSystem: system,
                hasAttachment: attachment,
            });
            
            unparsedLines.push(...unparsedMarkers);
        }

        return { messages, unparsedLines };
    }
}
