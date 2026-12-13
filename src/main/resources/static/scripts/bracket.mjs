import { EventTypes, source } from "./recieve-events.mjs";

const viewport = document.querySelector(".bracket-viewport");
const stage = document.querySelector(".bracket-stage");
const bands = document.querySelector(".bracket-bands");
const finals = document.querySelector(".bracket-finals");
const canvas = document.querySelector(".bracket-links");
const message = document.querySelector("#bracket-message");

const groupNames = { WINNERS: "Winners bracket", LOSERS: "Losers bracket" };
const statusNames = {
    NOT_STARTED: "Upcoming", READY: "Ready", IN_PROGRESS: "LIVE",
    COMPLETED: "Completed", CANCELLED: "Cancelled"
};
let matches = [];
let champion;
let layoutFrame;
let lastSnapshot;

function element(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
}

function sources(match) {
    return [match.slot1Source, match.slot2Source];
}

function robotName(robot) {
    return robot.split(".").at(-1);
}

function createMatch(match, champion, decidingMatch, advancing) {
    const card = element("article", "bracket-match");
    const final = match.matchGroup === "FINALS";
    card.classList.toggle("is-final", final && !match.isReset);
    card.classList.toggle("is-live", match.matchStatus === "IN_PROGRESS");
    const header = element("header", "match-header", "Match " + match.matchId);
    const status = element("span", "match-status", statusNames[match.matchStatus]);
    status.dataset.status = match.matchStatus;
    header.append(status);
    card.append(header);

    [match.slot1, match.slot2].forEach(robot => {
        const name = robot ? robotName(robot) : "To be decided";
        const row = element("div", "match-robot");
        const participant = element("div", "match-participant");
        const label = element("span", "robot-name", name);
        label.title = name;
        participant.append(label);
        row.append(participant);
        if (robot && robot === match.winner) {
            row.classList.add("is-winner");
            const isChampion = match === decidingMatch && robot === champion;
            row.classList.toggle("is-champion", isChampion);
            participant.append(element("span", "robot-result", isChampion ? "Champion" : "Won"));
        } else if (robot && robot === match.loser) {
            row.classList.add("is-loser");
            const eliminated = match.matchGroup !== "WINNERS" && !advancing.has(match.matchId);
            row.classList.toggle("is-eliminated", eliminated);
            participant.append(element("span", "robot-result", eliminated ? "Eliminated" : "Lost"));
        }
        card.append(row);
    });
    return card;
}

function groupRounds(groupMatches) {
    const rounds = new Map();
    for (const match of groupMatches) {
        if (!rounds.has(match.round)) rounds.set(match.round, []);
        rounds.get(match.round).push(match);
    }
    return [...rounds.entries()].sort(([a], [b]) => a - b);
}

function centerY(node) {
    const rect = node.getBoundingClientRect();
    return rect.top + rect.height / 2;
}

function feederCenter(match, cards, group) {
    const feeders = sources(match).map(slot => cards.get(slot?.matchId))
        .filter(card => card && (!group || card.group === group));
    if (feeders.length) {
        return feeders.reduce((sum, card) => sum + centerY(card.node), 0) / feeders.length;
    }
}

function renderBand(group, rounds, makeCard, cards) {
    const band = element("section", group === "LOSERS" ? "bracket-band is-losers" : "bracket-band");
    const row = element("div", "bracket-rounds");
    band.append(element("h3", "band-title", groupNames[group]), row);
    bands.append(band);

    rounds.forEach(([number, groupMatches], column) => {
        const round = element("section", "bracket-round");
        round.append(element("h4", "round-title", "Round " + number));
        row.append(round);

        for (const match of groupMatches) {
            const node = makeCard(match);
            const center = feederCenter(match, cards, group);
            round.append(node);
            const gap = round.children.length > 2 ? 10 : 0;
            node.style.marginTop = Math.max(gap, (center ?? centerY(node)) - centerY(node)) + "px";
            cards.set(match.matchId, { node, match, group, column });
        }
    });
}

function renderFinals(finalMatches, makeCard, cards) {
    finals.hidden = !finalMatches.length;
    for (const match of finalMatches) {
        const section = element("div", match.isReset ? "bracket-final is-reset" : "bracket-final");
        let title = "🏆 GRAND FINAL";
        if (match.isReset) {
            title = match.matchStatus === "NOT_STARTED" ? "Bracket reset · If required" : "Bracket reset";
        }
        section.append(element("h3", "final-title", title));
        const node = makeCard(match);
        section.append(node);
        finals.append(section);
        if (!match.isReset) {
            const center = feederCenter(match, cards);
            section.style.marginTop = Math.max(0, (center ?? centerY(node)) - centerY(node)) + "px";
        }
        cards.set(match.matchId, { node, match, group: "FINALS" });
    }
}

function layoutBracket() {
    if (!matches.length) return;
    const scrollLeft = window.scrollX;
    const scrollTop = window.scrollY;
    // Keep the scrollable area stable while the round and final cards are rebuilt.
    const previousBounds = stage.getBoundingClientRect();
    stage.style.minWidth = previousBounds.width + "px";
    stage.style.minHeight = previousBounds.height + "px";
    const finalMatches = matches.filter(match => match.matchGroup === "FINALS")
        .sort((a, b) => Number(a.isReset) - Number(b.isReset) || a.round - b.round);
    const decidingMatch = finalMatches.find(match => match.isReset && match.matchStatus === "COMPLETED") ??
        finalMatches.find(match => !match.isReset);
    const advancing = new Set(matches.filter(match => match.matchStatus !== "CANCELLED")
        .flatMap(sources).filter(slot => slot?.type === "LOSER_OF").map(slot => slot.matchId));
    const makeCard = match => createMatch(match, champion, decidingMatch, advancing);
    const cards = new Map();
    bands.replaceChildren();
    finals.replaceChildren();
    for (const group of Object.keys(groupNames)) {
        const rounds = groupRounds(matches.filter(match => match.matchGroup === group));
        if (rounds.length) renderBand(group, rounds, makeCard, cards);
    }
    renderFinals(finalMatches, makeCard, cards);
    stage.style.minWidth = "";
    stage.style.minHeight = "";
    drawLinks(cards);
    if (window.scrollX !== scrollLeft || window.scrollY !== scrollTop) {
        window.scrollTo({ left: scrollLeft, top: scrollTop, behavior: "instant" });
    }
}

