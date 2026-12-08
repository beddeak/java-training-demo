import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

public class Tests {
    record Case(String name, int[] scores, double expected) {}

    public static void main(String[] args) {
        List<Case> cases = List.of(
            new Case("averageOfThreeScores", new int[] {90, 85, 80}, 85.0),
            new Case("averageWithFraction", new int[] {1, 2}, 1.5),
            new Case("averageOfUnevenTotal", new int[] {70, 85, 90}, 245.0 / 3),
            new Case("singleScore", new int[] {100}, 100.0),
            new Case("emptyArrayReturnsZero", new int[] {}, 0.0));
        List<String> rows = new ArrayList<>();
        for (Case c : cases) {
            String input = "scores = " + Arrays.toString(c.scores());
            String expected = String.valueOf(c.expected());
            try {
                double actual = Solution.average(c.scores());
                rows.add(Report.row(c.name(), input, expected, String.valueOf(actual), Math.abs(actual - c.expected()) < 1e-9));
            } catch (RuntimeException e) {
                rows.add(Report.row(c.name(), input, expected, e.toString(), false));
            }
        }
        Report.print(rows);
    }
}
