import {logger} from "@vendetta";

export function debugLog(...args) {
    console.log("[HideFriends]", ...args);
    logger.log("HideFriends:", ...args);
}

export function debugError(...args) {
    console.error("[HideFriends]", ...args);
    logger.error("HideFriends:", ...args);
}
