import java.util.OptionalInt;

class Solution {
    static OptionalInt secondLargest(int[] nums) {
        Integer first = null;
        Integer second = null;
        for (int n : nums) {
            if (first == null || n > first) {
                second = first;
                first = n;
            } else if (n < first && (second == null || n > second)) {
                second = n;
            }
        }
        return second == null ? OptionalInt.empty() : OptionalInt.of(second);
    }
}
