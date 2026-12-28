// URLs
const firebotRootUrl = `http://localhost:7472/`;
const firebotApiRootUrl = `${firebotRootUrl}api/v1`;
const zunderstreamAdminRootUrl = `${firebotRootUrl}plugins/zunderstream`;
const firebotWsUrl = `ws://localhost:7472/`;

// EventEmitter implemetation
class EventEmitter {
    constructor() {
        this.events = {};
    }

    on(event, listener) {
        if (typeof this.events[event] !== 'object') {
            this.events[event] = [];
        }

        this.events[event].push(listener);
    }

    removeListener(event, listener) {
        if (typeof this.events[event] === 'object') {
            let index = this.events[event].indexOf(listener);

            if (index > -1) {
                this.events[event].splice(index, 1);
            }
        }
    }

    emit(event) {
        console.debug(`zunderstream event ${event}`);
        if (typeof this.events[event] === 'object') {
            let listeners = this.events[event].slice();
            let args = [].slice.call(arguments, 1);

            for (let i = 0; i < listeners.length; i++) {
                listeners[i].apply(this, args);
            }
        }
    }

    once(event, listener) {
        this.on(event, function g() {
            this.removeListener(event, g);
            listener.apply(this, arguments);
        });
    }
}

// Shim for default generation
function uuid() {
    return uuidv4();
}

// https://stackoverflow.com/questions/105034/how-do-i-create-a-guid-uuid
function uuidv4() {
    return ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
    );
}

// Alert logic
var isAlertRunning = false;
var zunderstreamAlertQueue = [];

class ZunderstreamAlert {
    constructor(alertText = "", duration = 5, metadata = {}) {
        this.alertText = alertText;
        this.duration = duration;

        this.metadata = metadata;
    }
}

function runAlertLoop(alertHandler) {
    if (isAlertRunning !== true) {
        if (zunderstreamAlertQueue.length > 0) {
            isAlertRunning = true;

            alertHandler(zunderstreamAlertQueue.shift());

            isAlertRunning = false;
        }
    }
}

// WebSocket Events
const zunderstreamEvents = new EventEmitter();

const chatMessageEventName = "firebot-event-triggered:twitch:chat-message";

const customVariableEventName = "custom-variable";

const zunderstreamPropertyUpdatedEventName = "zunderstream:property-updated";

const zunderstreamTitleUpdatedEventName = "zunderstream:stream-title-updated";

const zunderstreamTpirConfigUpdatedEventName = "zunderstream:tpir-config-updated";
const zunderstreamTpirTitleUpdatedEventName = "zunderstream:tpir-title-updated";
const zunderstreamTpirContestantsUpdatedEventName = "zunderstream:tpir-contestants-updated";

const adBreakStartedEventName = "zunderstream:ad-break-started";

const channelGoalUpdatedEventName = "zunderstream:channel-goal-updated";

const refreshRaidersEventName = `zunderstream:refresh-raiders`;
const addRaiderEventName = `zunderstream:add-raider`;
const showRaidersEventName = `zunderstream:show-raiders`;

const customAlertEventName = "zunderstream:custom-alert";

const zunderstreamDosBootEventName = "zunderstream:bootdos";

const WIN98_EVENT_PREFIX = "zunderstream:win98";
const zunderstreamWin98SetActiveWindowEventName = `${WIN98_EVENT_PREFIX}:set-active-window`;
const zunderstreamWin98SetMaximizeButtonStateEventName = `${WIN98_EVENT_PREFIX}:set-maximize-button-state`;
const zunderstreamWin98PopupEventName = `${WIN98_EVENT_PREFIX}:show-popup`;
const zunderstreamWin98BalloonEventName = `${WIN98_EVENT_PREFIX}:show-balloon`;
const zunderstreamWin98ShowDialupWindowEventName = `${WIN98_EVENT_PREFIX}:show-dialup-window`;
const zunderstreamWin98HideDialupWindowEventName = `${WIN98_EVENT_PREFIX}:hide-dialup-window`;
const zunderstreamWin98SetDialupTextEventName = `${WIN98_EVENT_PREFIX}:set-dialup-text`;

