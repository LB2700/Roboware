package com.robo_board.robot_board.competition;

import static org.junit.jupiter.api.Assertions.*;

import java.io.StringReader;
import java.util.ArrayList;
import java.util.List;

import javax.json.Json;

import org.junit.jupiter.api.Test;

import robocode.BattleResults;

class LeagueJsonTests {
    @Test
    void leagueKeepsAnImmutableSnapshotOfItsEntryList() {
        Entry entry = new Entry("sample.Fire", 0, "Author");
        List<Entry> sourceEntries = new ArrayList<>(List.of(entry));

        League league = new League(sourceEntries);
        sourceEntries.clear();

        assertEquals(1, league.toJsonObject().getJsonArray("entries").size());
        assertSame(entry, league.getEntries().getFirst());
        assertThrows(UnsupportedOperationException.class,
                () -> league.getEntries().add(new Entry("sample.Corners", 1, "Other Author")));
    }

    @Test
    void emptyLeagueIncludesItsDefaultSettings() {
        var json = new League(List.of()).toJsonObject();
        assertTrue(json.getJsonArray("entries").isEmpty());
        assertTrue(json.getJsonArray("games").isEmpty());
        var settings = json.getJsonObject("battleSettings");
        assertEquals(ScheduledBattle.Settings.DEFAULT,
                ScheduledBattle.Settings.fromJson(settings, settings.getBoolean("visible")));
    }

    @Test
    void leagueExportIncludesConfiguredRulesAndAccumulatedResults() {
        var settings = new ScheduledBattle.Settings(3, 1200, 900, 700, 0.3, 150, true, false);
        League league = League.Generate(List.of(
                new Entry("sample.Fire", 0, "Author 1"),
                new Entry("sample.Corners", 1, "Author 2")), 2, 1, settings);
        var result = new BattleResults("sample.Fire", 1, 100, 20, 30, 40, 5, 4, 1, 2, 3, 4);
        league.recordBattleResults(List.of(result));
        league.recordBattleResults(List.of(result));

        var json = league.toJsonObject();
        var exportedSettings = json.getJsonObject("battleSettings");
        assertEquals(settings, ScheduledBattle.Settings.fromJson(exportedSettings,
                exportedSettings.getBoolean("visible")));
        assertEquals(2, json.getJsonArray("entries").size());
        var entry = json.getJsonArray("entries").getJsonObject(0);
        assertEquals("sample.Fire", entry.getString("robotName"));
        assertEquals(0, entry.getInt("index"));
        assertEquals(1, entry.getInt("gamesScheduled"));
        assertEquals(Json.createObjectBuilder()
                .add("teamLeaderName", "sample.Fire").add("rank", 0)
                .add("score", 200).add("survival", 40).add("lastSurvivorBonus", 60)
                .add("bulletDamage", 80).add("bulletDamageBonus", 10)
                .add("ramDamage", 8).add("ramDamageBonus", 2)
                .add("firsts", 4).add("seconds", 6).add("thirds", 8).build(),
                entry.getJsonObject("stats"));
        assertEquals(1, json.getJsonArray("games").size());
        assertEquals(league.getScheduledBattles().getFirst(),
                ScheduledBattle.fromJson(json.getJsonArray("games").getJsonObject(0)));
        try (var reader = Json.createReader(new StringReader(league.toJson()))) {
            assertEquals(json, reader.readObject());
        }
    }

    @Test
    void participantIndicesDistinguishEntriesWithTheSameRobotName() {
        League league = League.Generate(List.of(
                new Entry("sample.Fire", 0, "Author 1"),
                new Entry("sample.Fire", 1, "Author 2")), 2, 1);
        var json = league.toJsonObject();
        var entries = json.getJsonArray("entries");
        var game = json.getJsonArray("games").getJsonObject(0);
        var indices = game.getJsonArray("participantIndices");
        assertEquals(2, indices.size());
        assertNotEquals(indices.getInt(0), indices.getInt(1));
        var participants = league.getScheduledBattles().getFirst().participants();
        for (int i = 0; i < indices.size(); i++) {
            assertEquals(participants.get(i).getIndex(), indices.getInt(i));
            assertEquals(game.getJsonArray("entries").getString(i),
                    entries.getJsonObject(indices.getInt(i)).getString("robotName"));
        }
    }

    @Test
    void entryExportEscapesRobotNamesAndIncludesInitialStats() {
        Entry entry = new Entry("robot.\"Quoted\"\\Name\n\u03bb", 7, "Sample Author");
        entry.gamesScheduled = 3;
        try (var reader = Json.createReader(new StringReader(entry.toJson()))) {
            var json = reader.readObject();
            assertEquals(entry.toJsonObject(), json);
            assertEquals(entry.getRobotName(), json.getString("robotName"));
            assertEquals(7, json.getInt("index"));
            assertEquals(3, json.getInt("gamesScheduled"));
            assertEquals(entry.getRobotName(), json.getJsonObject("stats").getString("teamLeaderName"));
            assertEquals(0, json.getJsonObject("stats").getInt("score"));
        }
    }

    @Test
    void developmentRobotMarkerDoesNotPreventResultAggregation() {
        Entry entry = new Entry("test_submissions.CrimsonDrifter", 0, "Author");
        League league = new League(List.of(entry));
        league.recordBattleResults(List.of(new BattleResults(
                "test_submissions.CrimsonDrifter*", 1, 75, 20, 10, 30, 5, 4, 1, 1, 0, 0)));

        assertEquals(75, entry.getStats().getScore());
    }

    @Test
    void gameResultsExportEveryBattleResultField() {
        BattleResults result = new BattleResults(
                "sample.Fire", 2, 100, 20, 30, 40, 5, 4, 1, 2, 3, 4);
        BattleResults unnamedResult = new BattleResults(
                null, 1, 10, 1, 2, 3, 4, 5, 6, 1, 0, 0);

        var json = League.GameResultsToJson(List.of(result, unnamedResult));

        assertEquals(2, json.size());
        assertEquals(Json.createObjectBuilder()
                .add("teamLeaderName", "sample.Fire").add("rank", 2)
                .add("score", 100).add("survival", 20).add("lastSurvivorBonus", 30)
                .add("bulletDamage", 40).add("bulletDamageBonus", 5)
                .add("ramDamage", 4).add("ramDamageBonus", 1)
                .add("firsts", 2).add("seconds", 3).add("thirds", 4).build(),
                json.getJsonObject(0));
        assertTrue(json.getJsonObject(1).isNull("teamLeaderName"));
        assertEquals(10, json.getJsonObject(1).getInt("score"));
        assertTrue(League.GameResultsToJson(List.of()).isEmpty());
    }

    @Test
    void getTopNReturnsHighestScoringEntriesInStableOrder() {
        Entry first = new Entry("sample.First", 0, "Author 1");
        Entry second = new Entry("sample.Second", 1, "Author 2");
        Entry third = new Entry("sample.Third", 2, "Author 3");
        League league = new League(List.of(first, second, third));
        league.recordBattleResults(List.of(
                new BattleResults("sample.First", 1, 50, 0, 0, 0, 0, 0, 0, 0, 0, 0),
                new BattleResults("sample.Second", 1, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0),
                new BattleResults("sample.Third", 1, 75, 0, 0, 0, 0, 0, 0, 0, 0, 0)));

        assertEquals(List.of(second, third), league.getTopN(2));
        assertEquals(List.of(second, third, first), league.getTopN(10));
        assertThrows(IllegalArgumentException.class, () -> league.getTopN(-1));
    }
}
