class Solution {
    static int countWord(String text, String word) {
        int count = 0;
        for (String token : text.split(" ")) {
            if (token == word) {
                count++;
            }
        }
        return count;
    }
}
