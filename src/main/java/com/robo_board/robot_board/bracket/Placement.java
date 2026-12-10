package com.robo_board.robot_board.bracket;

import javax.json.Json;
import javax.json.JsonObject;
import javax.json.JsonObjectBuilder;

public class Placement {
    private int postion;
    private String robotName;

    static Placement SafeGenerate(
        Bracket bracket, 
        int inPosition, 
        boolean isWinner, 
        int matchID
    ) {
        BracketMatch match = bracket.findMatchByID(matchID);

        if (
            match == null || 
            (isWinner && match.getWinner() == null) || 
            (!isWinner && match.getLoser() == null) ) {
            return Placement.NullNameGenerate(inPosition);
        } else {
            return new Placement(inPosition, isWinner ? match.getWinner() : match.getLoser());
        }
    }

    static Placement NullNameGenerate(int inPosition) {
        return new Placement(inPosition, null);
    }

    public Placement(int inPosition, String inRobotName) {
        postion = inPosition;
        robotName = inRobotName;
    }

    public int getPostion() {
        return postion;
    }

    public String getRobotName() {
        return robotName;
    }

    public JsonObject toJsonObject() {
        JsonObjectBuilder placementJson = Json.createObjectBuilder()
            .add("position", postion)
            .add("robotName", robotName == null ? "null" : robotName);
        return placementJson.build();
    }

}