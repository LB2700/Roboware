import { source } from "./recieve-events.mjs";
import {players, sort} from "./ranking.mjs";

let podiumTimer;

function showPodium(roundName) {

    //console.log(players);

    const topThree = sort(players).slice(0, 3);

    document.getElementById("round-name")
        .textContent = roundName;

    const positions = ["first", "second", "third"];

    positions.forEach((position, index) => {

        const player = topThree[index];

        document.getElementById(position + "-name")
            .textContent = player ? player.bot : "---";

        document.getElementById(position + "-score")
            .textContent = player
                ? player.stats.score + " pts"
                : "";
    });

    document.getElementById("round-results").hidden = false;
}

function showLeaderboard() {

    document.getElementById("round-results").hidden = true;

    document.getElementById("leaderboard").hidden = false;

    document.querySelector(".subtitle").hidden = false;
}


source.addEventListener("league-battle-completed", event => {

    showPodium("Battle Complete");

    clearTimeout(podiumTimer);

    podiumTimer = setTimeout(() => {
        showLeaderboard();
    }, 10000);
})