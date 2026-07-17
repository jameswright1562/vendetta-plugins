import {findByProps} from "@vendetta/metro";
import {React, ReactNative, stylesheet} from "@vendetta/metro/common";
import {getAssetIDByName as getAssetId} from "@vendetta/ui/assets";
import {findInReactTree} from "@vendetta/utils";
import {semanticColors} from "@vendetta/ui";
import {debugError, debugLog} from "./debug";
import {sweepMessagesFromUser} from "./deleteMessages";
import {describeMessage} from "./messages";
import {hideUser, isHiddenUserMessage, unhideUser} from "./hiddenUsers";

export const LazyActionSheet = findByProps("openLazy", "hideActionSheet");

const {ActionSheetRow} = findByProps("ActionSheetRow") ?? {};
const {FormRow} = findByProps("FormRow") ?? {};
const styles = stylesheet.createThemedStyleSheet({
    icon: {
        width: 24,
        height: 24,
        tintColor: semanticColors.INTERACTIVE_NORMAL
    }
});

export function logActionSheetAvailability() {
    debugLog("Action sheet availability", {
        LazyActionSheet: Boolean(LazyActionSheet),
        ActionSheetRow: Boolean(ActionSheetRow),
        FormRow: Boolean(FormRow)
    });
}

function getElementName(element) {
    try {
        const type = element?.type;
        if (!type) return typeof element;
        return type.displayName || type.name || type.render?.name || type.type?.name || String(type);
    } catch (error) {
        return `unknown:${error?.message ?? String(error)}`;
    }
}

export function findActionRows(root) {
    const oldMatch = findInReactTree(root, x => x?.[0]?.type?.name === "ButtonRow");
    if (oldMatch) return oldMatch;

    return findInReactTree(root, x => {
        if (!Array.isArray(x) || x.length < 2) return false;

        const names = x.map((item) => getElementName(item));
        const hasRows = names.filter((name) =>
            /row|button|action|pressable|touchable/i.test(name)
        ).length >= 2;

        const hasPressables = x.filter((item) =>
            typeof item?.props?.onPress === "function" ||
            typeof item?.props?.onLongPress === "function" ||
            item?.props?.label ||
            item?.props?.title
        ).length >= 2;

        return hasRows || hasPressables;
    });
}

function ActionRow({label, icon, onPress}) {
    if (ActionSheetRow) {
        return <ActionSheetRow
            label={label}
            icon={<ActionSheetRow.Icon
                source={icon}
                IconComponent={() => <ReactNative.Image resizeMode="cover" style={styles.icon} source={icon} />}
            />}
            onPress={onPress}
        />;
    }

    if (FormRow) {
        return <FormRow
            label={label}
            leading={<FormRow.Icon source={icon} />}
            onPress={onPress}
        />;
    }

    debugError("Could not find ActionSheetRow or FormRow");
    return null;
}

export function HideFriendRow({message}) {
    const hidden = isHiddenUserMessage(message);
    const label = hidden ? "Unhide User" : "Hide User";
    const icon = getAssetId(hidden ? "ic_visible_24px" : "ic_hide_password");

    return <ActionRow
        label={label}
        icon={icon}
        onPress={() => {
            debugLog(`${label} pressed`, describeMessage(message));

            if (hidden) {
                unhideUser(message);
            } else {
                hideUser(message);
                sweepMessagesFromUser(message, "button-press");
            }

            LazyActionSheet.hideActionSheet();
        }}
    />;
}
