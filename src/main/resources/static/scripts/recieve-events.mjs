const source = new EventSource("/events");

const EventTypes = Object.freeze({
    LEAGUE: "league-update", // only league updates
    TOURNAMENT: "tournament-update", // only tournament updates
    COMPETITION: "competition-update", // general competition state changes. i.e; when tournament and league starts
    INIT: "initial-state" // when client connects
})

const logFunc = (event, type) => {
    console.log(`Event Type: ${type}`,JSON.parse(event.data));
}

Object.values(EventTypes).forEach(type => {
    source.addEventListener(type, event => {logFunc(event, type)});
})

source.onerror = () => {
    console.log("Connection lost; browser will retry automatically");
};

console.log("connected", source);

export { source, EventTypes };