const win98DesktopBackgroundPropertyName = "win98.desktopBackground";
const win98ShowGoalWindowPropertyName = "win98.showGoalWindow";

// Helper functions
async function getZunderstreamPropertyValue(property) {
    let url = `${zunderstreamAdminRootUrl}/property/${property}`;

    try {
        const response = await fetch(url);

        return JSON.parse(await response.text());
    } catch {
        return null;
    }
}

async function getFirebotCustomVariable(variableName) {
    let url = `${firebotApiRootUrl}/custom-variables/${variableName}`;

    try {
        const response = await fetch(url);

        return JSON.parse(await response.text());
    } catch {
        return null;
    }
}

async function setFirebotCustomVariable(variableName, value, ttl) {
    let url = `${firebotApiRootUrl}/custom-variables/${variableName}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: value, ttl: ttl })
    });
}

function setElementContents(elementId, contents) {
    document.getElementById(elementId).innerHTML = contents;
}

function setElementText(elementId, contents) {
    document.getElementById(elementId).innerText = contents;
}

function setElementStyleProperty(elementId, propName, value) {
    document.getElementById(elementId).style[propName] = value;
}

function setImageSource(elementId, url) {
    document.getElementById(elementId).src = url;
}

function addClassToElement(elementId, className) {
    document.getElementById(elementId).classList.add(className);
}

function removeClassFromElement(elementId, className) {
    document.getElementById(elementId).classList.remove(className);
}

function removeElement(elementId) {
    const element = document.getElementById(elementId);

    if (element) {
        element.remove();
    }
}

async function getStreamTitle() {
    const url = `${zunderstreamAdminRootUrl}/stream-title`;
    try {
        const response = await fetch(url);

        if (response.ok) {
            return await response.text();
        }
    }
    catch { }

    return undefined;
}

async function getTpirConfig() {
    const url = `${zunderstreamAdminRootUrl}/tpir-config`;
    try {
        const response = await fetch(url);

        if (response.ok) {
            return await response.json();
        }
    }
    catch { }

    return undefined;
}

async function getTpirContestants() {
    const url = `${zunderstreamAdminRootUrl}/tpir-contestants`;
    try {
        const response = await fetch(url);

        if (response.ok) {
            return await response.json();
        }
    }
    catch { }

    return undefined;
}

if (typeof ReconnectingWebSocket != "undefined") {
    var ws = new ReconnectingWebSocket(firebotWsUrl);

    ws.onopen = () => {
        ws.send(JSON.stringify({
            type: "invoke",
            name: "subscribe-events"
        }));
    };

    ws.onmessage = (event) => {
        try {
            const message = JSON.parse(event.data);
            if (message.type !== "event") {
                return;
            }

            const eventName = message.name.toLowerCase();
            if (eventName === "event-triggered") {
                zunderstreamEvents.emit(`firebot-event-triggered:${message.data.source.id}:${message.data.event.id}`, message.data);
            } else if (eventName.startsWith("custom-event:zunderstream:")) {
                zunderstreamEvents.emit(eventName.substring(13), message.data);
            } else if (eventName === "custom-variable:created" || eventName === "custom-variable:updated") {
                zunderstreamEvents.emit(`${customVariableEventName}:${message.data.name}`, message.data.value);
            } else {
                console.debug(`Ignoring Firebot event ${eventName}`);
            }
        } catch (error) {
            console.error(`Error processing WebSocket message: ${error}`);
        }
    };

    ws.onclose = () => {
        console.debug("Firebot WebSocket connection closed");
    };

    ws.onerror = (error) => {
        console.error(`Unable to connect to WebSocket: ${error}`);
    };
}

function sendWebsocketMessage(message) {
    ws.send(JSON.stringify(message));
}

function sendWebsocketEvent(eventName, eventData) {
    sendWebsocketMessage({
        type: "invoke",
        name: "plugin",
        pluginName: "zunderstream",
        data: {
            type: "event",
            event: eventName,
            data: eventData
        }
    });
}