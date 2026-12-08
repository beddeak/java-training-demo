class Solution {
    static int countWord(String text, String word) {
        int count = 0;
        for (String token : text.split("[^A-Za-z]+")) {
            if (token.equalsIgnoreCase(word)) {
                count++;
            }
        }
        return count;
    }
}
