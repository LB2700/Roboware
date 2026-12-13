import { EventTypes, source } from "./recieve-events.mjs";
import {players, sort} from "./ranking.mjs";

let podiumTimer;

function showPodium(event) {

    const data = JSON.parse(event.data);

    console.log(data);

    const topThree = data.battleResults
        .sort((a, b) => b.score - a.score)
        .slice(0, 3);

    console.log(topThree);
    

    document.getElementById("round-name")
        .textContent = "Battle Complete";

    const positions = ["first", "second", "third"];

    positions.forEach((position, index) => {

        const player = topThree[index];

        document.getElementById(position + "-name")
            .textContent = player ? player.teamLeaderName.split(".").at(-1).replace(/\*$/, "") : "---";

        document.getElementById(position + "-score")
            .textContent = player
                ? player.score + " pts"
                : "";
    });

    document.getElementById("round-results").hidden = false;

    clearTimeout(podiumTimer);

    podiumTimer = setTimeout(() => {
        hidePodium();
    }, 10000);
}

function hidePodium() {

    document.getElementById("round-results").hidden = true;

    document.getElementById("leaderboard").hidden = false;

    document.querySelector(".subtitle").hidden = false;
}

source.addEventListener(EventTypes.LEAGUE, showPodium);
