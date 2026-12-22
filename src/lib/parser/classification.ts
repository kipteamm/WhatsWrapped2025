import { Actions } from "../actions";

const MEDIA_MARKERS = ["omitted", "ausgeschlossen", "media not included", "file attached", "datei angehängt"];
const EDIT_MARKERS = ["edited", "bearbeitet"];
const DELETE_MARKERS = ["this message was deleted", "you deleted this message"];


export function extractActions(content: string, isSystem: boolean, hasAttachment: boolean): {
    actions: Actions[];
    unparsedMarkers: string[];
} {
    const actions: Actions[] = [];
    const unparsedMarkers: string[] = [];
    const lower = content.toLowerCase();

    if (hasAttachment || MEDIA_MARKERS.some((m) => lower.includes(m))) {
        actions.push(Actions.MEDIA);
    }
    if (EDIT_MARKERS.some((m) => lower.includes(m))) {
        actions.push(Actions.EDIT);
    }
    if (DELETE_MARKERS.some((m) => lower.includes(m))) {
        actions.push(Actions.DELETE);
    }
    if (isSystem && (lower.includes("subject") || lower.includes("icon") || lower.includes("group"))) {
        actions.push(Actions.GROUP_EDIT);
    }

    const angleMatches = content.match(/<[^>]+>/g) ?? [];
    for (const marker of angleMatches) {
        const normalized = marker.toLowerCase();
        const known =
            MEDIA_MARKERS.some((m) => normalized.includes(m)) ||
            EDIT_MARKERS.some((m) => normalized.includes(m)) ||
            DELETE_MARKERS.some((m) => normalized.includes(m));
        if (!known) {
            unparsedMarkers.push(marker);
        }
    }

    return { actions, unparsedMarkers };
}