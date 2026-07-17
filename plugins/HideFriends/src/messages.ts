export function getMessageChannelId(message) {
    return message?.channel_id ?? message?.channelId;
}

export function getAuthorId(message) {
    return message?.author?.id ?? message?.authorId ?? message?.userId;
}

export function getAuthorLabel(message) {
    return message?.author?.username ?? message?.author?.globalName ?? message?.author?.displayName ?? getAuthorId(message);
}

export function getMessageKey(channelId, messageId) {
    if (!channelId || !messageId) return null;
    return `${channelId}:${messageId}`;
}

export function describeMessage(message) {
    try {
        if (!message) return "none";
        return JSON.stringify({
            id: message.id,
            channelId: getMessageChannelId(message),
            authorId: getAuthorId(message),
            author: getAuthorLabel(message),
            content: typeof message.content === "string" ? message.content.slice(0, 60) : undefined
        });
    } catch (error) {
        return `uninspectable:${error?.message ?? String(error)}`;
    }
}

export function collectMessages(value, output = [], seen = new Set(), depth = 0) {
    if (!value || depth > 8 || output.length >= 300) return output;
    if (typeof value !== "object") return output;
    if (seen.has(value)) return output;
    seen.add(value);

    if (Array.isArray(value)) {
        for (const item of value) collectMessages(item, output, seen, depth + 1);
        return output;
    }

    if (value.id && (value.channel_id || value.channelId) && (value.author || value.authorId || value.userId)) {
        output.push(value);
    }

    for (const key of Object.keys(value).slice(0, 40)) {
        collectMessages(value[key], output, seen, depth + 1);
    }

    return output;
}
