import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.OptionalInt;

public class Tests {
    record Case(String name, int[] nums, OptionalInt expected) {}

    public static void main(String[] args) {
        List<Case> cases = List.of(
            new Case("distinctValues", new int[] {4, 9, 2, 7}, OptionalInt.of(7)),
            new Case("duplicatesOfLargest", new int[] {5, 5, 3}, OptionalInt.of(3)),
            new Case("negativeNumbers", new int[] {-3, -1, -2}, OptionalInt.of(-2)),
            new Case("allEqualHasNoSecond", new int[] {8, 8, 8}, OptionalInt.empty()),
            new Case("singleElementHasNoSecond", new int[] {42}, OptionalInt.empty()));
        List<String> rows = new ArrayList<>();
        for (Case c : cases) {
            String input = "nums = " + Arrays.toString(c.nums());
            try {
                OptionalInt actual = Solution.secondLargest(c.nums());
                rows.add(Report.row(c.name(), input, c.expected().toString(), actual.toString(), actual.equals(c.expected())));
            } catch (RuntimeException e) {
                rows.add(Report.row(c.name(), input, c.expected().toString(), e.toString(), false));
            }
        }
        int[] nums = {3, 1, 2};
        String before = Arrays.toString(nums);
        String input = "nums = " + before + ", then read nums again";
        try {
            Solution.secondLargest(nums);
            String after = Arrays.toString(nums);
            rows.add(Report.row("doesNotModifyInput", input, before, after, after.equals(before)));
        } catch (RuntimeException e) {
            rows.add(Report.row("doesNotModifyInput", input, before, e.toString(), false));
        }
        Report.print(rows);
    }
}
