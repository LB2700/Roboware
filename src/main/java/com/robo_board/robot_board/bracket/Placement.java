package com.robo_board.robot_board.bracket;

public class Placement {
    private int postion;
    private String robotName;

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

}