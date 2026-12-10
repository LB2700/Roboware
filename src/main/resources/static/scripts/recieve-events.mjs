const source = new EventSource("/events");

const EventTypes = Object.freeze({
    LEAGUE: "league-update", // only league updates
    TOURNAMENT: "tournament-update", // only tournament updates
    COMPETITION: "competition-update", // general competition state changes. i.e; when tournament and league starts
    INIT: "initial-state" // when client connects
})

const logFunc = event => {
    console.log(JSON.parse(event.data));
}

Object.values(EventTypes).forEach(value => {
    console.log(value);
    source.addEventListener(value, logFunc);
})

source.onerror = () => {
    console.log("Connection lost; browser will retry automatically");
};

console.log("connected", source);

export { source, EventTypes };


