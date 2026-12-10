import { EventTypes, source } from "./recieve-events.mjs";

const winnerRounds = [document.querySelector("#wround1"), document.querySelector("#wround2"), document.querySelector("#wround3"), document.querySelector("#wround4")];
const loserRounds = [document.querySelector("#lround1"), document.querySelector("#lround2"), document.querySelector("#lround3"), document.querySelector("#lround4"), document.querySelector("#lround5"), document.querySelector("#lround6")];

function createMatch(inMatch) {
    const match = document.createElement("article");
    if (inMatch.matchStatus == "READY") match.style.backgroundColor = "#FF5000";
    else if (inMatch.matchStatus == "IN_PROGRESS") match.style.backgroundColor = "#FFFF00";
    else if (inMatch.matchStatus == "COMPLETED") match.style.backgroundColor = "#00FF00"; 
    match.className = "match";

    const id = document.createElement("div");
    id.textContent = "Match " + inMatch.matchId;
    id.className = "player";

    const p1 = document.createElement("div");
    p1.className = "player";
    if (!inMatch.slot1) {
        const sourceType = inMatch.slot1Source.type;
        const sourceId = inMatch.slot1Source.matchId;
        if (sourceType == "WINNER_OF") p1.textContent = "Winner of Match " + sourceId;
        else p1.textContent = "Loser of Match " + sourceId;
    } else p1.textContent = inMatch.slot1.split(".").at(-1);

    const p2 = document.createElement("div");
    p2.className = "player";
    if (!inMatch.slot2) {
        const sourceType = inMatch.slot2Source.type;
        const sourceId = inMatch.slot2Source.matchId;
        if (sourceType == "WINNER_OF") p2.textContent = "Winner of Match " + sourceId;
        else p2.textContent = "Loser of Match " + sourceId;
    } else p2.textContent = inMatch.slot2.split(".").at(-1);

    match.append(id);
    match.append(p1);
    match.append(p2);
    return match;
}

function logReceivedEvent(event) {

    //console.log(event);
    let data = JSON.parse(event.data);

    if (data.bracket == null) {
        return;
    }
    console.log(data.bracket);
    const matches = data.bracket.matches;

    for (let s = 0; s < winnerRounds.length; s++) {
        winnerRounds[s].replaceChildren();
        for (let i = 0; i < matches.length; i++) {
            if (matches[i].round == (s + 1) && matches[i].matchGroup == "WINNERS") {
                const newMatch = createMatch(matches[i]);
                winnerRounds[s].append(newMatch);
            }
        }
    }
    for (let s = 0; s < loserRounds.length; s++) {
        loserRounds[s].replaceChildren();
        for (let i = 0; i < matches.length; i++) {
            if (matches[i].round == (s + 1) && matches[i].matchGroup == "LOSERS") {
                const newMatch = createMatch(matches[i]);
                loserRounds[s].append(newMatch);
            }
        }
    }
}

source.addEventListener(EventTypes.TOURNAMENT, logReceivedEvent);
source.addEventListener(EventTypes.COMPETITION, logReceivedEvent);
source.addEventListener(EventTypes.INIT, logReceivedEvent);