const progressionStyles = {
    winner: { color: "#62e6a1", dash: [] },
    loser: { color: "#ffad72", dash: [5, 4] },
    pending: { color: "#b9b2d0", dash: [] }
};

function progression(slot, from, robot) {
    if (from?.match.matchStatus !== "COMPLETED" || !robot) return "pending";
    if (slot.type === "WINNER_OF" && from.match.winner === robot) return "winner";
    if (slot.type === "LOSER_OF" && from.match.loser === robot) return "loser";
    return "pending";
}

function drawLinks(cards) {
    const stageRect = stage.getBoundingClientRect();
    const density = Math.min(window.devicePixelRatio || 1, 2, 8192 / Math.max(stageRect.width, stageRect.height));
    canvas.width = Math.ceil(stageRect.width * density);
    canvas.height = Math.ceil(stageRect.height * density);
    canvas.style.width = stageRect.width + "px";
    canvas.style.height = stageRect.height + "px";

    const context = canvas.getContext("2d");
    context.scale(density, density);
    context.lineWidth = 2;
    const occupied = [];
    const headings = [...stage.querySelectorAll("h3, h4")].map(node => node.getBoundingClientRect());
    const cardBounds = [...cards.values()].map(card => card.node.getBoundingClientRect());

    for (const match of matches) {
        const to = cards.get(match.matchId);
        if (!to || match.matchStatus === "CANCELLED") continue;

        sources(match).forEach((slot, index) => {
            if (slot?.type !== "WINNER_OF" && slot?.type !== "LOSER_OF") return;
            const from = cards.get(slot.matchId);
            const row = to.node.children[index + 1];
            const state = progression(slot, from, index === 0 ? match.slot1 : match.slot2);
            const points = from && shortRoute(from, to, row, headings, cardBounds, occupied);
            if (!points) {
                const outcome = slot.type === "WINNER_OF" ? "Winner" : "Loser";
                const label = element("span", "source-reference", "From M" + slot.matchId + " · " + outcome);
                label.dataset.progression = state;
                row.append(label);
                return;
            }

            const { color, dash } = progressionStyles[state];
            context.strokeStyle = color;
            context.setLineDash(dash);
            context.beginPath();
            context.moveTo(points[0][0] - stageRect.left, points[0][1] - stageRect.top);
            for (const [x, y] of points.slice(1)) context.lineTo(x - stageRect.left, y - stageRect.top);
            context.stroke();
        });
    }
}

function overlaps(a, b, clearance = 0) {
    return a.left - clearance <= b.right && a.right + clearance >= b.left &&
        a.top - clearance <= b.bottom && a.bottom + clearance >= b.top;
}

function segments(points) {
    return points.slice(1).map(([x, y], i) => {
        const [previousX, previousY] = points[i];
        return {
            left: Math.min(x, previousX), right: Math.max(x, previousX),
            top: Math.min(y, previousY), bottom: Math.max(y, previousY)
        };
    });
}

function shortRoute(from, to, row, headings, cardBounds, occupied) {
    const adjacent = from.group === to.group && to.column === from.column + 1;
    const grandFinal = to.group === "FINALS" && !to.match.isReset && from.group !== "FINALS";
    if (!adjacent && !grandFinal) return;

    const origin = from.node.getBoundingClientRect();
    const target = to.node.getBoundingClientRect();
    const gap = target.left - origin.right;
    const startY = origin.top + origin.height / 2;
    const endY = centerY(row);
    if (gap < 12 || gap > 72 || Math.abs(endY - startY) > 160) return;

    // Use the nearest free gutter lane. A source label replaces any route that would cross another.
    const obstacles = [...headings, ...cardBounds.filter(rect =>
        rect.right > origin.right && rect.left < target.left)];
    for (const lane of [0.5, 0.3, 0.7]) {
        const x = origin.right + Math.round(gap * lane);
        const points = [[origin.right, startY], [x, startY], [x, endY], [target.left, endY]];
        const route = segments(points);
        if (route.some(segment => obstacles.some(rect => overlaps(segment, rect)) ||
            occupied.some(other => overlaps(segment, other, 2)))) continue;
        occupied.push(...route);
        return points;
    }
}

function scheduleLayout() {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(layoutBracket);
}

function renderBracket(event) {
    const { bracket } = JSON.parse(event.data);
    const nextMatches = bracket?.matches ?? [];
    const nextChampion = bracket?.champion;
    const snapshot = JSON.stringify([nextMatches, nextChampion]);
    if (snapshot === lastSnapshot) return;
    lastSnapshot = snapshot;
    matches = nextMatches;
    champion = nextChampion;
    viewport.hidden = !matches.length;
    message.hidden = Boolean(matches.length);
    if (matches.length) scheduleLayout();
}

window.addEventListener("resize", scheduleLayout);
document.fonts.ready.then(scheduleLayout);
source.addEventListener(EventTypes.INIT, renderBracket);
source.addEventListener(EventTypes.TOURNAMENT, renderBracket);
source.addEventListener(EventTypes.COMPETITION, renderBracket);

