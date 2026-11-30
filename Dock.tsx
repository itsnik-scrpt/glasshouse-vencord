/*
 * Classic layout dock: Discord keeps its own server rail and channel list, and the
 * Glasshouse tools (member finder, members pane, focus, calculator, assistant,
 * settings) sit in a small floating bar in the title bar.
 */

import { GuildStore, ReactDOM, SelectedGuildStore, useEffect, useState } from "@webpack/common";

import { AssistantFloat, isAssistantFloating, isAssistantOpen, setAssistantOpen, toggleAssistant, useAssistant } from "./Assistant";
import { Calculator } from "./Calculator";
import { I, Icon, ModDrawer, useServerBanner, useStores } from "./Hub";
import { QuickSettings } from "./QuickSettings";
import { apply, portalHost, settings } from "./settings";

type Panel = null | "mod" | "prefs" | "calc";

export function Dock() {
    useStores([SelectedGuildStore, GuildStore]);
    const s = settings.use(["focusMode", "hideMembers"]);
    const [panel, setPanel] = useState<Panel>(null);
    const toggle = (which: Exclude<Panel, null>) => setPanel(v => v === which ? null : which);
    useAssistant();
    const aiFloating = isAssistantFloating();
    const aiPage = isAssistantOpen();

    const guildId = SelectedGuildStore.getGuildId();
    const guild: any = guildId ? GuildStore.getGuild(guildId) : null;
    useServerBanner(guildId, guild);

    // Same shortcuts as the hub. Only one of the two is mounted at a time.
    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if (!e.ctrlKey || !e.altKey || e.shiftKey) return;
            const k = e.key.toLowerCase();
            if (k === "d") toggle("mod");
            else if (k === "c") toggle("calc");
            else if (k === "a") toggleAssistant();
            else return;
            e.preventDefault();
        };
        document.addEventListener("keydown", onKey, true);
        return () => document.removeEventListener("keydown", onKey, true);
    }, []);

    // The member finder needs a server; leaving one closes it.
    useEffect(() => { if (!guildId) setPanel(v => v === "mod" ? null : v); }, [guildId]);

    const flip = (key: "focusMode" | "hideMembers") => {
        settings.store[key] = !settings.store[key];
        apply();
    };

    const tool = (label: string, icon: string, on: boolean, run: () => void, disabled = false) => (
        <button className={"gh-tool" + (on ? " gh-on" : "")} aria-label={label} title={label} disabled={disabled} onClick={run}>
            <Icon d={icon} />
        </button>
    );

    return (
        <>
            <div className="gh-dock-inner">
                {tool("Find and moderate members (Ctrl+Alt+D)", I.shield, panel === "mod", () => toggle("mod"), !guildId)}
                {tool("Members pane (Ctrl+Alt+M)", I.users, !s.hideMembers, () => flip("hideMembers"))}
                {tool("Focus on chat (Ctrl+Alt+F)", I.focus, s.focusMode, () => flip("focusMode"))}
                <span className="gh-dock-sep" />
                {tool("Calculator (Ctrl+Alt+C)", I.calc, panel === "calc", () => toggle("calc"))}
                {tool("Assistant window (Ctrl+Alt+A)", I.spark, aiFloating, toggleAssistant)}
                {tool("Assistant full chat", I.expand, aiPage, () => setAssistantOpen(!aiPage))}
                <span className="gh-dock-sep" />
                {tool("Glasshouse settings", I.sliders, panel === "prefs", () => toggle("prefs"))}
            </div>

            {panel === "prefs" && <QuickSettings onClose={() => setPanel(null)} />}
            {panel === "calc" && <Calculator onClose={() => setPanel(null)} />}
            {panel === "mod" && guildId && <ModDrawer guildId={guildId} onClose={() => setPanel(null)} />}
            {aiFloating && <AssistantFloat />}
            {s.focusMode && ReactDOM.createPortal(
                <button className="gh-focus-exit" onClick={() => flip("focusMode")} aria-label="Exit focus (Ctrl+Alt+F)">
                    <Icon d={I.x} size={14} />
                    <span>Exit focus</span>
                </button>,
                portalHost()
            )}
        </>
    );
}
