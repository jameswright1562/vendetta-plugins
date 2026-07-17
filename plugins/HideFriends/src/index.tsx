import {FluxDispatcher, React} from "@vendetta/metro/common";
import {after, before} from "@vendetta/patcher";
import {debugError, debugLog} from "./debug";
import {applyHiddenUsersFromAction, clearPendingDeletes} from "./deleteMessages";
import {ensureHiddenUsers} from "./hiddenUsers";
import {findActionRows, HideFriendRow, LazyActionSheet, logActionSheetAvailability} from "./actionSheet";
import {describeMessage} from "./messages";

let patches = [];

function onLoad() {
    debugLog("onLoad start");
    logActionSheetAvailability();
    ensureHiddenUsers();

    patches.push(after("dispatch", FluxDispatcher, ([action]) => {
        applyHiddenUsersFromAction(action);
    }));

    if (!LazyActionSheet) {
        debugError("Could not find LazyActionSheet");
        return;
    }

    patches.push(before("openLazy", LazyActionSheet, ([component, key, msg]) => {
        const message = msg?.message;
        if (key !== "MessageLongPressActionSheet" || !message || !component?.then) return;

        component.then(instance => {
            const unpatch = after("default", instance, (_, component) => {
                React.useEffect(() => () => {
                    unpatch();
                }, []);

                const buttons = findActionRows(component);
                if (!buttons) {
                    debugError("Could not find action sheet button list", describeMessage(message));
                    return;
                }

                buttons.splice(3, 0, <HideFriendRow message={message} />);
            });
        }).catch(error => {
            debugError("Action sheet component promise failed", error);
        });
    }));

    debugLog("onLoad complete", patches.length);
}

export default {
    onLoad,
    onUnload: () => {
        debugLog("onUnload start", patches.length);

        for (const unpatch of patches) {
            unpatch();
        }

        patches = [];
        clearPendingDeletes();
        debugLog("onUnload complete");
    }
};
