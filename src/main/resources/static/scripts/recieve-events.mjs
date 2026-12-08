const source = new EventSource("/events");

source.onerror = () => {
    console.log("Connection lost; browser will retry automatically");
};

console.log("connected", source);

export { source };


