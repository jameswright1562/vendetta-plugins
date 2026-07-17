import {storage} from "@vendetta/plugin";
import {debugError, debugLog} from "./debug";
import {describeMessage, getAuthorId, getAuthorLabel} from "./messages";

export function ensureHiddenUsers() {
    if (!storage.hiddenUsers || typeof storage.hiddenUsers !== "object" || Array.isArray(storage.hiddenUsers)) {
        storage.hiddenUsers = {};
    }

    return storage.hiddenUsers;
}

export function hideUser(message) {
    const authorId = getAuthorId(message);
    if (!authorId) {
        debugError("Could not persist hidden user; missing author id", describeMessage(message));
        return;
    }

    const hiddenUsers = ensureHiddenUsers();
    hiddenUsers[authorId] = {
        id: authorId,
        label: getAuthorLabel(message),
        hiddenAt: Date.now()
    };
    debugLog("Persisted hidden user", authorId, hiddenUsers[authorId]);
}

export function unhideUser(message) {
    const authorId = getAuthorId(message);
    if (!authorId) return;

    delete ensureHiddenUsers()[authorId];
    debugLog("Removed hidden user", authorId);
}

export function isHiddenUserMessage(message) {
    const authorId = getAuthorId(message);
    return Boolean(authorId && ensureHiddenUsers()[authorId]);
}
