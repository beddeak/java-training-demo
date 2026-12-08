import java.util.Arrays;
import java.util.OptionalInt;

class Solution {
    static OptionalInt secondLargest(int[] nums) {
        Arrays.sort(nums);
        return OptionalInt.of(nums[nums.length - 2]);
    }
}
