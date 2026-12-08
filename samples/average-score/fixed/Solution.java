class Solution {
    static double average(int[] scores) {
        if (scores.length == 0) {
            return 0.0;
        }
        long sum = 0;
        for (int score : scores) {
            sum += score;
        }
        return (double) sum / scores.length;
    }
}
