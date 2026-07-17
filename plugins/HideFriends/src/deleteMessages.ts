import {findByStoreName} from "@vendetta/metro";
import {FluxDispatcher} from "@vendetta/metro/common";
import {debugError, debugLog} from "./debug";
import {collectMessages, describeMessage, getAuthorId, getMessageChannelId, getMessageKey} from "./messages";
import {ensureHiddenUsers, isHiddenUserMessage} from "./hiddenUsers";

const pendingDeletes = new Set();
const MessageStore = findByStoreName("MessageStore");

export function clearPendingDeletes() {
    pendingDeletes.clear();
}

function dispatchDelete(channelId, id, reason) {
    const key = getMessageKey(channelId, id);
    if (!key || pendingDeletes.has(key)) return;

    pendingDeletes.add(key);
    setTimeout(() => {
        try {
            debugLog("Dispatching MESSAGE_DELETE", {key, reason});
            FluxDispatcher.dispatch({
                type: "MESSAGE_DELETE",
                channelId,
                id,
                __vml_cleanup: true,
                otherPluginBypass: true
            });
        } catch (error) {
            debugError("Failed to dispatch MESSAGE_DELETE", key, error);
        } finally {
            pendingDeletes.delete(key);
        }
    }, 0);
}

export function dispatchDeleteForMessage(message, reason) {
    dispatchDelete(getMessageChannelId(message), message?.id, reason);
}

function collectCurrentChannelMessages(channelId) {
    const candidates = [];

    try {
        if (MessageStore?.getMessages && channelId) {
            candidates.push(MessageStore.getMessages(channelId));
        }
    } catch (error) {
        debugError("MessageStore.getMessages failed", error);
    }

    try {
        if (MessageStore?.getMessagesForChannel && channelId) {
            candidates.push(MessageStore.getMessagesForChannel(channelId));
        }
    } catch (error) {
        debugError("MessageStore.getMessagesForChannel failed", error);
    }

    candidates.push(MessageStore);
    return collectMessages(candidates);
}

export function sweepMessagesFromUser(seedMessage, reason) {
    const authorId = getAuthorId(seedMessage);
    const channelId = getMessageChannelId(seedMessage);
    if (!authorId) return;

    const matches = collectCurrentChannelMessages(channelId).filter(message =>
        getAuthorId(message) === authorId &&
        (!channelId || getMessageChannelId(message) === channelId)
    );

    debugLog("Sweeping messages from hidden user", {
        reason,
        authorId,
        channelId,
        count: matches.length,
        messages: matches.slice(0, 10).map(describeMessage)
    });

    dispatchDeleteForMessage(seedMessage, `${reason}:seed`);

    for (const message of matches) {
        dispatchDeleteForMessage(message, reason);
    }
}

export function applyHiddenUsersFromAction(action) {
    if (!action || action.type === "MESSAGE_DELETE") return;
    if (Object.keys(ensureHiddenUsers()).length === 0) return;

    const hiddenMatches = collectMessages(action).filter(isHiddenUserMessage);
    if (hiddenMatches.length === 0) return;

    debugLog("Found messages from hidden users", {
        type: action.type,
        count: hiddenMatches.length,
        messages: hiddenMatches.slice(0, 10).map(describeMessage)
    });

    for (const message of hiddenMatches) {
        dispatchDeleteForMessage(message, `dispatcher:${action.type}`);
    }
}
