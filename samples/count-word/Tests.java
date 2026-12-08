import java.util.ArrayList;
import java.util.List;

public class Tests {
    record Case(String name, String text, String word, int expected) {}

    public static void main(String[] args) {
        List<Case> cases = List.of(
            new Case("countsLowercaseMatches", "the cat and the hat", "the", 2),
            new Case("ignoresCase", "The cat and THE hat", "the", 2),
            new Case("ignoresPunctuation", "Stop. Look, listen: stop!", "stop", 2),
            new Case("matchesWholeWordsOnly", "theme there the", "the", 1),
            new Case("emptyTextHasNoMatches", "", "the", 0));
        List<String> rows = new ArrayList<>();
        for (Case c : cases) {
            String input = "text = " + Report.quoted(c.text()) + ", word = " + Report.quoted(c.word());
            String expected = String.valueOf(c.expected());
            try {
                int actual = Solution.countWord(c.text(), c.word());
                rows.add(Report.row(c.name(), input, expected, String.valueOf(actual), actual == c.expected()));
            } catch (RuntimeException e) {
                rows.add(Report.row(c.name(), input, expected, e.toString(), false));
            }
        }
        Report.print(rows);
    }
}
